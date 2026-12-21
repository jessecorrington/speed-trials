#!/usr/bin/env python3
"""Build, inspect and refresh the Speed Trials library index. Only 'fetch' uses the network."""
import argparse
from collections import defaultdict
import csv
from datetime import date, timezone
from email.utils import parsedate_to_datetime
import gzip
from hashlib import sha256
import io
import json
import lzma
import math
from pathlib import Path
import re
from urllib.parse import urlsplit
import go_imports

ROOT = Path(__file__).resolve().parent
SNAP = ROOT / "snapshot"
CATALOG = ROOT.parent / "catalog.json"
if not CATALOG.is_file():
    CATALOG = ROOT.parent / "source" / "catalog.json"

BASE = "https://deb.debian.org/debian/dists/trixie/"
SURVEY = "https://popcon.debian.org/stable/"
PACKAGE_PATH = "main/binary-amd64/Packages.xz"
URLS = {
    "Release": BASE + "Release", "Packages.xz": BASE + PACKAGE_PATH,
    "stable.html": SURVEY + "index.html", "stable.gz": SURVEY + "by_inst.gz",
}
LINKS = {
    "survey": URLS["stable.html"], "installs": URLS["stable.gz"],
    "release": URLS["Release"], "packages": URLS["Packages.xz"],
    "limitations": "https://popcon.debian.org/FAQ",
    "dependencies": "https://www.debian.org/doc/debian-policy/ch-relationships.html",
    "fields": "https://manpages.debian.org/trixie/dpkg-dev/deb-control.5.en.html"
}
MODEL = {
    "version": "debian-trixie-v1",
    "reach": 50, "breadth": 30, "cap": 10000, "step": 5,
    "units": ["Startup or setup", "Job or connection", "Request or operation",
              "Field, row or block", "Byte, pixel or scalar element"],
    "formula": "round_half_up(50 * reports / submissions + 30 * min(1, ln(1 + direct) / ln(10001)) + 5 * tier)",
    "meaning": "Editorial priority for a source inspection in this Debian sample. Points do not estimate a percentage saved, worldwide installs, execution frequency, adoption, cost or energy.",
    "coverage": "One explicit binary per rated library. Direct counts distinct other Debian source packages with a Depends or Pre-Depends naming that binary or its unique virtual alias in trixie main amd64. Drop alternatives. Build references are separate and unrated.",
    "weights": "Half for observed presence, 30 for breadth with diminishing returns, up to 20 for an editor's judgement about repetition in a specified workload. Anchors and weights are choices. No measured performance enters the formula."
}
PKG = re.compile(r"[a-z0-9][a-z0-9+.-]+")
HASH = re.compile(r"[a-f0-9]{64}")
FIELDS = {"Depends", "Pre-Depends", "Built-Using", "Static-Built-Using", "Package", "Source", "Version", "Provides"}


def need(test, why):
    if not test:
        raise ValueError(why)


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False) + "\n", encoding="utf-8")


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def string(value, maximum=500):
    return isinstance(value, str) and 0 < len(value.strip()) <= maximum and value.isprintable()


