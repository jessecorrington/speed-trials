"""Checks for index calculations, safety and refresh. No network or benchmark runs."""
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import io
import shutil
import subprocess
import sys
import unittest
import zipfile

BASE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BASE / "library-index"))
import index
import go_imports


class IndexTests(unittest.TestCase):
    def setUp(self):
        self.rows = index.read(index.ROOT / "registry.json")
        self.catalog = index.read(index.CATALOG)

    def test_multiple_binaries_alternatives_and_aliases(self):
        text = """Package: liba
Source: source-a (2.1-4)
Version: 2.1-5
Provides: liba-abi2, shared-alias

Package: other-a
Version: 1
Provides: shared-alias, liba-ambiguous

Package: liba-ambiguous
Version: 1

Package: one-bin
Version: 1
Source: project-a
Depends: unrelated,
 liba-abi2:any (>= 2)

Package: one-helper
Source: project-a
Version: 2
Pre-Depends: liba:native

Package: two
Version: 1
Pre-Depends: liba (>= 1)
Built-Using: some-go-src (= 4)

Package: three
Version: 1
Depends: liba | shared-alias, shared-alias, one-bin
Recommends: liba
Static-Built-Using: some-go-src (= 4)

Package: builtin
Version: 1
Source: source-a
Depends: liba
"""
        a, b = ("runtime", "liba"), ("build", "some-go-src")
        count, binaries, refs, aliases = index.extract(index.paragraphs(io.StringIO(text)), {a, b})
        self.assertEqual(count, 8)
        self.assertEqual(binaries["liba"], ("source-a", "2.1-5"))
        self.assertEqual(aliases, {"liba-abi2": "liba"})
        self.assertEqual(set(refs[a]), {"project-a", "two"})
        self.assertEqual(set(refs[b]), {"two", "three"})
        self.assertEqual(refs[a]["project-a"], ("one-bin", "Depends", "liba-abi2"))

    def test_score_semantics(self):
        # Half-report coverage, a decade of dependency reach, tier two.
        s = index.score(50,100,9,2)
        self.assertAlmostEqual(s["breadth"],7.5,places=3)
        self.assertEqual(s["total"],42)  # the unrounded term is just under 7.5
        self.assertEqual(index.score(1,100,0,0)["total"],1)
        self.assertEqual(index.score(100,100,10001,4)["total"],100)
        self.assertEqual(index.score(0,100,0,0)["total"],0)
        self.assertEqual(index.score(50,100,9,4)["data_only"],s["data_only"])
        for bad in ((-1,1,0,1),(2,1,0,1),(0,0,0,1),(True,1,0,1),(1,2,-1,1),(1,1,1,5)):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                index.score(*bad)

    def test_registry_fails_closed(self):
        index.validate_registry(self.rows, self.catalog)
        for props in ({"id":self.rows[1]["id"]},{"proxy":self.rows[1]["proxy"]},
                      {"upstream":"javascript:demo()"}, {"name":""},
                      {"evidence":dict(self.rows[0]["evidence"],technique="bad")},
                      {"test":dict(self.rows[0]["test"],guard="")}):
            with self.subTest(keys=list(props)),self.assertRaises(ValueError):
                index.validate_registry([dict(self.rows[0],**props), *self.rows[1:]], self.catalog)
        with self.assertRaises(ValueError):
            index.validate_registry(self.rows,self.catalog,set())

    def test_missing_is_not_zero_and_inputs_are_checked(self):
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)/"data"
            shutil.copytree(index.SNAP,folder)
            path = folder/"observations.json"
            s = index.read(path)
            s["observations"]["zlib"]["reports"]=None
            index.write(path,s)
            zero = {r["id"]:r for r in index.assemble(self.rows,folder)["libraries"]}
            self.assertIsNone(zero["zlib"]["score"])
            self.assertIsNone(zero["chi"]["score"])
            self.assertGreater(zero["chi"]["go"]["modules"],0)
            self.assertIsNone(zero["faiss"]["score"])
            s["observations"]["zlib"]["consumers"]+=1
            index.write(path,s)
            with self.assertRaisesRegex(ValueError, "consumer count"):
                index.assemble(self.rows,folder)
            (folder/"dependencies.csv.gz").write_bytes(b"changed")
            with self.assertRaisesRegex(ValueError, "changed dependency"):
                index.assemble(self.rows,folder)

    def test_rejects_mismatched_import_path_and_sources(self):
        with TemporaryDirectory() as tmp:
            file = Path(tmp)/"imports.json"
            records = index.read(index.ROOT/"go_counts.json")
            records["pgx"]["path"]="somewhere.else/path"
            index.write(file,records)
            with self.assertRaises(ValueError):
                go_imports.read_counts(file)
            with self.assertRaisesRegex(ValueError,"new snapshot folder"):
                index.create_snapshot(self.rows,Path(tmp),Path(tmp),"2026-12-21")
            (Path(tmp)/"Release").write_text("Version: 13.8\nCodename: trixie\n")
            with self.assertRaisesRegex(ValueError,"Release digest"):
                index.create_snapshot(self.rows,Path(tmp),Path(tmp)/"next","2026-12-21")

    def test_audience_export_rebuilds_from_toolkit_alone(self):
        downloads=BASE/"docs/downloads"
        with TemporaryDirectory() as tmp:
            root=Path(tmp)
            with zipfile.ZipFile(downloads/"toolkit.zip") as archive:
                archive.extractall(root)
            export=root/"local.json"
            subprocess.run([sys.executable,"-B","library-index/index.py","export",str(export)],
                           cwd=root,check=True,capture_output=True)
            self.assertEqual(export.read_bytes(),(downloads/"library_index.json").read_bytes())
            for file in ("README.md","measurement_policy.md","library-index/README.md","scanner/README.md"):
                self.assertTrue((root/file).is_file())
            with zipfile.ZipFile(downloads/"gpu_offload.zip") as archive:
                archive.extractall(root)
            self.assertIn("busy", (root/"gpu-offload/README.md").read_text())
            subprocess.run([sys.executable,"-B","replay.py","--verify"], cwd=root/"gpu-offload",
                           check=True, capture_output=True)
            self.assertTrue(all(r["_timing_status"].startswith("exploratory")
                                for r in index.read(BASE/"docs/feed.json")["items"]))

if __name__=="__main__":
    unittest.main()
