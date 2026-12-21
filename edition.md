# Building a static edition

`python3 -B build.py` reads local files and writes an offline site in `docs/`. It never pushes, publishes, schedules work or runs benchmarks. The home page has a local copy of the toolkit. The example and static articles use files alongside it, so keep the folder intact. To inspect changes separately use `--out` with a new folder outside the repository. The build checks its output file list.

## Before a release

- Review the intended files and all derivative data. The [source inventory](SOURCES.md) describes inputs and other authors’ materials. Choose terms you have authority to grant for your own work and add the approved text in `LICENSE`. A Pages build looks for this file. Its presence cannot establish permission. [GitHub explains how licensing works](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository).
- Use a clean source directory. Keep working notes, profiler dumps, compiler objects, raw third-party exports and personal run files outside it. Review the entire repository in addition to `docs/`. A file left out of a site build can still appear in public Git history.
- For the included version, `source/selection.json` names the full study. `visibility: preview` is the local study selection marker. An unselected note stays out of the site only. The six archive notes, C sample records, library index, array example and GPU experiment have their own inputs. Inspect all archive contents before sharing.
- Set up a corrections channel. The generated GitHub links assume this repository has Issues enabled.
- Review the patch selection and the [reproduction procedure](procedure.md#6-make-a-finding-reusable). Inspect `patches/*.html`, `llms.txt` and `downloads/pickups.json`. Confirm that the ZIP digests, agent briefs, project guidance and patch series match. Do not include working checkouts, personal reports or forks.

## Any static host

Keep the complete `docs/` tree together. The default build uses relative paths. To prepare a hosting preview under a path, use `python3 -B build.py --origin https://example.org/performance/ --out ../site-preview` with a fresh folder. This writes site URLs into the feed, canonical tags, agent directory and individual patch pages. The interactive application remains usable without a backend. Use `patches/hiredis.html` or another project page for an address that previews without JavaScript. The GitHub project links appear only when configured. Review source terms for any public release.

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
