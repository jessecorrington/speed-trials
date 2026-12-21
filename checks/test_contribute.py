"""Rehearse the contributor path without remote access or measured performance."""
from contextlib import redirect_stdout
from copy import deepcopy
import io
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from xml.etree import ElementTree
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
import charts
import contribute
import take


class VisualEvidence(unittest.TestCase):
    def test_ranges_finite_labels_safe_and_negative_values_supported(self):
        data = [take.describe("same & <different>","ms","paired",[100,10,20],[15,11,21]),
                take.describe("nothing","events","count",[0],[0]),
                take.describe("signed","units","separate",[-1,-2],[-2,10])]
        svg = charts.image("user/project","a"*40,data,"unverified",True)
        document = ElementTree.fromstring(svg)
        self.assertTrue(all(float(rect.get("width"))>=0 for rect in document.iter("{http://www.w3.org/2000/svg}rect")))
        self.assertIn("same &amp; &lt;different&gt;",svg)
        text = charts.markdown(data)
        self.assertIn("Paired Δ +1 · lower in 1 of 3",text)
        self.assertIn("Separate samples",text)
        count_text=charts.markdown(data[1:2])
        self.assertIn("no estimate of variability",count_text)
        self.assertNotIn("Paired",count_text)
        self.assertNotIn("range",count_text)
        self.assertNotIn("speedup",text)
        self.assertNotIn("file://",text)
        with self.assertRaises(ValueError):
            charts.image("project","b"*40,[{**data[0],"case":"bad\nlabel"}],"busy")

    def test_csv_ids_cannot_be_ambiguous_or_hide_data(self):
        form=take.evidence_form(dict(repo="a/b",base="a"*40))
        with TemporaryDirectory() as folder:
            path=Path(folder)/"data.csv"
            header="role,sample,base,change\n"
            for row in ["primary,1,3,4\nprimary,1,4,8","other,1,2,3","primary,2,1","primary,1,4,5,6"]:
                path.write_text(header+row)
                with self.assertRaises((ValueError,TypeError)):
                    contribute.read_csv(deepcopy(form),path)
            path.write_text(header+"primary,2,5,2\nprimary,1,4,8\n")
            self.assertEqual(contribute.read_csv(form,path),{"primary":[1,2]})
            self.assertEqual((form["primary"]["base"],form["primary"]["change"]),([4,5],[8,2]))
            with self.assertRaisesRegex(ValueError,"arrays empty"):
                contribute.read_csv(form,path)