def validate_registry(rows, catalog, note_ids=None):
    tags = {r[0] for r in catalog}
    need(len(tags) == len(catalog) and all(len(t) == 5 and all(map(string, t))
         and re.fullmatch("[a-z][a-z0-9_]*", t[0]) for t in catalog), "bad technique catalog")
    seen, mappings = set(), set()
    need(isinstance(rows, list) and rows, "empty registry")
    for row in rows:
        need(set(row) == {"id", "name", "area", "languages", "platforms", "upstream",
                          "checked", "evidence", "test", "proxy", "notes"}, "registry fields")
        key = row["id"]
        need(isinstance(key, str) and re.fullmatch("[a-z][a-z0-9-]{0,48}", key) and key not in seen, "duplicate or invalid ID")
        seen.add(key)
        date.fromisoformat(row["checked"])
        need(string(row["name"], 92) and string(row["area"], 60), key + " name or area")
        for k in ("languages", "platforms", "notes"):
            items = row[k]
            need(isinstance(items, list) and (items or k == "notes") and all(string(x, 56) for x in items)
                 and len(items) == len(set(items)), key + " " + k)
        if note_ids is not None:
            need(set(row["notes"]) <= note_ids, key + " unknown study")
        prior, test, proxy = row["evidence"], row["test"], row["proxy"]
        need(set(prior) == {"technique", "detail", "url"} and prior["technique"] in tags
             and string(prior["detail"]), key + " implementation evidence")
        for url in [row["upstream"], prior["url"]]:
            u = urlsplit(url)
            need(string(url) and u.scheme == "https" and u.hostname and not u.username
                 and not u.password and not re.search(r'[\\\s<>"`]', url), key + " invalid upstream URL")
        need(set(test) == {"technique", "goal", "contract", "primary", "guard", "tier", "why"}
             and test["technique"] in tags, key + " missing test")
        need(all(string(test[k], n) for k, n in (("goal", 420), ("contract", 450),
             ("primary", 160), ("guard", 160), ("why", 240))), key + " workload")
        need(type(test["tier"]) is int and 0 <= test["tier"] < len(MODEL["units"]), key + " invalid tier")
        need(set(proxy) == {"kind", "name", "limit"} and string(proxy["limit"]), key + " proxy")
        if proxy["kind"] == "unmapped":
            need(proxy["name"] is None, key + " no mapping expected")
        else:
            pair = (proxy["kind"], proxy["name"])
            need(proxy["kind"] in ("runtime", "build") and PKG.fullmatch(proxy["name"])
                 and pair not in mappings, key + " duplicate or invalid package")
            mappings.add(pair)
    return rows


def score(installs, total, dependents, tier):
    need(type(total) is int and total > 0 and type(installs) is int and 0 <= installs <= total
         and type(dependents) is int and dependents >= 0 and type(tier) is int and 0 <= tier <= 4,
         "score inputs out of range")
    reach = MODEL["reach"] * installs / total
    breadth = MODEL["breadth"] * min(1.0, math.log1p(dependents) / math.log1p(MODEL["cap"]))
    repetition = MODEL["step"] * tier
    return {"total": math.floor(reach + breadth + repetition + .5),
            "reach": round(reach, 4), "breadth": round(breadth, 4),
            "repetition": repetition, "data_only": round(reach + breadth, 4)}


def paragraphs(lines):
    """Parse selected unambiguous Debian binary control fields and continuations."""
    row, current = {}, None
    for line in lines:
        if line.startswith((" ", "\t")):
            if current in FIELDS:
                row[current] += " " + line.strip()
        elif not line.strip():
            if row:
                yield row
            row, current = {}, None
        else:
            current, sep, value = line.partition(":")
            need(bool(sep), "invalid stanza")
            if current in FIELDS:
                need(current not in row, "duplicate field")
                row[current] = value.strip()
    if row:
        yield row


def unconditional(names):
    for group in names.split(","):
        if "|" in group or not group.strip():
            continue
        # Architecture qualifiers and version constraints do not change the named package.
        name = re.split(r"[\s:(]", group.strip(), maxsplit=1)[0]
        if PKG.fullmatch(name):
            yield name


def extract(graph, wanted):
    """Keep one reproducible witness per target and distinct external source package."""
    refs, binaries = defaultdict(dict), {}
    providers, aliases = defaultdict(set), {}
    graph = list(graph)
    for p in graph:
        providers[p["Package"]].add(p["Package"])
        for alias in unconditional(p.get("Provides", "")):
            providers[alias].add(p["Package"])
    for alias, choices in providers.items():
        if len(choices) == 1:
            only = next(iter(choices))
            if alias != only and ("runtime", only) in wanted:
                aliases[alias] = only
    n = 0
    for p in graph:
        binary, version = p["Package"], p["Version"]
        source = p.get("Source", binary).split()[0]
        n += 1
        if ("runtime", binary) in wanted:
            need(binary not in binaries, "ambiguous binary package " + binary)
            binaries[binary] = (source, version)
        for field in ("Depends", "Pre-Depends", "Built-Using", "Static-Built-Using"):
            kind = "runtime" if field.endswith("Depends") else "build"
            if field not in p:
                continue
            for dep in unconditional(p[field]):
                pair = kind, aliases.get(dep, dep) if kind == "runtime" else dep
                if pair not in wanted:
                    continue
                witness = (binary, field, dep)
                old = refs[pair].get(source)
                if old is None or old > witness:
                    refs[pair][source] = witness
    for kind, name in wanted:
        own = binaries[name][0] if kind == "runtime" and name in binaries else name
        refs[kind, name].pop(own, None)
    return n, binaries, refs, aliases


