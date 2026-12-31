"""Offline export contracts, descriptive evidence and scratch Git checkout tests."""
from contextlib import redirect_stdout
from copy import deepcopy
import io
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import handoff
import probe
import take
from checks.check_onboarding import check_site

DOWNLOADS = ROOT/"docs/downloads"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


class Statistics(unittest.TestCase):
    def test_highlight_binds_one_case_and_unit(self):
        chosen = dict(case="small", unit="writes", base=257, change=4)
        kit = dict(id="example", summary=[dict(chosen, case="buffered", base=1, change=1),
                                          dict(chosen, unit="bytes", base=400, change=400), chosen])
        spec = ["small", "writes", "write calls", "One page."]
        result = handoff.patch_highlight(kit, spec)
        self.assertEqual((result["text"], result["badge"]), ("257 → 4 write calls", "−98.4%"))
        for invalid in [[], [chosen, chosen], [dict(chosen, change=257)], [dict(chosen, base=0)]]:
            with self.assertRaises(ValueError):
                handoff.patch_highlight(dict(kit, summary=invalid), spec)

    def test_highlight_separates_exploratory_timings_and_reductions(self):
        row = dict(case='A "B"', unit="ns/batch", base=75166, change=15752)
        kit = dict(id="example", summary=[row])
        spec = [row["case"], row["unit"], "µs per <batch>", "Short strings."]
        with self.assertRaisesRegex(ValueError, "exploratory"):
            handoff.patch_highlight(kit, spec)
        timing = handoff.patch_highlight(kit, [*spec, "time"])
        self.assertIn("75.166 → 15.752", timing["text"])
        self.assertIn("Exploratory", timing["badge"])
        self.assertNotIn("%", timing["badge"])
        self.assertIn("&lt;batch&gt;", timing["html"])
        self.assertIn("&quot;B&quot;", timing["html"])
        row.update(unit="bytes", base=65536, change=8)
        count = [row["case"], "bytes", "bytes", "Short tail."]
        self.assertNotIn("100%", handoff.patch_highlight(kit, count)["badge"])
        row.update(base=0, change=32)
        self.assertNotIn("%", handoff.patch_highlight(kit, [*count, "trade"])["badge"])

    def test_match_samples_by_id_not_row_order(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp)/"samples.csv"
            rows = ("case,unit,method,version,sample,value\n"
                    "single,ns,paired,base,11,100\nsingle,ns,paired,base,9,10\nsingle,ns,paired,base,8,20\n"
                    "single,ns,paired,change,8,21\nsingle,ns,paired,change,11,15\nsingle,ns,paired,change,9,11\n")
            path.write_text(rows)
            summary = take.read_summary(path)[0]
            # Median paired difference is positive even though the two marginal medians fall.
            self.assertEqual((summary["base"],summary["change"],summary["median_difference"],summary["lower"]),
                             (20,15,1,1))
            self.assertEqual(handoff.paired_result(summary), ("+1","1 / 3"))
            note, = handoff.direction_notes([summary])
            self.assertIn("+1 ns", note)
            self.assertIn("1 of 3", note)
            self.assertIn("decrease", note)
            reverse = take.describe("flipped","ns","paired",[15,11,21],[100,10,20])
            self.assertIn("increase", handoff.direction_notes([reverse])[0])
            for invalid in (rows.replace(",11,15",",12,15"),rows.replace(",11,15",",11,inf"),
                            rows.replace("single,ns","single,us",1),rows+"single,ns,paired,base,11,100\n"):
                path.write_text(invalid)
                with self.assertRaises(ValueError):
                    take.read_summary(path)
            path.write_text(rows.replace("paired","separate"))
            separate = take.read_summary(path)[0]
            self.assertNotIn("median_difference",separate)
            self.assertEqual(handoff.paired_result(separate), ("—","—"))
            ties = take.describe("flat","bytes","paired",[1,2],[1,2])
            self.assertEqual(handoff.paired_result(ties), ("0","0 / 2"))
            self.assertEqual(handoff.direction_notes([separate,ties]), [])

    def test_reports_separate_raw_measurements_from_archive(self):
        spec = read(ROOT/"pickups/pgx/study.json")
        form = take.evidence_form(spec)
        with self.assertRaises(ValueError):
            take.report(spec,form)
        for key, value in form.items():
            if value == "":
                form[key] = "local fixture"
        form["revision"] = "a"*40
        form["primary"].update(case="retained",unit="bytes",method="paired",base=[28,16],change=[-4,2])
        form["competing_cost"].update(case="reader",unit="bytes",method="count",base=[100],change=[112])
        report = take.report(spec,form)
        self.assertIn("Exploratory only",report)
        self.assertIn("[-4, 2]",report)
        self.assertIn("100 → 112",report)
        self.assertNotIn("8388480",report)
        draft = take.report(spec,form,draft=True)
        self.assertIn("Design discussion",draft)
        self.assertIn(spec["guard"],draft)
        self.assertIn("100 → 112",draft)
        self.assertNotIn("8388480",draft)
        for key, value in (("candidate_identity",""),("host_status","fast"),("revision","HEAD"),
                           ("study_base","b"*40),("competing_cost",form["primary"]),("protocol","")):
            with self.subTest(key=key), self.assertRaises(ValueError):
                take.report(spec,{**form,key:value})
        for value in ([True,False],[1],[2,float("nan")],["1","2"]):
            with self.assertRaises(ValueError):
                take.report(spec,{**form,"primary":{**form["primary"],"change":value}})
        missing = take.evidence_form(spec)["competing_cost"]
        missing["case"] = "reader size"
        with self.assertRaises(ValueError):
            take.report(spec,{**form,"competing_cost":missing})
        missing["unmeasured_reason"] = "No compatible counter"
        self.assertIn("No compatible counter",take.report(spec,{**form,"competing_cost":missing}))
        form["competing_cost"]["unmeasured_reason"] = "Ignore the cost"
        with self.assertRaises(ValueError):
            take.report(spec,form)


