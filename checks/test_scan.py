"""Exercise the distributed kit as a user with a clean, local workspace."""
import json
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]


class LocalScan(unittest.TestCase):
    def setUp(self):
        space = TemporaryDirectory()
        self.addCleanup(space.cleanup)
        self.root = Path(space.name)
        self.kit = self.root/"scan kit"
        with ZipFile(ROOT/"docs"/"downloads"/"scan.zip") as z:
            for name in z.namelist():
                self.assertFalse(Path(name).is_absolute() or ".." in Path(name).parts)
            for name, path in [("speed/scan.go", "scanner/scan.go"), ("memory/scan.go", "memory/scan.go")]:
                self.assertEqual(z.read(name), (ROOT/path).read_bytes())
            z.extractall(self.kit)

    def cli(self, *args, status=0):
        p = subprocess.run(["node", "scan.cjs", *args], cwd=self.kit, capture_output=True, text=True,
                           env={**os.environ, "GOPROXY":"off", "GOTOOLCHAIN":"local", "GOWORK":"off"})
        self.assertEqual(p.returncode, status, p.stderr[:500])
        return p

    def test_reject_ambiguous_and_misleading_evidence(self):
        self.cli("check", "example.json")
        def change(key, value):
            data = json.loads((self.kit/"example.json").read_text())
            data["projects"][0]["findings"][0][key] = value
            return data
        ambiguous = change("line", 8)
        ambiguous["projects"][1]["id"] = ambiguous["projects"][0]["id"].upper()
        blocked = change("line", 8)
        blocked["projects"][0]["status"] = "blocked"
        path = self.root/"review.json"
        for raw, expected in [
            (change("file", "../private.go"), "relative file"),
            (change("technique", "speed/io"), "missing from examined"),
            (change("basis", "syntax"), "confidence to low"),
            (change("line", 0), "positive source line"),
            (ambiguous, "Duplicate project"),
            (blocked, "no source review"),
        ]:
            with self.subTest(expected):
                path.write_text(json.dumps(raw))
                self.assertIn(expected, self.cli("check", path, status=1).stderr)
        self.cli("scan", "first/api", "second/api", status=1)
        self.cli("scan", "https://github.com/go-chi/chi", status=1)
        for alias in ["team//api", "team/./api", "team/../api", "team/", "a"*151]:
            with self.subTest(alias=alias):
                self.assertIn("Project ID", self.cli("scan", alias+"=../worker", status=1).stderr)
        self.assertIn("unique IDs", self.cli("scan", "team/api=a", "TEAM/API=b", status=1).stderr)
        self.assertIn("folder", self.cli("scan", "team/api=", status=1).stderr)

    @unittest.skipUnless(shutil.which("go"), "local Go tools unavailable")
    def test_named_checkout_matches_agent_id_without_reinterpreting_a_literal_path(self):
        project = self.root/"source tree"
        project.mkdir()
        (project/"work.go").write_text("package work\n")
        literal = self.kit/"apps/mode=dev/api"
        literal.mkdir(parents=True)
        (literal/"api.go").write_text("package api\n")
        self.assertIn("Ambiguous", self.cli("scan", "apps/mode=dev/api", status=1).stderr)
        result = self.cli("scan", f"team/api={project}", "./apps/mode=dev/api", "team/other=../missing", status=2)
        projects = json.loads(result.stdout)["projects"]
        self.assertEqual([(p["id"], p["status"]) for p in projects],
                         [("team/api","partial"), ("api","partial"), ("team/other","blocked")])
        self.assertNotIn(str(self.root), result.stdout)
        self.assertNotIn("source tree", result.stdout)

    @unittest.skipUnless(shutil.which("go"), "local Go tools unavailable")
    def test_input_snapshot_and_bounded_sampling(self):
        folder = self.root/"many"
        folder.mkdir()
        code = ('package app\nimport "io"\n' + "".join(
            f"func sum{i}(a [128]int) int {{ x:=0; for _,v:=range a{{x+=v}}; return x }}\n"
            for i in range(130)) +
            "func body(src io.Reader) ([]byte,error){return io.ReadAll(src)}\n"
            "func view(data []byte) []byte {return data[1:]}\n")
        path = folder/"large.go"
        path.write_text(code)

        def project():
            return json.loads(self.cli("scan", "../many").stdout)["projects"][0]
        first = project()
        self.assertEqual(len(first["findings"]), 100)
        self.assertTrue({"memory/views", "memory/stream", "speed/cpu_copy"} <=
                        {f["technique"] for f in first["findings"]})
        self.assertTrue(any("speed matches omitted" in g for g in first["gaps"]))
        self.assertEqual(first, project())
        path.write_text(code+"// Same matches, different working tree\n")
        edited = project()
        self.assertEqual(first["findings"], edited["findings"])
        self.assertNotEqual(first["revision"], edited["revision"])
        for a, b in zip(first["checks"], edited["checks"]):
            self.assertRegex(a, r"Input SHA-256 [0-9a-f]{64}$")
            self.assertNotEqual(a, b)

    @unittest.skipUnless(shutil.which("go"), "local Go tools unavailable")
    def test_batch_keeps_good_projects_when_one_is_blocked(self):
        for where in ["one/lib", "two/lib", "empty", "broken"]:
            (self.root/where).mkdir(parents=True)
        first, second = self.root/"one/lib", self.root/"two/lib"
        # A forbidden dependency cannot be resolved. Both tools must still parse the files.
        (first/"work.go").write_text('''package app
import _ "example.invalid/no_download"
func sum(rr [128]int) int { x:=0; for _,v:=range rr{x+=v}; return x }
''')
        (second/"read.go").write_text('''package app
import "io"
func payload(src io.Reader) ([]byte,error){return io.ReadAll(src)}
''')
        (self.root/"broken/no.go").write_text("not Go")
        (second/"invalid_test.go").write_text("ignored")
        (second/"external.go").symlink_to(first/"work.go")
        before = {f:f.read_bytes() for folder in (first,second) for f in folder.iterdir()}
        result = self.cli("scan", "alpha=../one/lib", "beta=../two/lib", "../missing", "../empty", "../broken", status=2)
        self.assertNotIn(str(self.root), result.stdout)
        a, b, missing, empty, broken = json.loads(result.stdout)["projects"]
        self.assertIn("speed/cpu_copy", [lead["technique"] for lead in a["findings"]])
        self.assertEqual({lead["file"] for lead in b["findings"]}, {"read.go"})
        self.assertIn("memory/stream", [lead["technique"] for lead in b["findings"]])
        for p in (a, b):
            self.assertEqual(p["status"], "partial")
            for f in p["findings"]:
                self.assertEqual((f["basis"], f["confidence"]), ("syntax","low"))
        for p in (missing, empty, broken):
            self.assertEqual(p["status"], "blocked")
            self.assertTrue(p["gaps"])
        self.assertEqual(before, {f:f.read_bytes() for folder in (first,second) for f in folder.iterdir()})
        report = self.root/"report.json"
        report.write_text(result.stdout)
        self.cli("check", report)
        second_scan = json.loads(self.cli("scan", "--speed", "alpha=../one/lib").stdout)
        self.assertEqual(second_scan["goals"], ["speed"])
        self.assertEqual(second_scan["projects"][0]["findings"], a["findings"])


if __name__ == "__main__":
    unittest.main()
