"""Publishing paths, instruction evidence and standalone download checks."""
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
import zipfile

BASE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BASE))
import build
from checks.check_onboarding import Links


class EditionTests(unittest.TestCase):
    def test_hosted_script_can_return_to_a_self_contained_edition(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            old = build.script_tag(root, "first()", True)
            (root / "index.html").write_text(old)
            app = root / "speed_trials.js"
            self.assertIn(build.script_hash(b"first()"), old)
            app.write_text("manual change")
            with self.assertRaisesRegex(ValueError,"unrecognized script"):
                build.script_tag(root, "next()", False)
            self.assertEqual(app.read_text(), "manual change")
            app.write_text("first()")
            self.assertIn("next()", build.script_tag(root, "next()", False))
            self.assertFalse(app.exists())

    def test_project_paths_and_custom_domain(self):
        site, repo = build.pages_target("Example/speed-trials", "")
        self.assertEqual(site, "https://example.github.io/speed-trials/")
        self.assertEqual(repo, "https://github.com/Example/speed-trials")
        root, _ = build.pages_target("Example/example.github.io", "")
        self.assertEqual(root, "https://example.github.io/")
        domain, project = build.pages_target("Example/speed-trials", "https://example.org/lab")
        self.assertEqual((domain, project), ("https://example.org/lab/", repo))
        for slug, url in [("org/repo/extra", ""), ("org/..", ""), ("", "https://example.org?q=1"),
                          ("", "http://example.org"), ("", "https://example.org/#home")]:
            with self.subTest(slug=slug, url=url), self.assertRaises(ValueError):
                build.pages_target(slug, url)

    def test_social_preview_keeps_the_host_prefix_and_escapes_the_caption(self):
        base = "https://example.org/projects/speed-trials/"
        markup = build.preview_tags("Puzzle", "Go", base+"copy.html", base+"go_puzzle.png", 'A & "B"')
        self.assertIn('property="og:image" content="'+base+'go_puzzle.png"', markup)
        self.assertIn('content="A &amp; &quot;B&quot;"', markup)
        self.assertIn('content="summary_large_image"', markup)
        self.assertNotIn('og:image', build.preview_tags("Puzzle", "Go"))

    def test_terms_propagate_without_changing_pack_inputs(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "SOURCES.md").write_text("source information")
            (root / "main.txt").write_text("example")
            (root / "LICENSE").write_text("test terms")
            assets = {"main.txt":root / "main.txt"}
            with patch.object(build, "ROOT", root):
                build.pack(root / "download.zip", assets)
            self.assertEqual(set(assets), {"main.txt"})
            with zipfile.ZipFile(root / "download.zip") as pack:
                self.assertEqual(pack.read("LICENSE"), b"test terms")
                self.assertEqual(pack.read("SOURCES.md"), b"source information")
            (root / "LICENSE").unlink()
            with patch.object(build, "ROOT", root), self.assertRaises(ValueError):
                build.pack(root / "other.zip", assets)
            self.assertFalse((root / "other.zip").exists())

    def test_site_links_and_downloads_match_the_source(self):
        root = BASE / "docs"
        terms = (BASE / "LICENSE").read_bytes()
        self.assertEqual((root / "license.txt").read_bytes(), terms)
        self.assertEqual((root / "sources.md").read_bytes(), (BASE / "SOURCES.md").read_bytes())
        for name in ("walkthrough.mp4", "walkthrough.png", "favicon.svg", "touch_icon.png", "buckets.svg", "share.png", "go_puzzle.png"):
            self.assertEqual((root / name).read_bytes(), (BASE / "source" / name).read_bytes())
        for page in root.rglob("*.html"):
            with self.subTest(page=page):
                links = Links(page.read_bytes()).links
                for rel, filename in [("license","license.txt"), ("icon","favicon.svg"),
                                      ("apple-touch-icon","touch_icon.png")]:
                    paths = {(page.parent / l["href"]).resolve() for l in links if l.get("rel")==rel}
                    self.assertEqual(paths, {root / filename})
                    self.assertTrue((root / filename).is_file())
        feed = json.loads((root / "feed.json").read_text())
        origin = feed.get("home_page_url")
        if origin:
            self.assertEqual(feed["feed_url"], origin + "feed.json")
        for item in feed["items"]:
            path = "notes/" + item["id"].split("/")[1] + ".html"
            self.assertTrue((root / path).is_file())
            if origin:
                self.assertEqual(item["url"], origin + path)
        page = (root / "copy.html").read_text()
        self.assertIn("downloads/array_copy.zip", page)
        if origin:
            self.assertIn('rel="canonical" href="' + origin + 'copy.html"', page)
        for path in (root / "downloads").glob("*.zip"):
            with zipfile.ZipFile(path) as pack:
                self.assertEqual(pack.read("SOURCES.md"), (BASE / "SOURCES.md").read_bytes())
                self.assertEqual(pack.read("LICENSE"), terms)
                if path.name == "array_copy.zip":
                    for name in ("copy.go", "copy_test.go", "darwin_arm64.txt", "linux_amd64.txt"):
                        self.assertEqual(pack.read("array-copy/" + name),
                                         (BASE / "examples" / "array-copy" / name).read_bytes())