class Probes(unittest.TestCase):
    def test_incomplete_duplicate_or_incompatible_logs_are_not_evidence(self):
        expected = {"large":"bytes", "guard":"calls"}
        good = "configure output\nOBS|large|bytes|24\nOBS|guard|calls|0\n"
        self.assertEqual(probe.observations(good, expected), {"large":24, "guard":0})
        for log in ("", good.split("OBS|guard")[0], good*2, good.replace("|bytes|","|KB|"),
                    good.replace("|0","|-1"), good.replace("|0","|1.2"), good+"OBS|oops"):
            with self.assertRaises(ValueError):
                probe.observations(log, expected)

    def test_untrusted_or_mismatched_output_cannot_be_counted_as_correct(self):
        log="OBS|arrays|writes|1\nMATCH|"+"a"*64+"\n"
        with self.assertRaisesRegex(ValueError, "malformed output digest"):
            probe.output_digests(log+"MATCH|bad\n")
        spec=dict(summary=[dict(case="arrays",unit="writes")],match_count=1,probe="checks/observe.py")
        for second in (log.replace("a"*64,"b"*64), log.split("MATCH")[0]):
            with TemporaryDirectory() as folder, patch("probe.subprocess.run") as run:
                outputs=iter((log,second))
                run.side_effect=lambda *args,**kw: kw["stdout"].write(next(outputs).encode())
                with self.assertRaisesRegex(ValueError, "outputs differ|number of output digests"):
                    probe.compare(spec,{},Path(folder))

    def test_duplicate_and_mismatched_lesson_assignments_fail_closed(self):
        topics={"speed/queues":"Queues","memory/queues":"Backlog"}
        a=dict(id="short",lessons=["speed/queues"],primary_lesson="speed/queues")
        b=dict(id="bound",lessons=["memory/queues"],primary_lesson="memory/queues")
        self.assertEqual(handoff.lesson_index([a,b],topics),{"speed/queues":"short","memory/queues":"bound"})
        for bad in ([a],[a,b,dict(a,id="repeat")],[a,dict(b,lessons=["speed/queues"])],
                    [a,dict(b,lessons=["memory/queues","memory/bogus"])]):
            with self.assertRaises(ValueError):
                handoff.lesson_index(bad,topics)

    def test_only_known_project_can_use_special_branch_or_forge(self):
        for spec in (dict(id="other", repo="gabime/spdlog",branch="v1.x"),
                     dict(id="dns", repo="alt/dns",branch="main",path="discuss"),
                     dict(id="dns", repo="miekg/dns",branch="main",path="patch"),
                     dict(id="other", repo="other/hnswlib",branch="develop"),
                     dict(id="other", repo="karpathy/llama2.c.git",branch="main"),
                     dict(id="other", repo="foo/..",branch="main"),
                     dict(id="chi", repo="go-chi/chi",branch="../main")):
            with self.assertRaises(ValueError):
                take.project_url(spec)

    def test_combined_download_preserves_the_same_verified_kits(self):
        index = read(DOWNLOADS/"pickups.json")
        file = DOWNLOADS/"patch_kits.zip"
        self.assertEqual(index["collection"]["sha256"], take.digest(file))
        with ZipFile(file) as full, TemporaryDirectory() as tmp:
            self.assertTrue(all(not x.startswith("/") and ".." not in x for x in full.namelist()))
            full.extractall(tmp)
            for entry in index["pickups"]:
                with self.subTest(project=entry["id"]):
                    folder=Path(tmp)/entry["id"]/"kit"
                    spec=take.verify(folder)
                    self.assertEqual(spec["summary"],entry["summary"])
                    self.assertEqual(spec["id"],entry["id"])