def fetch(dest):
    from urllib.request import urlopen
    dest.mkdir(parents=True, exist_ok=False)
    for name, url in URLS.items():
        with urlopen(url, timeout=90) as response:
            need(response.url.startswith("https://"), "unexpected redirect")
            data = response.read(64 * 1024 * 1024)
            need(len(data) < 64 * 1024 * 1024, "source larger than expected")
            (dest / name).write_bytes(data)
            if name == "stable.gz":
                (dest / "stable.headers").write_text("Last-Modified: " + response.headers["Last-Modified"] + "\n")
    print("Downloaded aggregate inputs to", dest)


def create_snapshot(rows, raw, out, retrieved):
    need(not out.exists(), "choose a new snapshot folder")
    release = (raw / "Release").read_text()
    version = re.search(r"^Version: (13\.\d+)\s*$", release, re.M)
    need(version and "\nCodename: trixie\n" in release, "review the Debian release before changing cohorts")
    match = re.search(r"^ +([a-f0-9]{64}) +(\d+) +main/binary-amd64/Packages\.xz$", release, re.M)
    need(match and int(match[2]) == (raw / "Packages.xz").stat().st_size and
         match[1] == digest(raw / "Packages.xz"), "Packages.xz differs from the Release digest")
    html = (raw / "stable.html").read_text()
    count = int(re.search(r"Number of submissions considered:\s*(\d+)", html)[1])
    cohort = re.search(r"([\d.]+) \(trixie/stable\)\s*:\s*(\d+)", html)
    need(count > 0 and cohort and int(cohort[2]) == count, "survey cohort differs from trixie")
    stamp = re.search(r"(?im)^last-modified:\s*(.+)$", (raw / "stable.headers").read_text())[1]
    day = parsedate_to_datetime(stamp).astimezone(timezone.utc).date()
    need(date.fromisoformat(retrieved) >= day, "retrieval precedes survey")
    wants = {(r["proxy"]["kind"], r["proxy"]["name"]) for r in rows if r["proxy"]["name"]}
    reports = {}
    with gzip.open(raw / "stable.gz", "rt", encoding="utf-8", errors="replace") as f:
        for line in f:
            cols = line.split(maxsplit=7)
            if len(cols) >= 7 and cols[0].isdigit() and ("runtime", cols[1]) in wants:
                need(cols[1] not in reports, "duplicate survey package")
                inst, vote, old, recent, missing = map(int, cols[2:7])
                need(0 <= inst <= count and inst == vote + old + recent + missing, "bad survey counts")
                reports[cols[1]] = inst
    with lzma.open(raw / "Packages.xz", "rt", encoding="utf-8") as f:
        n, binaries, refs, aliases = extract(paragraphs(f), wants)
    need(n > 0 and reports, "incomplete input")
    index = {}
    data = io.StringIO()
    writer = csv.writer(data, lineterminator="\n")
    writer.writerow(["id", "consumer_source", "consumer_binary", "field", "named_dependency"])
    for r in sorted(rows, key=lambda item: item["id"]):
        key, proxy = r["id"], r["proxy"]
        kind, name = proxy["kind"], proxy["name"]
        if kind == "unmapped":
            continue
        source, version_id = binaries.get(name, (name if kind == "build" else None, None))
        witnesses = refs[kind, name]
        index[key] = {"kind": kind, "package": name, "source": source, "version": version_id,
                      "aliases": sorted(a for a, owner in aliases.items() if owner == name and kind == "runtime"),
                      "reports": reports.get(name) if kind == "runtime" else None,
                      "consumers": len(witnesses) if source else None}
        for src, (bin_name, field, dependency) in sorted(witnesses.items()):
            writer.writerow([key, src, bin_name, field, dependency])
    out.mkdir(parents=True)
    witnesses = out / "dependencies.csv.gz"
    with witnesses.open("wb") as f, gzip.GzipFile(fileobj=f, filename="", mode="wb", mtime=0) as z:
        z.write(data.getvalue().encode("utf-8"))
    write(out / "observations.json", {
        "format": "speed-trials/debian-observations-1", "date": day.isoformat(),
        "retrieved": retrieved, "submissions": count, "survey_version": cohort[1],
        "debian": version[1], "scope": "trixie main amd64", "binary_records": n,
        "release_date": parsedate_to_datetime(re.search(r"^Date: (.*)$", release, re.M)[1]).date().isoformat(),
        "sha256": {k: digest(raw / k) for k in URLS}, "witness_sha256": digest(witnesses),
        "observations": index})