@unittest.skipUnless(shutil.which("git"),"Git is required for the disposable test fixture")
class LocalHandoff(unittest.TestCase):
    def test_start_edit_finish_and_check_committed_tree(self):
        with TemporaryDirectory() as temp, redirect_stdout(io.StringIO()):
            parent=Path(temp)/"folder with spaces"
            kit,upstream,work=[parent/k for k in ("kit","upstream","work")]
            upstream.mkdir(parents=True)
            def git(*args,where=upstream):
                return subprocess.check_output(["git","-c","core.hooksPath=/dev/null","-c","commit.gpgSign=false",
                    "-c","user.name=Fixture","-c","user.email=test@example.invalid",*args],
                    cwd=where,text=True).strip()
            def run(*args,err=None):
                p=subprocess.run([sys.executable,"-B","take.py",*args],cwd=kit,text=True,capture_output=True)
                if err:
                    self.assertNotEqual(p.returncode,0)
                    self.assertIn(err,p.stderr)
                else:
                    self.assertEqual(p.returncode,0,p.stderr)
                return p.stdout
            git("init","-q","-b","master")
            item=upstream/"tree.go"
            item.write_text("package example\nvar n = 10\n")
            git("add","tree.go")
            git("commit","-qm","original")
            with ZipFile(ROOT/"docs/downloads/pickup_chi.zip") as z:
                z.extractall(kit)
            spec=take.verify(kit)
            item.write_text("package example\nvar n = 11\n")
            git("add","tree.go")
            change=kit/"change.patch"
            change.write_text(git("diff","--cached")+"\n")
            spec["files"]["change.patch"]=take.digest(change)
            (kit/"pickup.json").write_text(json.dumps(spec))
            item.write_text("private original checkout change\n")
            run("start",work,"--source",upstream,"--current")
            run("start",work,"--source",upstream,"--current",err="exist")
            self.assertEqual(item.read_text(),"private original checkout change\n")
            trial=work/"trial"
            self.assertEqual(git("remote",where=trial),"")
            self.assertEqual((trial/"tree.go").read_text(),"package example\nvar n = 11\n")
            run("finish",work,err="complete scope")
            (trial/"tree.go").write_text("package example\nvar n = 12\n")
            run("check",work,err="unstaged")
            git("add","tree.go",where=trial)
            run("finish",work,err="different revision or candidate")
            scratch=work.parent/"fixture"
            run("scratch",work,scratch)
            self.assertEqual((scratch/"trial"/"tree.go").read_text(),(trial/"tree.go").read_text())
            self.assertEqual((scratch/"baseline"/"tree.go").read_text(),"package example\nvar n = 10\n")
            self.assertFalse((scratch/"trial"/".git").exists())
            (scratch/"trial"/"tree.go").write_text("scratch change\n")
            self.assertIn("12",(trial/"tree.go").read_text())
            run("scratch",work,scratch,err="exist")
            run("scratch",work,trial/"fixture",err="outside")
            form=work/"retry.json"
            run("form",work,form)
            revised=json.loads(form.read_text())
            for t in ("scope","dataset","machine","build","conditions","protocol","correctness","control",
                      "limitations","credit"):
                revised[t]="synthetic fixture for "+t

            revised["primary"].update(case="synthetic <a>",unit="objects",method="paired")
            revised["competing_cost"].update(case="stack",unmeasured_reason="not available in this fixture")
            form.write_text(json.dumps(revised))
            csv=work/"input.csv"
            csv.write_text("role,sample,base,change\nprimary,3,20,21\nprimary,2,10,11\nprimary,1,100,15\n")
            review=work/"review"
            run("finish",work,"--evidence",form,"--samples",csv)
            text=(review/"draft.md").read_text()
            self.assertIn("Exploratory",text)
            self.assertIn("unmeasured",text.lower())
            self.assertIn("Paired Δ +1",text)
            self.assertNotIn("synthetic <a>",(review/"preview.html").read_text())
            self.assertIn("primary,3,20.0,21.0",(review/"samples.csv").read_text())
            self.assertEqual(json.loads((review/"evidence.json").read_text())["primary"]["base"],[100,10,20])
            self.assertIn('href="candidate.patch"',(review/"preview.html").read_text())
            prompt=(review/"resume.md").read_text()
            self.assertIn(git("write-tree",where=trial),prompt)
            self.assertIn("check WORK --review REVIEW",prompt)
            self.assertNotIn(str(parent),prompt)
            self.assertNotIn("synthetic fixture",prompt)
            self.assertIn("Copy follow-up prompt",(review/"preview.html").read_text())
            self.assertNotIn("gh pr create",contribute.next_steps({**spec,"path":"discuss"},json.loads((review/"stats.json").read_text())["comparison"]))
            for filename,error in (("chart.svg","chart changed"),("evidence.json","changed evidence.json"),
                                   ("candidate.patch","changed candidate.patch"),("samples.csv","changed samples.csv"),
                                   ("draft.md","changed draft.md"),("next.md","changed next.md"),("resume.md","changed resume.md"),
                                   ("preview.html","changed preview.html")):
                original=(review/filename).read_bytes()
                (review/filename).write_bytes(original+b" ")
                run("check",work,"--review",review,err=error)
                (review/filename).write_bytes(original)
            stats=(review/"stats.json").read_text()
            (review/"stats.json").write_text(json.dumps({**json.loads(stats),"dataset":"other workload"}))
            run("check",work,"--review",review,err="study details")
            (review/"stats.json").write_text(stats)
            git("apply","--check",str(review/"candidate.patch"),where=work/"baseline")
            run("check",work,"--review",review,"--committed",err="not been committed")
            git("commit","-qm","reviewed fixture",where=trial)
            run("check",work,"--review",review,"--committed")
            self.assertEqual(git("remote",where=trial),"")
            stray=trial/"unreviewed.txt"
            stray.write_text("scratch")
            run("check",work,err="untracked")
            git("add","unreviewed.txt",where=trial)
            run("check",work,err="additional paths")
            run("check",work,"--review",review,"--include","unreviewed.txt",err="stale")
            (work/"baseline/tree.go").write_text("different\n")
            git("add","tree.go",where=work/"baseline")
            run("check",work,err="baseline changed")