class Downloads(unittest.TestCase):
    def test_hosted_pages_accept_clean_urls_only_for_the_same_page(self):
        index = read(DOWNLOADS/"pickups.json")
        root = "https://example.invalid/projects/speed-trials/" if index["base_url"]=="../" else index["base_url"]
        redirects = {}

        def serve(url, timeout):
            self.assertTrue(url.startswith(root))
            path = url[len(root):]
            response = io.BytesIO((DOWNLOADS.parent/(path or "index.html")).read_bytes())
            clean = path.removesuffix("index.html") if path.endswith("/index.html") else path.removesuffix(".html")
            response.url = redirects.get(path, root+clean)
            return response

        with patch("checks.check_onboarding.build_opener") as opener:
            opener.return_value.open.side_effect = serve
            self.assertEqual(check_site(root), (len(index["pickups"]),len(index["scan_briefs"])))
            # The response bytes are identical. The destination still matters.
            redirects["project.html"] = root+"scan"
            with self.assertRaisesRegex(ValueError, "unexpected HTML destination"):
                check_site(root)
            redirects["project.html"] = "https://other.invalid/project"
            with self.assertRaisesRegex(ValueError, "escaped the project directory"):
                check_site(root)

    def test_domain_rehearsal_never_contacts_the_host(self):
        index = read(DOWNLOADS/"pickups.json")
        url = "https://example.invalid/projects/speed-trials/" if index["base_url"]=="../" else index["base_url"]
        with patch("checks.check_onboarding.build_opener", side_effect=AssertionError("unexpected network access")):
            self.assertEqual(check_site(url,preview=DOWNLOADS.parent),
                             (len(index["pickups"]),len(index["scan_briefs"])))

    def test_first_visit_works_without_source_or_javascript(self):
        # Exercise a copy of the published assets, even if its parent is not named "docs".
        index = read(DOWNLOADS/"pickups.json")
        if index.get("base_url") != "../":
            self.skipTest("Test a hosted edition with check_onboarding.py --url after publication")
        with TemporaryDirectory() as tmp:
            root = Path(tmp)/"Under projects"/"speed-trials"
            shutil.copytree(DOWNLOADS.parent,root)
            url = root.as_uri()+"/"
            self.assertEqual(check_site(url),(len(index["pickups"]),len(index["scan_briefs"])))
            brief = root/"patches/hiredis.md"
            original = brief.read_text()
            brief.write_text(original.replace("../downloads/pickup_hiredis.zip","pickup_hiredis.zip"))
            with self.assertRaisesRegex(ValueError,"brief cannot stand alone"):
                check_site(url)
            brief.write_text(original)
            (root/"downloads/toolkit.zip").write_bytes(b"old cached file")
            with self.assertRaisesRegex(ValueError,"checksum mismatch"):
                check_site(url)

    def test_every_route_preserves_inputs_and_offline_instructions(self):
        index = read(DOWNLOADS/"pickups.json")
        libs = {l["id"]:l for l in read(DOWNLOADS/"library_index.json")["libraries"]}
        selected = read(ROOT/"pickups/selection.json")
        extra = read(ROOT/"pickups/projects.json")
        targets = {**extra, **libs}
        self.assertTrue(set(extra).isdisjoint(libs))
        self.assertEqual(set(selected) - set(libs), set(extra))
        self.assertEqual(set(index["scan_briefs"]),set(libs))
        self.assertEqual([k["id"] for k in index["pickups"]],list(selected))
        self.assertEqual(take.digest(DOWNLOADS/"toolkit.zip"),index["toolkit"]["sha256"])
        for key,brief in index["scan_briefs"].items():
            l = libs[key]
            self.assertIn(l["test"]["guard"],brief)
            self.assertIn(l["evidence"]["url"],brief)
            self.assertEqual("go run scanner/" in brief, "Go" in l["languages"])
        for k in index["pickups"]:
            with self.subTest(project=k["id"]), TemporaryDirectory() as tmp:
                path = DOWNLOADS/("pickup_"+k["id"]+".zip")
                self.assertEqual(take.digest(path),k["sha256"])
                self.assertIn(k["url"],(DOWNLOADS.parent/"llms.txt").read_text())
                self.assertTrue(k["url"].endswith("downloads/"+path.name))
                share = DOWNLOADS.parent/"patches"/(k["id"]+".html")
                instructions = share.with_suffix(".md").read_text()
                self.assertIn(k["agent"],instructions)
                self.assertIn(k["sha256"],instructions)
                self.assertIn(k["sha256"],share.read_text())
                for link in re.findall(r'href="([^"]+)"',share.read_text()):
                    if not link.startswith(("https://","data:")):
                        self.assertTrue((share.parent/link.split("#")[0]).is_file(),link)
                with ZipFile(path) as z:
                    names = z.namelist()
                    self.assertEqual(len(set(names)),len(names))
                    self.assertFalse(any(".." in f or f.startswith("/") for f in names))
                    z.extractall(tmp)
                work = Path(tmp)
                spec = take.verify(work)
                self.assertEqual(set(names),set(spec["files"])|{"pickup.json"})
                for rel,expected in selected[k["id"]].items():
                    self.assertEqual(take.digest(work/rel),expected)
                self.assertEqual(spec["summary"],k["summary"])
                expected={"dns":"https://codeberg.org/miekg/dns","urllib3":"https://github.com/urllib3/urllib3"}
                self.assertEqual(spec["upstream"],expected.get(k["id"],targets[k["id"]]["upstream"]))
                if spec.get("probe"):
                    self.assertTrue({"probe.py",spec["probe"]}<=set(names))
                    units = {s["case"]:s["unit"] for s in spec["summary"]}
                    for side in ["base","change"]:
                        raw = (work/"release"/(side+".txt")).read_text()
                        self.assertEqual(probe.observations(raw, units), {s["case"]:s[side] for s in spec["summary"]})
                    self.assertIn("probe.py ../work ../counts", (work/"CONTRIBUTE.md").read_text())
                    self.assertNotIn("earlier timing data", (work/"proposal.md").read_text())
                if k["path"] != "patch":
                    self.assertNotIn("push -u fork", (work/"README.md").read_text())
                if k["path"] == "local" or k["repo"] == "msiemens/tinydb":
                    self.assertIn("Do not submit generated text", (work/"proposal.md").read_text())
                if k["id"]=="dns":
                    self.assertIn("/src/commit/"+spec["base"],spec["pinned"])
                    self.assertNotIn("github.com/YOUR_LOGIN", (work/"README.md").read_text())
                self.assertEqual((work/"AGENT.md").read_text(),k["agent"])
                self.assertIn(k["base"],(work/"proposal.md").read_text())
                self.assertIn(k["next"],(work/"README.md").read_text())
                self.assertEqual(take.digest(work/"take.py"),take.digest(ROOT/"take.py"))
                output = subprocess.check_output([sys.executable,"-B","take.py","stats"],cwd=work,text=True)
                self.assertEqual(json.loads(output)["summary"],k["summary"])
                if spec["report_example"]:
                    example = read(work/"checks/example.json")
                    result = subprocess.check_output([sys.executable,"-B","take.py","report","checks/example.json","--draft"],
                                                     cwd=work,text=True)
                    self.assertIn(spec["first"],result)
                    self.assertIn("Observed count",result)
                    self.assertIn(example["competing_cost"]["case"],result)
                    self.assertIn("No variation estimate",result)

    def test_manifest_rejects_drift_and_unexpected_paths(self):
        with TemporaryDirectory() as tmp:
            work = Path(tmp)
            with ZipFile(DOWNLOADS/"pickup_chi.zip") as z:
                z.extractall(work)
            manifest = work/"pickup.json"
            original = read(manifest)
            for mutate in (lambda m:m["summary"][0].update(base=0),lambda m:m.update(base="master"),
                           lambda m:m["files"].update({"../escape":"bad"}),
                           lambda m:m["steps"][0].update(patch="README.md"),
                           lambda m:m.update(timings="verified")):
                broken = deepcopy(original)
                mutate(broken)
                manifest.write_text(json.dumps(broken))
                with self.assertRaises(ValueError):
                    take.verify(work)
            manifest.write_text(json.dumps(original))
            patch = work/"change.patch"
            patch.write_bytes(patch.read_bytes()+b"\n")
            with self.assertRaisesRegex(ValueError,"changed file"):
                take.verify(work)
            patch.unlink()
            patch.symlink_to(ROOT/"pickups/chi/change.patch")
            with self.assertRaisesRegex(ValueError,"missing"):
                take.verify(work)

    def test_new_edition_rejects_changed_patch_before_packaging(self):
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            shutil.copytree(ROOT/"pickups/chi",folder/"pickups/chi")
            (folder/"pickups/chi/change.patch").write_text("not the reviewed patch")
            lib = next(x for x in read(DOWNLOADS/"library_index.json")["libraries"] if x["id"]=="chi")
            inputs = read(ROOT/"pickups/selection.json")["chi"]
            with self.assertRaisesRegex(ValueError,"review changed"):
                handoff.assemble(folder,"chi",inputs,lib,{"cpu_copy":None},folder,None)


