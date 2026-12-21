"""Check the memory handbook, archive provenance and local toolkit contract."""
import csv
from hashlib import sha256
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from urllib.parse import urljoin, urlsplit, unquote
from xml.etree import ElementTree
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from checks.check_onboarding import check_site
import contribute
import memory_track
from memory import ownership
import take

DOWNLOADS = ROOT/"docs/downloads"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


class Memory(unittest.TestCase):
    def test_static_routes_between_tracks(self):
        """Follow the handbooks and the site as files, including local section links."""
        class Page(HTMLParser):
            def __init__(self,path):
                super().__init__()
                self.ids=[]
                self.links=[]
                self.feed(path.read_text(encoding="utf-8"))
                self.close()

            def handle_starttag(self,tag,attrs):
                a=dict(attrs)
                if "id" in a:
                    self.ids.append(a["id"])
                if tag in {"a","link","img","script","video","source"}:
                    self.links.extend(a[k] for k in ("href","src","poster") if a.get(k))

        root=DOWNLOADS.parent
        pages={path:Page(path) for path in root.rglob("*.html")}
        for path,page in pages.items():
            self.assertEqual(len(page.ids),len(set(page.ids)),path)
            for link in page.links:
                u=urlsplit(urljoin(path.as_uri(),link))
                if u.scheme!="file":
                    continue
                dest=Path(unquote(u.path))
                self.assertTrue(root in dest.parents and dest.is_file(),(path,link))
                # The Speed homepage resolves its hash routes at runtime.
                if u.fragment and dest in pages and dest!=root/"index.html":
                    self.assertIn(unquote(u.fragment),pages[dest].ids,(path,link))

    def test_distinct_owners_and_competing_peak(self):
        data=bytearray(1024)
        self.assertEqual(ownership.backing_bytes([data,memoryview(data)[4:6],memoryview(data)[:4]]),1024)
        other=ownership.run(1024,16,2,True)
        self.assertEqual((other["views"],other["copies"],other["copy_overlap"]),(1024,1056,1056))
        separate=ownership.run(1024,16,2)
        self.assertEqual((separate["views"],separate["copies"],separate["copy_overlap"]),(1024,32,1056))
        with self.assertRaises(ValueError):
            ownership.run(3,2,2)

    def test_cross_project_reach_and_status(self):
        directory=read(DOWNLOADS/"library_index.json")
        _,topics,projects=memory_track.records(directory)
        index=read(DOWNLOADS/"memory_index.json")
        self.assertEqual({p["id"] for p in index["proposals"]},set(projects))
        self.assertEqual({t["id"] for t in index["lessons"]},set(topics))
        self.assertEqual({s["id"] for s in index["studies"]},{"pgx","hiredis"})
        for p in directory["libraries"]:
            before=projects[p["id"]]["reach"]
            if p["score"]:
                p["score"].update(total=0,repetition=0)
                self.assertGreaterEqual(before,0)
                self.assertLessEqual(before,100)
            else:
                self.assertIsNone(before)
        self.assertEqual(projects,memory_track.records(directory)[2])

    def test_controls_and_reversals(self):
        with (ROOT/"pickups/pgx/samples.csv").open() as f:
            rows=list(csv.DictReader(f))
        for case,n,expected in [("After idle",10,(8,0)),("Narrow overwrite",10,(8,0)),
                                ("Full overwrite",10,(0,0)),("Small results",6,(-128,-128))]:
            for side,value in zip(("base","change"),expected):
                samples=[int(r["value"]) for r in rows if r["case"]==case and r["version"]==side]
                self.assertEqual(samples,[value]*n)
        with ZipFile(DOWNLOADS/"pickup_hiredis.zip") as archive:
            for side,want in [("base",151),("patched",55)]:
                cases={r["case"]:int(r["peak_requested_live"]) for r in csv.DictReader(archive.read("release/"+side+"-counts.csv").decode().splitlines())}
                self.assertEqual([cases[k] for k in ("set16","argv_set","nine")],[want,55,232])

    def test_detect_missing_or_stale_review(self):
        with TemporaryDirectory() as temp:
            dst=Path(temp)/"memory checks"
            shutil.copytree(ROOT/"docs",dst)
            url=dst.as_uri()+"/"
            broken=dst/"memory/scans/pgx.md"
            original=broken.read_bytes()
            broken.write_text("Incomplete")
            with self.assertRaisesRegex(ValueError,"memory brief"):
                check_site(url)
            broken.write_bytes(original)
            (dst/"downloads/memory_pgx.json").write_text("{}")
            with self.assertRaisesRegex(ValueError,"diverged"):
                check_site(url)

    def test_scanner_fixture_and_portable_reporting(self):
        """Only run our own freshly built sources after verifying their correspondence."""
        index=read(DOWNLOADS/"memory_index.json")
        self.assertEqual(sha256((DOWNLOADS/"memory.zip").read_bytes()).hexdigest(),index["toolkit"]["sha256"])
        with TemporaryDirectory() as temp, ZipFile(DOWNLOADS/"memory.zip") as kit:
            dst=Path(temp)
            for name in ["demo.go.txt","ownership.py","scan.go","cli.ts","report.ts"]:
                self.assertEqual(kit.read(name),(ROOT/"memory"/name).read_bytes())
            for name in ["ownership.py","scan.go","report.cjs","study.json"]:
                (dst/name).write_bytes(kit.read(name))
            (dst/"example.go").write_bytes(kit.read("demo.go.txt"))
            def run(*command,ok=True):
                env={**os.environ,"GOWORK":"off","GOENV":"off","GOTOOLCHAIN":"local","GOPROXY":"off"}
                p=subprocess.run(command,cwd=dst,capture_output=True,env=env,timeout=90)
                if ok:
                    self.assertEqual(p.returncode,0,p.stderr.decode())
                else:
                    self.assertNotEqual(p.returncode,0)
                    self.assertEqual(p.stdout,b"")
                return p.stdout
            leads=json.loads(run("go","run","scan.go","-json","example.go"))
            self.assertEqual(leads,json.loads(kit.read("demo_scan.json")))
            self.assertEqual([lead["Rule"] for lead in leads["Leads"]],["whole-input","reset-length","append-view","return-view"])
            (dst/"example.json").write_bytes(run(sys.executable,"-B","ownership.py","--study"))
            self.assertIn("Illustration",run("node","report.cjs","example.json").decode())
            archive=json.loads(kit.read("archives/pgx.json"))
            (dst/"archive.json").write_text(json.dumps(archive,sort_keys=True))
            self.assertEqual(json.loads(run("node","report.cjs","archive.json","--json")),archive)
            archive["samples"][0][3]+=1
            (dst/"archive.json").write_text(json.dumps(archive))
            run("node","report.cjs","archive.json","--stats",ok=False)
            (dst/"trial.json").write_text(json.dumps({**read(dst/"example.json"),"kind":"local","design":"paired","samples":[]}))
            data=b"role,sample,base,change\nprimary,1,100,110\nprimary,2,10,1\nprimary,3,11,12\ncompeting_cost,1,106,150\n"
            (dst/"pairs.csv").write_bytes(data)
            def report(*args,ok=True):
                return run("node","report.cjs","trial.json","pairs.csv",*args,ok=ok)
            self.assertEqual(report("--csv").replace(b"\r\n",b"\n"),data)
            self.assertEqual(ElementTree.fromstring(report("--svg")).tag,"{http://www.w3.org/2000/svg}svg")
            stats=json.loads(report("--stats"))["results"]
            self.assertEqual(stats[0]["paired"]["median"],1)
            self.assertIsNone(stats[1]["paired"])
            # Test the format boundary, without passing any archive into a real contribution.
            form={key:dict(base=[],change=[],unmeasured_reason="") for key in ("primary","competing_cost")}
            contribute.read_csv(form,dst/"pairs.csv")
            summary=take.describe("fixture","bytes","paired",form["primary"]["base"],form["primary"]["change"])
            self.assertEqual(stats[0]["paired"]["median"],summary["median_difference"])
            for invalid in (data+b"primary,1,2,3\n",data.replace(b"100,110",b"100,"),data.replace(b"100,110",b"100,-2")):
                (dst/"pairs.csv").write_bytes(invalid)
                report("--stats",ok=False)
            (dst/"pairs.csv").write_bytes(data)
            run("node","report.cjs","example.json","pairs.csv",ok=False)
