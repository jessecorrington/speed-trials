# Building a static edition

`python3 -B build.py` reads local files and writes an offline site in `docs/`. It never pushes, publishes, schedules work or runs benchmarks. The home page has a local copy of the toolkit. The example and static articles use files alongside it, so keep the folder intact. To inspect changes separately use `--out` with a new folder outside the repository. The build checks its output file list.

## Before a release

- Review the intended files and all derivative data. Check the [MIT License](LICENSE) and [source inventory](SOURCES.md) against the site and standalone downloads. Preserve third-party terms and notices, including the `upstream/` directory of each patch package.
- Use a clean source directory. Keep working notes, profiler dumps, compiler objects, raw third-party exports and personal run files outside it. Review the entire repository in addition to `docs/`. A file left out of a site build can still appear in public Git history.
- For the included version, `source/selection.json` names the full study. `visibility: preview` is the local study selection marker. An unselected note stays out of the site only. The six archive notes, C sample records, library index, array example and GPU experiment have their own inputs. Inspect all archive contents before sharing.
- Set up a corrections channel. The generated GitHub links assume this repository has Issues enabled.
- Review the patch selection and the [reproduction procedure](procedure.md#6-make-a-finding-reusable). Inspect `patches/*.html`, `llms.txt` and `downloads/pickups.json`. Confirm that the ZIP digests, agent briefs, project guidance and patch series match. Do not include working checkouts, personal reports or forks.

## Any static host

Keep the complete output tree together. The default build uses relative paths and embeds downloads for offline use. A build with `--origin` places the interactive application in a separate file with an integrity check. A text reader only needs the small HTML page and its linked briefs. ZIP and JSON downloads load on request.

The public edition lives at [jessecorrington.com/projects/speed-trials/](https://jessecorrington.com/projects/speed-trials/). To reproduce it, use a fresh output directory. Substitute your own site and repository for a fork. These commands read and write local files only.

~~~sh
python3 -B build.py --pages jessecorrington/speed-trials --origin https://jessecorrington.com/projects/speed-trials/ --out ../site-preview
python3 -B checks/check_onboarding.py --preview ../site-preview
node checks/browser_check.ts --preview ../site-preview
node checks/handbook_models.ts --preview ../site-preview
node checks/handbook_browser.ts --preview ../site-preview
node checks/memory_models.ts --preview ../site-preview
node checks/handbook_browser.ts --preview ../site-preview --memory
node checks/handbook_browser.ts --preview ../site-preview --project
node checks/handbook_browser.ts --preview ../site-preview --scan
~~~

The personal website serves this folder as a static snapshot under `public/projects/speed-trials/`. Keep the offline `docs/` build in this repository. The homepage preview shows the patch, project and language counts. When they change, update [the share layout](source/share.html), open it with `#patches` and capture the 1200 × 630 viewport as `source/patches.png`. The default layout produces `source/share.png` for the Linux study and `#puzzle` produces `source/go_puzzle.png`. Rebuild after changing the images.

The browser tests use the [browser check dependencies](README.md#rebuild-and-check) and answer requests from disk with networking disabled. Keep `walkthrough.html`, its poster and the MP4 together. The guide works without scripting or video playback. The homepage links to it without preloading the movie. Keep the `learn` directory intact with its shared CSS and script. Each page contains the lesson, default diagram, references and a question in the HTML.

Keep `memory/` and `downloads/` alongside `learn/`. The Memory track has a dedicated entry point, `memory/llms.txt`, a machine-readable directory, `downloads/memory_index.json`, and a separate `memory/feed.json` for the archived studies. Resolve each link from its declared base. The two memory reviews refer to the original patch archives. The Memory toolkit is separate from those archives. Offline pages carry their own download bytes for browsers that restrict local-file navigation.

The origin sets URLs in the feed, canonical tags, agent directory and individual patch pages. It can include a path prefix. Use HTTP to preview a build with an origin. For a double-click review use the default `docs/index.html` instead. Use `patches/hiredis.html` or another project page for an address that previews without JavaScript. The GitHub project links appear only when configured.

For code the visitor owns, follow **My project** from Speed or Memory. Confirm that `project.md` and both copies of `PROJECT.md` in the toolkits agree. With no project details the first prompt requests read-only inspection. A change to a form must stay out of links, storage and requests. Reopen an exported time case in the Speed designer and an empty byte study in the Memory log. Neither file is evidence. The `--project` browser check exercises these paths with disposable inputs.

For a new investigation, try **Scan a repo** from the home page. Follow **Libraries → Scan selected** on both tracks. A selection can use a fragment of public catalog IDs. No private text or report contents belong in a URL. Open the example, compare revisions and import a fresh report. Confirm that a malformed import leaves the current report intact. Run `node checks/handbook_browser.ts --scan` for the local site or insert `--preview FOLDER` before `--scan` for an origin build on disk.

## Check a first visit

The interactive homepage advertises its plain-text entry point with both an HTML link and a visible link. A visitor can hand an agent `llms.txt` directly. Patch briefs and the separate `scans/` briefs work without client-side rendering. Agents with shell access may check an archive locally. The directory uses `base_url` so clients can resolve assets below a project subdirectory.

Run `python3 -B checks/check_onboarding.py` on the default local build. To check a site served under a prefix, supply its actual project root, including the trailing slash. For example, from the repository root after preparing a local HTTP preview, run

~~~sh
python3 -B checks/check_onboarding.py --url http://127.0.0.1:8168/projects/speed-trials/
~~~

The checker follows the homepage links without executing JavaScript. It checks every patch brief, project page, package identity, license, scan brief and toolkit digest. It stays under the project URL. Optional `--save PATH` saves the ZIP files to a new folder without extracting or executing their contents. Use `--preview` for absolute links on disk and `--url` only for a site served at its matching address.

After generating an archive preview or a local contribution review, test the export in a disposable browser. From the Speed Trials checkout, substitute the paths to one or more trusted output folders. This check opens local report HTML and verifies the Markdown, SVG, PNG download and clipboard fallback. Use `take.py check` in the original kit to check code and evidence identities separately.

~~~sh
node checks/review_browser.ts /path/to/history /path/to/work/review
node checks/review_browser.ts --webkit /path/to/work/review
~~~

Give a new reader the project URL and ask them to find the Go puzzle, reveal its answer and return to the lessons. For a separate patch review, have them scroll to hiredis. Try **Explain only → Copy agent prompt** in a fresh chat with no project or network access. Check the answer before giving any hints.

- The example SET used 11 allocator calls before the change and one after it. The compiler reported a formatter frame of 160 and 288 bytes respectively. Neither observation establishes service latency or energy use.
- A useful follow-up probes a limit such as a ninth argument, a mixed format, or a different compiler and calling convention. The answer should distinguish reading the archive from personally running a test.
- The copied explanation should work from text alone. A reader who only has the URL and no network needs the Markdown brief.
- Try **Work locally** in a fresh coding workspace. Confirm the prompt identifies the right project, digest and scope. If the kit is unreachable, expect an explanation and a request for the matching ZIP. A missing or mismatched kit cannot support a claim of fresh checks.

For a hands-on check, follow the [contributor workflow](CONTRIBUTING.md#continue-an-investigation). Verify the ZIP and reproduce its archive first. Use `start` to stage the change, `check` to inspect the comparison and `finish` only with your own evidence. Inspect the labeled chart, raw observations, complete patch and draft. A separate exercise is to open a lesson, vary its inputs and copy a read-only investigation prompt. Keep text comprehension, script execution and a full upstream test run separate. Repeat on the published address in a signed-out session. Check redirects and permissions if a crawler sees a block page.

## GitHub Pages

For the standard project URL, substitute the real account and repository for `OWNER/REPO`. Run from the project root. The first command prepares the site locally with canonical links, JSON Feed URLs and project references. An optional `--origin https://your-domain.example/` overrides the public site base, including any path prefix.

~~~sh
python3 -B build.py --pages OWNER/REPO
python3 -B -m unittest discover -s checks
go test scanner/scan.go scanner/scan_test.go
go test examples/array-copy/copy.go examples/array-copy/copy_test.go
~~~

Run the [browser checks](README.md#rebuild-and-check) when changing navigation or layouts. Check the canonical address in `docs/copy.html`, the URLs in `docs/feed.json`, the repository links, the project license in each ZIP, and the generated file list. A later plain `build.py` returns the local edition to offline mode. Reapply `--pages` to each release build.

If you choose to publish, include `docs/` and its empty `.nojekyll` in the reviewed repository. In **Settings → Pages**, set the source to **Deploy from a branch** and select the publishing branch and **/docs**. See [publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and [serving generated files](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site). This layout needs no custom workflow or backend.

After deployment, check the root, `copy.html`, `feed.json`, a study link, a download and the Issues link in a signed-out browser. Confirm the preview in the intended social client before sharing. Share the direct `copy.html` address so a client can read its page metadata without executing the interactive app.