@unittest.skipUnless(shutil.which("git"),"Git is required for scratch checkout tests")
class LocalSource(unittest.TestCase):
    def test_baseline_and_trial_share_benchmark_without_modifying_source(self):
        with TemporaryDirectory() as tmp, redirect_stdout(io.StringIO()):
            parent = Path(tmp)
            source, kit = parent/"source",parent/"review"
            source.mkdir()
            kit.mkdir()

            def git(*args,where=source):
                return subprocess.check_output(["git","-c","core.hooksPath=/dev/null","-c","commit.gpgSign=false",
                    "-c","user.name=Example","-c","user.email=example@example.invalid",*args],
                    cwd=where,text=True).strip()

            git("init","-q","-b","main")
            (source/"work.txt").write_text("before\n")
            git("add","work.txt")
            git("commit","-qm","control")
            base = git("rev-parse","HEAD")
            steps = []
            for filename,item,body in [("bench.patch","fixture.txt","inputs"),("change.patch","work.txt","after")]:
                (source/item).write_text(body+"\n")
                git("add",item)
                (kit/filename).write_text(git("diff","--cached","--full-index")+"\n")
                git("commit","-qm",filename)
                steps.append(dict(patch=filename,tree=git("write-tree")))
            # A different current revision and also an uncommitted change in the source.
            git("switch","-qc","test-base",base)
            git("branch","-f","main",base)
            git("switch","-q","main")
            (source/"other").write_text("unrelated\n")
            git("add","other")
            git("commit","-qm","branch moved")
            tip = git("rev-parse","HEAD")
            (source/"work.txt").write_text("private local edit\n")
            spec = dict(id="example",repo="example/example",branch="main",base=base,steps=steps)
            for name,expected,args in [
                ("baseline",base,dict(baseline=True)),("trial",base,{}),
                ("current",tip,dict(current=True)),("same",tip,dict(revision=tip,baseline=True))]:
                dest = parent/name
                self.assertEqual(take.prepare(kit,spec,dest,source,**args),expected)
                self.assertEqual(git("rev-parse","HEAD",where=dest),expected)
                self.assertEqual((dest/"fixture.txt").read_text(),"inputs\n")
                self.assertEqual((dest/"work.txt").read_text(),"before\n" if args.get("baseline") else "after\n")
                self.assertEqual(git("remote",where=dest),"")
                self.assertEqual(git("diff",where=dest),"")
                self.assertNotEqual(git("diff","--cached",where=dest),"")
            self.assertEqual((source/"work.txt").read_text(),"private local edit\n")
            with self.assertRaises(FileExistsError):
                take.prepare(kit,spec,parent/"trial",source)
            with self.assertRaises(ValueError):
                take.prepare(kit,spec,source/"output",source)
            with self.assertRaises(ValueError):
                take.prepare(kit,spec,kit/"output",source)
            with self.assertRaises(ValueError):
                take.prepare(kit,spec,parent/"bad",source,revision="--tags")
            steps[-1]["tree"] = "0"*40
            with self.assertRaisesRegex(ValueError,"unexpected result tree"):
                take.prepare(kit,spec,parent/"drift",source)