def assemble(rows, folder=SNAP):
    go = go_imports.read_counts(ROOT / "go_counts.json")
    need(go.keys() <= {r["id"] for r in rows if "Go" in r["languages"]}, "Go counts need matching records")
    s = read(folder / "observations.json")
    observations = s.pop("observations")
    need(s["format"] == "speed-trials/debian-observations-1" and s["scope"] == "trixie main amd64"
         and s["debian"].startswith("13.") and type(s["submissions"]) is int and s["submissions"] > 0
         and type(s["binary_records"]) is int and s["binary_records"] > 0, "wrong cohort")
    need(set(s["sha256"]) == set(URLS) and all(HASH.fullmatch(h) for h in s["sha256"].values()), "source fingerprints")
    need(date.fromisoformat(s["retrieved"]) >= max(date.fromisoformat(s[k]) for k in ("date", "release_date")),
         "observation dates")
    trace = folder / "dependencies.csv.gz"
    need(digest(trace) == s["witness_sha256"], "changed dependency records")
    witnesses = defaultdict(dict)
    need(set(observations) == {r["id"] for r in rows if r["proxy"]["name"]}, "mappings changed, regenerate snapshot")
    with gzip.open(trace, "rt", encoding="utf-8", newline="") as f:
        reader = csv.reader(f)
        need(next(reader) == ["id", "consumer_source", "consumer_binary", "field", "named_dependency"],
             "wrong dependency fields")
        for key, source, binary, field, dep in reader:
            need(key in observations and PKG.fullmatch(source) and PKG.fullmatch(binary), "invalid consumer name")
            obs = observations[key]
            valid = {"Depends", "Pre-Depends"} if obs["kind"] == "runtime" else {"Static-Built-Using", "Built-Using"}
            need(source != obs["source"] and source not in witnesses[key] and field in valid
                 and (dep == obs["package"] or dep in obs["aliases"]), "duplicate, invalid or self reference")
            witnesses[key][source] = (binary, field, dep)
    libraries = []
    for r in rows:
        key = r["id"]
        proxy = r["proxy"]
        raw = observations.get(key)
        points = None
        if raw:
            need((raw["kind"], raw["package"]) == (proxy["kind"], proxy["name"]), "mapping drift " + key)
            need(all(PKG.fullmatch(a) for a in raw["aliases"]), "invalid package alias")
            need(raw["consumers"] is None and raw["source"] is None and not witnesses[key] or
                 type(raw["consumers"]) is int and raw["consumers"] == len(witnesses[key]) and
                 isinstance(raw["source"], str) and PKG.fullmatch(raw["source"]), "consumer count " + key)
            if raw["kind"] == "runtime":
                if raw["reports"] is not None and raw["consumers"] is not None:
                    need(string(raw["version"], 160), "package version")
                    points = score(raw["reports"], s["submissions"], raw["consumers"], r["test"]["tier"])
            else:
                need(raw["reports"] is None and raw["version"] is None and not raw["aliases"], "invalid build reach")
            raw = dict(raw, examples=list(witnesses[key])[:5])
        libraries.append(dict(r, observed=raw, score=points, go=go.get(key)))
    libraries.sort(key=lambda r: (-(r["score"]["total"] if r["score"] else -1), r["name"].lower()))
    return {"format": "speed-trials/libraries-1", "model": MODEL, "snapshot": s,
            "sources": LINKS, "libraries": libraries}


