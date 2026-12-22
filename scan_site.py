"""Build the portable scan workspace from both handbooks, including a local-only scan kit."""
import base64
import hashlib
import json
from pathlib import Path
import re
from tempfile import TemporaryDirectory

import memory_track

ROOT = Path(__file__).resolve().parent
HERE = ROOT / "source" / "scan"


def source(name):
    path = HERE / name
    if not path.is_file() or path.is_symlink() or not path.resolve().is_relative_to(HERE):
        raise ValueError("Unexpected scan source " + name)
    return path.read_text(encoding="utf-8")


def encode(value):
    return json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(",", ":")).replace("<", r"\u003c")


def directory_data(directory, catalog):
    _, memory, proposals = memory_track.records(directory)
    topics = [dict(key="speed/"+key, name=name, group=group, look=question, guard=guard,
                   page="learn/"+key+".html") for key, group, name, question, guard in catalog]
    topics += [dict(key="memory/"+key, name=t["name"], group=t["chapter"], look=t["test"],
                    guard=t["guard"], page="memory/"+key+".html") for key, t in memory.items()]
    keys = {t["key"] for t in topics}
    overrides = json.loads(source("repositories.json"))
    libraries = []
    for lib in directory["libraries"]:
        key = lib["id"]
        url = lib["upstream"].rstrip("/")
        slug, note = overrides.pop(key, [url.removeprefix("https://github.com/"), ""])
        if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9-]*/[a-zA-Z0-9_.-]+", slug):
            raise ValueError("Missing GitHub source for " + key)
        speed, mem = lib["test"], proposals[key]
        speed_id, memory_id = "speed/"+speed["technique"], "memory/"+mem["lesson"]
        if speed_id not in keys or memory_id not in keys:
            raise ValueError("Unrecognized topic for " + key)
        libraries.append(dict(id=key, name=lib["name"], repo=slug, note=note, url=url,
                              speed=[speed_id, speed["goal"], speed["guard"], speed["contract"]],
                              memory=[memory_id, mem["test"], mem["guard"]]))
    if overrides or len(keys) != len(topics) or len({p["repo"].lower() for p in libraries}) != len(libraries):
        raise ValueError("Inconsistent scan catalog")
    return topics, libraries


def report_schema(topics):
    # A strict structural schema. Clients also check IDs, coverage and state transitions.
    def text(limit=1400, **extra):
        return dict(type="string", minLength=1, maxLength=limit, **extra)

    def choices(*values):
        return dict(type="string", enum=values)

    def record(**fields):
        return dict(type="object", properties=fields, additionalProperties=False, required=list(fields))

    def array(items, maximum=100, minimum=0):
        return dict(type="array", items=items, minItems=minimum, maxItems=maximum)

    key = text(150, pattern="^[A-Za-z0-9][A-Za-z0-9._/-]*$")
    topic = choices(*(t["key"] for t in topics))
    level = choices("high", "medium", "low")
    finding = record(id=key, title=text(180), technique=topic, priority=level, confidence=level,
                     basis=choices("source", "profile", "syntax"), file=text(300),
                     line=dict(type="integer", minimum=1, maximum=100000000),
                     evidence=text(), hypothesis=text(), preserve=text(), cost=text(),
                     counterexample=text(), test=text())
    project = record(id=key, revision=text(180), status=choices("reviewed", "partial", "blocked", "pending"),
                     scope=text(), languages=array(text(60), 40), examined=array(topic, len(topics)),
                     checks=array(text(400)), gaps=array(text(600)), dismissed=array(text(600)),
                     findings=array(finding, 100))
    schema = record(format=choices("speed-trials/scan-1"), depth=choices("quick", "standard", "deep"),
                    goals=array(choices("speed", "memory"), 2, 1), projects=array(project, 100, 1),
                    patterns=array(text(600)))
    return {"$schema": "https://json-schema.org/draft/2020-12/schema",
            "title": "Speed Trials source review", **schema}


def make(out, origin, css, restrictions, logo, scripts, directory, catalog, pack, head, tags, digest):
    topics, libraries = directory_data(directory, catalog)
    schema = report_schema(topics)
    common, browser, command = scripts
    demo = json.loads(source("example.json"))
    prior = json.loads(source("earlier.json"))
    definitions = dict(schema=schema, topics=topics)
    guide = (ROOT/"SCAN.md").read_text(encoding="utf-8")
    downloads = out/"downloads"
    paths = set()

    def write(path, body):
        if path.is_symlink():
            raise ValueError("Unexpected scan output " + str(path))
        path.write_text(body, encoding="utf-8")
        paths.add(path)

    write(out/"scan.md", guide)
    write(downloads/"scan.schema.json", json.dumps(schema, indent=2, ensure_ascii=False)+"\n")
    write(downloads/"scan_example.json", source("example.json"))
    bundle = downloads/"scan.zip"
    if bundle.is_symlink():
        raise ValueError("Unexpected scan kit destination")
    with TemporaryDirectory() as tmp:
        cli = Path(tmp)/"scan.cjs"
        cli.write_text(common+"\n"+command+"\nScanCommand.run("+encode(definitions)+")\n", encoding="utf-8")
        pack(bundle, {"README.md": ROOT/"SCAN.md", "scan.cjs": cli,
                      "scan.schema.json": downloads/"scan.schema.json", "example.json": HERE/"example.json",
                      "speed/scan.go": ROOT/"scanner"/"scan.go", "memory/scan.go": ROOT/"memory"/"scan.go",
                      "measurement_policy.md": ROOT/"measurement_policy.md"})
    paths.add(bundle)
    checksum = hashlib.sha256(bundle.read_bytes()).hexdigest()
    config = dict(**definitions, libraries=libraries, demo=demo, prior=prior,
                  kit=None if origin else base64.b64encode(bundle.read_bytes()).decode("ascii"))
    code = common+"\n"+browser+"\nScan.mount("+encode(config)+")\n"
    if "</script" in code.lower():
        raise ValueError("Invalid scan script boundary")
    policy = restrictions+" script-src '"+digest(code.encode())+"'"
    meta = tags("Scan a repository · Speed Trials",
                "Review one project, a queue of libraries or a pull request with your coding agent. Compare findings privately.",
                origin+"scan.html" if origin else "")
    body = (head()+'<meta http-equiv="Content-Security-Policy" content="'+policy+'">'+meta+
            '<link rel="alternate" type="text/markdown" title="Scan guide" href="scan.md">'+
            '<title>Scan a repository · Speed Trials</title><style>'+css+'\n'+source("scan.css")+'</style>'+
            '<body class="scan"><a class="skip" href="#main">Skip to content</a>'+
            '<header class="top"><a class="brand" href="index.html">'+logo+'</a>'+
            '<nav aria-label="Scan workspace"><a id="new-tab" href="#scan">Scan</a>'+
            '<a id="report-tab" href="#report">Reports</a><a href="index.html#libraries">Libraries</a>'+
            '<a href="index.html#learn">Learn</a></nav></header>'+
            '<main class="page" id="main" tabindex="-1">'+source("workspace.html").replace("{{KIT_SHA256}}",checksum)+'</main>'+
            '<footer><a href="index.html">Speed Trials</a><a href="project.html">My project</a>'+
            '<a href="index.html#pickups">Patches</a><a href="scan.md">Scan guide</a>'+
            '<a href="downloads/scan.schema.json" download>JSON schema ↓</a><a href="license.txt">License</a></footer>'+
            '<script>'+code+'</script></body></html>')
    write(out/"scan.html", body)
    return paths
