"""Local regression checks. Run with python3 -B -m unittest discover -s checks."""
from copy import deepcopy
import hashlib
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
import sys
import contextlib
import io
from unittest.mock import patch
import zipfile
import re
import base64

BASE=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(BASE))
import build
import study
import prepare
from study import trial

GO=BASE/"field-notes"/"url-encode"
DEMO=BASE/"samples"

class MethodTests(unittest.TestCase):
    def setUp(self):
        self.run_data=study.read(GO/"results"/"encode_751028.json")
        self.meta=study.read(GO/"study.json")

    def test_separate_evidence(self):
        for key in ("theory","units","plan","uncertainty","omissions","risk","credit","machine","profiling","datasets"):
            bad=deepcopy(self.meta)
            del bad[key]
            with self.subTest(key=key),self.assertRaises(ValueError):study.metadata(bad)
        for section,fields in (("machine","os runtime model cores arch memory conditions"),("profiling","scope data tool caution")):
            for key in fields.split():
                bad=deepcopy(self.meta)
                bad[section][key]="[complete me]"
                with self.subTest(key=key),self.assertRaises(ValueError):study.metadata(bad)
        for key in ("sampling","files","scope","origin","construction","source"):
            bad=deepcopy(self.meta)
            del bad["datasets"][0][key]
            with self.subTest(key=key),self.assertRaises(ValueError):study.metadata(bad)
        bad=deepcopy(self.meta)
        bad["production_evidence"]=True
        with self.assertRaises(ValueError):study.metadata(bad)

    def test_schedule_integrity(self):
        def missing(t):t["rows"].pop()
        def duplicate(t):t["rows"][1]=t["rows"][0]
        def wrong_work(t):t["rows"][2]["candidate"]["ops"]+=1
        def wrong_result(t):t["rows"][0]["control"]["check"]="different"
        def wrong_order(t):t["rows"][1]["order"]=t["rows"][0]["order"]
        def too_short(t):t["rows"][1]["candidate"]["ns"]=0
        def same(t):t["binaries"]["candidate"]=t["binaries"]["base"]
        def fraction(t):t["rows"][0]["control"]["ns"]=1.5
        for change in (missing,duplicate,wrong_work,wrong_result,wrong_order,too_short,same,fraction):
            bad=deepcopy(self.run_data)
            change(bad)
            with self.subTest(change=change.__name__),self.assertRaises(ValueError):study.check_run(bad)

    def test_truthful_screen(self):
        fixed=deepcopy(self.run_data)
        for row in fixed["rows"]:
            row["base"]["ns"]=row["control"]["ns"]=10_000_000
            row["candidate"]["ns"]=8_000_000
        self.assertEqual(study.check_run(fixed)[0],"Meets brief")
        def changed(case,speed,role="candidate"):
            other=deepcopy(fixed)
            for row in other["rows"]:
                if row["workload"]==case:row[role]["ns"]=speed
            return study.check_run(other)[0]
        self.assertEqual(changed("tiny",10_600_000),"Over budget")
        self.assertEqual(changed("plain",9_600_000),"Below target")
        self.assertEqual(changed("plain",10_000_000),"Inconclusive")
        self.assertEqual(changed("many",11_000_000,"control"),"Inconclusive")
        self.assertEqual(changed("plain",500_000),"Inconclusive")
        exact=study.read(next(DEMO.glob("exact_832*.json")))
        exact["rows"][0]["candidate"]["bytes"]+=1
        self.assertEqual(study.check_run(exact)[0],"Over budget")

    def test_manifest_is_data(self):
        for value in ["a/b","verify","a\nb","--help","A","plain"]:
            m=deepcopy(self.run_data["case"])
            m["workloads"][1]["id"]=value
            with self.subTest(value=value),self.assertRaises(ValueError): trial.manifest(m)
        m=deepcopy(self.run_data["case"])
        m["command"]="unrecognized"
        with self.assertRaises(ValueError):trial.manifest(m)
        for relative in ["../outside","/etc/hosts","a/../b","sub//target","a\nb"]:
            with self.assertRaises(ValueError):study.safe(BASE,relative)

    def test_draft_does_not_publish(self):
        first=next(DEMO.glob("exact_832*.json"))
        second=next(DEMO.glob("exact_954*.json"))
        mat=["case.json","baseline.c","codec.h","examples/exact.c","driver.c","play.py","README.md"]
        with TemporaryDirectory() as path,contextlib.redirect_stdout(io.StringIO()):
            out=Path(path)/"new-note"
            with self.assertRaises(ValueError):prepare.new(first,first,out,BASE/"starter",mat)
            with self.assertRaises(ValueError):prepare.new(first,second,out,BASE/"starter",["case.json","baseline.c"])
            prepare.new(first,second,out,BASE/"starter",mat)
            self.assertEqual(study.read(out/"note.json")["visibility"],"draft")
            with self.assertRaises(ValueError):prepare.check(out)
            with self.assertRaises(ValueError):prepare.new(first,second,out,BASE/"starter",mat)
            note=study.read(out/"note.json")
            note.update(status="Promising",tag="Allocation",title="Local C example",source="https://example.org/trial",
                        approach="Count prefix lengths",scope="Single machine",checks="Binary comparison",replay="python3 play.py --demo",requires="Python 3 and cc")
            note["sections"][2][1]="Test other sizes."
            note["sections"][3][1]="Repeat on a real caller."
            (out/"note.json").write_text(json.dumps(note))
            meta=study.read(out/"study.json")
            meta.update(theory="Skipping a width formatting pass saves work.",plan="Local targets",omissions="No field traffic",
                        risk="Long inputs",credit="Local example",application="Try a new input",profiling=self.meta["profiling"])
            meta["machine"].update(model="test CPU",cores="two",memory="2 GiB",os="test machine",conditions="simulated metadata")
            meta["datasets"][0].update(label="Generated examples",origin="synthetic",scope="Function",construction="Small binary inputs",sampling="Fixed fixture set",source="driver.c")
            (out/"study.json").write_text(json.dumps(meta))
            prepare.check(out)
            (out/"driver.c").write_text("changed")
            with self.assertRaises(ValueError):prepare.check(out)

    def test_replay_evidence(self):
        study.validate(GO,self.meta)
        first=study.read(GO/"corpus/results/http_719114.json")
        study.check_corpus(GO/"corpus",first)
        self.assertEqual(study.check_run(first)[0],"Inconclusive")
        final=study.read(BASE/"checks/rehearsal/http_761823.json")
        self.assertEqual(final["binaries"],first["binaries"])
        self.assertEqual(study.check_run(final)[0],"Inconclusive")
        for f in list(DEMO.glob("*.json"))+list((DEMO/"pilot").glob("*_*.json")):
            data=study.read(f)
            for name,digest in data["sources"].items():
                source=DEMO/"pilot"/name if f.parent.name=="pilot" and name in ("driver.c","case.json") else BASE/"starter"/name
                self.assertEqual(trial.digest(source),digest,name)
            study.check_run(data)

    def test_pack_is_self_contained(self):
        root=BASE/"docs"
        body=(root/"index.html").read_text()
        if (root/"speed_trials.js").exists():
            script=(root/"speed_trials.js").read_bytes()
            self.assertIn('integrity="'+build.script_hash(script)+'"',body)
        else:
            script=body.split("<script>",1)[1].split("</script>")[0].encode()
        key=base64.b64encode(hashlib.sha256(script).digest()).decode()
        self.assertIn("sha256-"+key,body)
        feed=study.read(root/"feed.json")
        self.assertEqual(len(feed["items"]),len(list((root/"notes").glob("*.html"))))
        for p in root.rglob("*"):
            if not p.is_file():continue
            if p.suffix==".zip":
                with zipfile.ZipFile(p) as z:
                    self.assertIsNone(z.testzip())
                    self.assertFalse(any(k.endswith(".pb.gz") or ".." in k or k.startswith("/") for k in z.namelist()))
                    files=[z.read(k) for k in z.namelist()]
            else:files=[p.read_bytes()]
            for data in files:
                for token in [b"/Users/",b"/private/tmp/",b"/var/folders/",b"@users.noreply.github.com"]:
                    if token in data:self.fail("private path or identifier in "+p.name)
        for p in (root/"notes").glob("*.html"):
            for dest in re.findall(r'href="([^"]+)"',p.read_text()):
                if dest.startswith(("https://","data:")):continue
                self.assertTrue((p.parent/dest.split("#")[0]).is_file(),dest)

if __name__=="__main__":unittest.main()