def load_index(catalog=None, note_ids=None, folder=SNAP):
    rows = validate_registry(read(ROOT / "registry.json"), catalog or read(CATALOG), note_ids)
    return assemble(rows, folder)


def compare(previous, current):
    old = {r["id"]: r for r in previous["libraries"]}
    for row in current["libraries"]:
        prior = old.get(row["id"])
        def display(item):
            if not item:
                return "new"
            o, points = item["observed"] or {}, item["score"]
            return (points["total"] if points else None, o.get("reports"), o.get("consumers"))
        if display(prior) != display(row):
            print(row["name"], display(prior), "->", display(row))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="task", required=True)
    commands.add_parser("fetch", help="download the four aggregate Debian inputs into a new directory").add_argument("dest", type=Path)
    snapshot = commands.add_parser("snapshot", help="derive a new candidate snapshot without editing this edition")
    snapshot.add_argument("inputs", type=Path)
    snapshot.add_argument("out", type=Path)
    snapshot.add_argument("--retrieved", required=True, help="UTC retrieval date YYYY-MM-DD")
    for command in ("list", "check", "export", "compare"):
        p = commands.add_parser(command)
        if command == "compare":
            p.add_argument("snapshot", type=Path)
        else:
            p.add_argument("--snapshot", type=Path, default=SNAP)
        if command == "list":
            p.add_argument("query", nargs="?", default="")
            p.add_argument("--language", help="exact language name")
            p.add_argument("--platform", help="exact proposed environment")
            p.add_argument("--technique", help="catalog ID used or proposed")
            p.add_argument("--go-imports", action="store_true", help="order Go package paths by public importing-module count")
        if command == "export":
            p.add_argument("dest", type=Path)
    args = parser.parse_args()
    if args.task == "fetch":
        fetch(args.dest)
        return
    rows = validate_registry(read(ROOT / "registry.json"), read(CATALOG))
    if args.task == "snapshot":
        create_snapshot(rows, args.inputs, args.out, args.retrieved)
        args.snapshot = args.out
    index = assemble(rows, args.snapshot)
    libraries = index["libraries"]
    if args.task == "list":
        if args.go_imports:
            libraries = sorted((r for r in libraries if r["go"]), key=lambda r: -r["go"]["modules"])
            print("Known importing modules · excludes private imports · separate from the Debian score")
        for r in libraries:
            if args.language and args.language.lower() not in {s.lower() for s in r["languages"]}:
                continue
            if args.platform and args.platform.lower() not in {s.lower() for s in r["platforms"]}:
                continue
            if args.technique and args.technique not in (r["evidence"]["technique"], r["test"]["technique"]):
                continue
            if args.query.lower() not in json.dumps([r[k] for k in ("id", "name", "area", "languages",
                    "platforms", "evidence", "test", "proxy")], ensure_ascii=False).lower():
                continue
            value = f"{r['go']['modules']:>7,}" if args.go_imports else f"{str(r['score']['total']) if r['score'] else '—':>3}"
            print(f"{value}  {r['name']:<23}",
                  ", ".join(r["languages"]), "·", r["test"]["technique"], "·", r["test"]["goal"])
        return
    if args.task == "export":
        need(not args.dest.exists(), "choose a fresh export path")
        write(args.dest, index)
    if args.task == "compare":
        print("Changes in (points, reports, distinct sources)")
        compare(assemble(rows), index)
    print(len(libraries), "libraries ·", sum(r["score"] is not None for r in libraries),
          "rated · survey", index["snapshot"]["date"], "·", MODEL["version"])


if __name__ == "__main__":
    main()
