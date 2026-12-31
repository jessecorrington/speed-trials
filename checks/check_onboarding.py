#!/usr/bin/env python3
"""Exercise discovery as a new client. Read only this edition. Never run downloaded code."""
import argparse
from hashlib import sha256
from html.parser import HTMLParser
import io
import json
from pathlib import Path
import re
from urllib.parse import unquote, urljoin, urlsplit
from urllib.request import build_opener, HTTPRedirectHandler
from zipfile import ZipFile


def check(ok, message):
    if not ok:
        raise ValueError(message)


class Links(HTMLParser):
    def __init__(self, data):
        super().__init__()
        self.links = []
        self.feed(data.decode("utf-8"))

    def handle_starttag(self, tag, attrs):
        if tag in ("a", "link"):
            self.links.append(dict(attrs))


class TechniqueRows(HTMLParser):
    """Follow the two visible links in each static lesson row, with scripts off."""

    def __init__(self, data, base):
        super().__init__()
        self.base = base
        self.rows = {}
        self.active = None
        self.feed(data.decode("utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        if tag == "article" and "data-lead" in fields:
            name = fields["data-lead"]
            check(name not in self.rows and self.active is None, "duplicate or nested technique row")
            self.active = name
            self.rows[name] = []
        if tag == "a" and self.active is not None:
            self.rows[self.active].append(urljoin(self.base, fields["href"]))

    def handle_endtag(self, tag):
        if tag == "article":
            self.active = None


def markdown_links(text, base):
    return [(label, urljoin(base, path)) for label, path in re.findall(r"\[([^\]]+)\]\(([^)\s]+)\)", text)]


def check_site(start, save=None, preview=None):
    """Use real relative links and redirects, including deployments below a path prefix."""
    root = urlsplit(start)
    local = root.scheme == "file" and not root.netloc
    check(local or (root.scheme in ("https","http") and root.hostname and not root.username and not root.password),
          "expected a local directory or a public site URL")
    check(root.path.endswith("/") and not root.query and not root.fragment, "start with the project directory ending in /")

    def allowed(url):
        u = urlsplit(url)
        path = unquote(u.path)
        check((u.scheme, u.netloc) == (root.scheme, root.netloc) and path.startswith(unquote(root.path))
              and ".." not in path.split("/") and "\\" not in path and not u.query and not u.fragment,
              "link escaped the project directory")
        if local:
            check(Path(unquote(root.path)).resolve() in Path(path).resolve().parents, "external file link")

    class SameSite(HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            allowed(newurl)
            return super().redirect_request(req, fp, code, msg, headers, newurl)

    http = None if preview else build_opener(SameSite())
    if http is not None and not local:
        # Identify this checker on the wire. Some hosts reject urllib's generic user agent.
        http.addheaders = [("User-Agent", "Speed-Trials/1.0 (+https://github.com/jessecorrington/speed-trials)")]

    def get(url):
        allowed(url)
        limit = 8*1024*1024
        if preview:
            # Resolve the published URLs from disk even when this machine has network access.
            name = unquote(urlsplit(url).path).removeprefix(unquote(root.path)) or "index.html"
            file = (preview/name).resolve()
            check(preview.resolve() in file.parents, "external preview link")
            with file.open("rb") as src:
                data = src.read(limit+1)
        else:
            with http.open(url, timeout=12) as res:
                data, final = res.read(limit+1), res.url
            allowed(final)
            if url.endswith(".html"):
                # Keep the advertised link for directory comparisons. These
                # aliases all resolve relative links from the same folder.
                aliases = {url, url.removesuffix(".html")}
                if url.endswith("/index.html"):
                    aliases.add(url.removesuffix("index.html"))
                check(final in aliases, "unexpected HTML destination for " + url)
            else:
                url = final
        check(0 < len(data) <= limit, "unexpected asset size")
        return data, url

    def fetch_archive(url, digest, filename):
        blob, _ = get(url)
        check(sha256(blob).hexdigest() == digest, "download checksum mismatch for " + filename)
        if save:
            with (save/filename).open("xb") as out:
                out.write(blob)
        return ZipFile(io.BytesIO(blob))

    def check_brief(url, body, package_url, digest):
        raw, address = get(url)
        text = raw.decode("utf-8")
        links = [link for name, link in markdown_links(text, address) if name.startswith("Download ")]
        check(links == [package_url] and digest in text and body in text, "brief cannot stand alone at " + url)

    home, address = get(urljoin(start, "index.html") if local else start)
    links = Links(home).links
    guide = next((l["href"] for l in links if l.get("type") == "text/plain" and l.get("rel") == "alternate"), None)
    check(guide and any(l.get("href")==guide and "rel" not in l for l in links),
          "homepage needs a visible guide link and a machine-readable alternate")
    raw, guide_url = get(urljoin(address, guide))
    steps = markdown_links(raw.decode("utf-8"), guide_url)
    path = dict(steps)
    owner_guide,guide_at=get(path["My project"])
    owner_page,page_at=get(path["build a private plan"])
    check(guide_at==urljoin(start,"project.md") and page_at==urljoin(start,"project.html"),"unexpected owner guide or worksheet")
    check(any(urljoin(address,l.get("href",""))==page_at for l in links) and
          any(urljoin(page_at,l.get("href",""))==guide_at for l in Links(owner_page).links),
          "missing owner workflow from the homepage")
    tour, tour_url = get(path["Walkthrough"])
    destinations = {urljoin(tour_url,l["href"]) for l in Links(tour).links if "href" in l}
    check({path["Try hiredis"],path["Scan your own checkout"],guide_url} <= destinations,
          "walkthrough must link to both briefs and the agent guide")
    terms, _ = get(path["MIT License"])
    sources, _ = get(path["Source inventory"])
    check(any(urljoin(address, l.get("href","")) == path["MIT License"] and l.get("rel") == "license"
              for l in links), "the site and guide disagree about the license")

    def check_terms(z):
        for name, expected in [("LICENSE", terms), ("SOURCES.md", sources)]:
            check(z.getinfo(name).file_size == len(expected) and z.read(name) == expected,
                  "site and package disagree about " + name)

    raw, json_url = get(path["Directory for agents"])
    index = json.loads(raw)
    base = urljoin(json_url, index["base_url"])
    check(base == start and index["schema"] == "speed-trials/directory-1", "unexpected directory root or schema")
    check(urljoin(base,index["project"]["guide"])==guide_at and urljoin(base,index["project"]["page"])==page_at,
          "missing owner workflow for speed")
    if save:
        save.mkdir(exist_ok=False)
    scan, scan_url = get(path["Scan code"])
    instructions, scan_guide = get(path["Scan guide"])
    sample, _ = get(path["Sample report"])
    schema, _ = get(path["Scan schema"])
    check(any(urljoin(address,l.get("href",""))==scan_url for l in links), "no scan link on home")
    scan_destinations = {urljoin(scan_url,l["href"]) for l in Links(scan).links if "href" in l}
    check({scan_guide,path["Scan schema"],path["Sample report"],path["Local Go scan kit"]} <= scan_destinations,
          "scan workspace handoff is incomplete")
    fingerprint = re.search(rb'<code id="kit-hash">([a-f0-9]{64})</code>', scan)
    check(fingerprint, "missing scan kit digest")
    with fetch_archive(path["Local Go scan kit"],fingerprint[1].decode(),"scan.zip") as kit:
        check_terms(kit)
        check({"scan.cjs","speed/scan.go","memory/scan.go"} <= set(kit.namelist()), "scan commands missing")
        check((kit.read("README.md"),kit.read("example.json"),kit.read("scan.schema.json"))==
              (instructions,sample,schema), "scan example, schema or instructions differ from kit")
    all_steps = {url for _,url in steps}
    check(path["Try hiredis"] == next(urljoin(base, p["brief"]) for p in index["pickups"] if p["id"]=="hiredis"),
          "starter brief missing")
    collection = index["collection"]
    combined = urljoin(base, collection["url"])
    check(combined in all_steps and collection["count"] == len(index["pickups"]), "incorrect collection listing")
    menu, menu_url = get(urljoin(base, "patches/index.html"))
    choices = {urljoin(menu_url,l["href"]) for l in Links(menu).links if "href" in l}
    check(combined in choices and collection["sha256"].encode() in menu, "missing bundle or digest")
    reference = urljoin(menu_url, "techniques.html")
    check(reference in choices, "static patch menu doesn't link to the technique index")
    reference_page, reference_url = get(reference)
    pairs = TechniqueRows(reference_page, reference_url).rows
    check(set(pairs) == set(index["lesson_kits"]), "incomplete technique index")
    with fetch_archive(combined, collection["sha256"], "patch_kits.zip") as full:
        check_terms(full)
        members = full.namelist()
        check(len(members)==len(set(members)) and all(not n.startswith("/") and ".." not in n for n in members),
              "unexpected collection path")
        manifests = {k["id"]:full.read(k["id"]+"/kit/pickup.json") for k in index["pickups"]}
    for k in index["pickups"]:
        key = k["id"]
        check(re.fullmatch(r"[a-z][a-z0-9-]*", key), "unsafe project id")
        brief, contribution, page, url = (urljoin(base, k[field]) for field in ("brief","contribution","page","url"))
        check(page in choices, "missing no-script listing for "+key)
        check({brief,contribution,page,url} <= all_steps, "missing entry for " + key)
        check_brief(brief, k["agent"], url, k["sha256"])
        page_bytes, final_url = get(page)
        destinations = {urljoin(final_url,l["href"]) for l in Links(page_bytes).links if "download" in l}
        check({brief,url} <= destinations and k["sha256"].encode() in page_bytes, "invalid static review " + key)
        with fetch_archive(url,k["sha256"],"pickup_"+key+".zip") as z:
            check_terms(z)
            check(z.getinfo("CONTRIBUTE.md").file_size < 100_000, "unexpected contribution guide size")
            check_brief(contribution,z.read("CONTRIBUTE.md").decode(),url,k["sha256"])
            check(any(urljoin(final_url,l["href"])==contribution for l in Links(page_bytes).links),
                  "no local contribution guide on "+key)
            check(z.getinfo("pickup.json").file_size < 1_000_000, "unexpected manifest size")
            check(manifests[key] == z.read("pickup.json"), "collection differs from standalone ZIP for "+key)
            spec = json.loads(z.read("pickup.json"))
            check(all(k[field] == spec[field] for field in ("id","repo","base","tip","checked_date","summary","timings","language","disclosure","upstream","lessons","primary_lesson","path")),
                  "package differs from the catalog for " + key)
            check(set(spec["files"]) | {"pickup.json"} == set(z.namelist()), "unexpected package contents")
            check(any(name.startswith("upstream/") for name in spec["files"]), "missing upstream notices")
    toolkit = index["toolkit"]
    url = urljoin(base, toolkit["url"])
    check(url == path["Local toolkit"], "toolkit path mismatch")
    with fetch_archive(url, toolkit["sha256"], "toolkit.zip") as z:
        check_terms(z)
        check(z.read("PROJECT.md")==owner_guide,"Speed owner guide differs from site")
        check(z.read("SCAN.md")==instructions,"Speed scan guide differs from site")
        check({"AGENTS.md","scanner/scan.go","catalog.json","measurement_policy.md"} <= set(z.namelist()), "incomplete toolkit")
        catalog=json.loads(z.read("catalog.json"))
    book, book_url=get(path["Optimization handbook"])
    chapters={urljoin(book_url,l["href"]) for l in Links(book).links if "data-lesson" in l}
    expected={t[0] for t in catalog}
    check(expected==set(index["lesson_urls"]),"incomplete handbook directory")
    check(chapters=={urljoin(base,v) for v in index["lesson_urls"].values()},"handbook and agent directory disagree")
    kits={p["id"]:p for p in index["pickups"]}
    seen={}
    def check_lesson(name, article, address, lesson_url):
        key=index["lesson_kits"].get(name)
        check(key in kits and key not in seen.values(), "missing or duplicate lead kit for "+name)
        check(name==kits[key]["primary_lesson"] and name in kits[key]["lessons"], "incorrect lead kit for "+name)
        links=[(l["data-kit"],urljoin(address,l["href"])) for l in Links(article).links if "data-kit" in l]
        check(links==[(key,urljoin(base,kits[key]["page"]))],"lesson links to the wrong patch for "+name)
        check(pairs[name] == [lesson_url, links[0][1]], "wrong lesson or kit link in the technique index for "+name)
        seen[name]=key

    for topic in sorted(expected):
        article,article_url=get(urljoin(base,index["lesson_urls"][topic]))
        check_lesson("speed/"+topic,article,article_url,urljoin(base,index["lesson_urls"][topic]))
        check(all(mark in article for mark in (f'data-model="{topic}"'.encode(),b"<svg ",b'Illustrative model',
                   b'What the model leaves out',b'Further reading',b'Check your understanding')),
              "incomplete static lesson "+topic)
    own = path["Scan your own checkout"]
    check(own == urljoin(base, index["own_scan_url"]), "missing local scan brief")
    check_brief(own, index["own_scan"], url, toolkit["sha256"])
    scan_menu, scan_url = get(path["Choose a library"])
    scan_links = {u for _,u in markdown_links(scan_menu.decode(), scan_url)}
    library_data, _ = get(path["Library index"])
    ids = {lib["id"] for lib in json.loads(library_data)["libraries"]}
    check(ids == set(index["scan_briefs"]) == set(index["scan_urls"]), "incomplete scan directory")
    for key in sorted(ids):
        brief = urljoin(base, index["scan_urls"][key])
        check(brief in scan_links, "no link to " + key)
        check_brief(brief, index["scan_briefs"][key], url, toolkit["sha256"])

    # Start from the human guide, then prove the JSON route and every standalone brief agree.
    raw, memory_guide = get(path["Memory footprint"])
    memory_links = dict(markdown_links(raw.decode(),memory_guide))
    directory = urljoin(base,index["memory"])
    check(memory_links["Directory and checksums"]==directory, "memory directory not discoverable")
    payload, address = get(directory)
    memory = json.loads(payload)
    mbase = urljoin(address,memory["base_url"])
    check(memory["schema"]=="speed-trials/memory-1" and mbase==base and
          urljoin(mbase,memory["guide"])==path["Memory footprint"], "unexpected memory directory")
    check(memory_links["My project"]==urljoin(mbase,memory["project"]["guide"])==guide_at and
          memory_links["build a private plan"]==urljoin(mbase,memory["project"]["page"])==page_at+"?goal=memory",
          "missing owner workflow for memory")
    feed_url=urljoin(mbase,memory["feed"])
    check(memory_links["Memory feed"]==feed_url,"missing memory feed")
    feed=json.loads(get(feed_url)[0])
    # An offline edition can be served by a local HTTP preview. Whether it
    # advertises permanent links depends on its build, not its transport.
    has_origin=memory["base_url"]!="../"
    check(memory["base_url"]==index["base_url"] and
          feed.get("feed_url")== (feed_url if has_origin else None), "memory feed origin mismatch")
    published={item["id"]:item for item in feed["items"]}
    check(len(published)==len(feed["items"])==len(memory["studies"]),"memory feed must match the archived studies")
    for study in memory["studies"]:
        item=published.get("speed-trials/memory/"+study["id"],{})
        dest=urljoin(mbase,"memory/patches.html#"+study["id"]) if has_origin else None
        check(item.get("_observation_status")=="archived_unverified_host" and
              "host load unverified" in item.get("summary","") and item.get("url")==dest,"unscoped memory feed entry")
    book, book_url = get(memory_links["Handbook"])
    contents = {urljoin(book_url,l["href"]) for l in Links(book).links if "data-lesson" in l}
    lookup = {t["id"]:urljoin(mbase,t["url"]) for t in memory["lessons"]}
    check(contents==set(lookup.values()) and len(lookup)==len(memory["lessons"]), "memory lesson links disagree")
    for lesson in memory["lessons"]:
        key=lesson["id"]
        page,page_url = get(lookup[key])
        check_lesson("memory/"+key,page,page_url,lookup[key])
        target=kits[seen["memory/"+key]]
        check(lesson["kit"]==target["id"] and urljoin(mbase,lesson["patch"])==urljoin(base,target["page"]),
              "memory lesson handoff differs from patch directory for "+key)
        check(f'data-model="{key}"'.encode() in page and b"Illustrative model" in page and b"data-metric=" in page,
              "missing static memory lesson "+key)
    check(seen==index["lesson_kits"] and set(seen)==set(index["lesson_titles"]), "lesson coverage mismatch")
    mkit = memory["toolkit"]
    archive = urljoin(mbase,mkit["url"])
    check(memory_links["Reporting and scanner toolkit"]==archive and mkit["sha256"].encode() in raw,
          "memory archive checksum missing from the guide")
    with fetch_archive(archive,mkit["sha256"],"memory.zip") as z:
        check_terms(z)
        check(z.read("PROJECT.md")==owner_guide,"Memory owner guide differs from site")
        check(z.read("SCAN.md")==instructions,"Memory scan guide differs from site")
        check({"scan.go","ownership.py","report.cjs","study.json","README.md","measurement_policy.md"}<=set(z.namelist()),
              "incomplete memory toolkit")
        check({r[0] for c in json.loads(z.read("catalog.json")) for r in c[2]}==set(lookup), "memory kit catalog disagrees")
        check({r[0] for r in json.loads(z.read("projects.json"))}==ids, "memory kit library coverage disagrees")
        for study in memory["studies"]:
            k = next(v for v in index["pickups"] if v["id"]==study["id"])
            check(all(k[a]==study[a] for a in ("base","sha256")) and urljoin(base,k["url"])==urljoin(mbase,study["url"]),
                  "memory patch differs from speed kit")
            brief = urljoin(mbase,study["brief"])
            check(brief==memory_links[study["id"]], "memory review brief is missing")
            check_brief(brief,"take.py finish",urljoin(mbase,k["url"]),k["sha256"])
            record,_ = get(urljoin(mbase,study["record"]))
            check(record==z.read("archives/"+study["id"]+".json") and json.loads(record)["kind"]=="archived",
                  "memory evidence diverged from archive")
    menu, url = get(memory_links["Choose a library"])
    paths = {v for _,v in markdown_links(menu.decode(),url)}
    check({p["id"] for p in memory["proposals"]}==ids, "incomplete memory library index")
    for row in [*memory["proposals"],dict(brief=memory["own"],test="read-only",guard="counterexample")]:
        brief = urljoin(mbase,row["brief"])
        raw,address = get(brief)
        text = raw.decode()
        refs = dict(markdown_links(text,address))
        check(brief in paths and row["test"] in text and row["guard"] in text and mkit["sha256"] in text and
              refs.get("Memory toolkit")==archive, "memory brief cannot stand alone at "+brief)
        if "lesson" in row:
            check(refs.get("Teaching model")==lookup[row["lesson"]], "memory brief targets another lesson")
    return len(index["pickups"]),len(ids)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--url",help="full project root ending in / (defaults to the local docs folder)")
    mode.add_argument("--preview",type=Path,help="read a build with --origin entirely from disk without using the network")
    parser.add_argument("--save",type=Path,help="save checksum-checked ZIPs to a new directory without extracting them")
    args = parser.parse_args()
    url = args.url or (Path(__file__).resolve().parents[1]/"docs").as_uri()+"/"
    if args.preview:
        url = json.loads((args.preview/"feed.json").read_text(encoding="utf-8")).get("home_page_url")
        if not url:
            parser.error("--preview requires a build made with --origin or --pages")
    kits,scans = check_site(url,args.save,args.preview)
    print(f"Discovered from the homepage · {kits} patches · {scans} briefs per track · both handbooks, toolkits and archive checksums OK")
