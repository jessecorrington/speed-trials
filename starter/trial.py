#!/usr/bin/env python3
"""Paired local timing for two explicitly selected, trusted executables. Python 3.10+."""
import argparse
import datetime as dt
import hashlib
import json
from pathlib import Path
import platform
import random
import re
import secrets
from statistics import median
import subprocess
import sys

BLOCKS = 8
VERSION = "speed-trials/result-1"
SLUG = re.compile("[a-z][a-z0-9_-]{0,31}")
MAX_SAFE = 2**53 - 1


def require(ok, message):
    if not ok:
        raise ValueError(message)


def integer(n, low=1):
    return type(n) is int and low <= n <= MAX_SAFE


def string(s, n=500, blank=False):
    return (isinstance(s, str) and len(s.encode("utf-16-le")) // 2 <= n
            and (blank or bool(s.strip())) and not re.search(r"[\x00-\x1f\x7f]", s))


def manifest(obj):
    require(type(obj) is dict and obj.get("format") == "speed-trials/case-1", "case format")
    require(set(obj) == {"format", "project", "revision", "goal", "contract", "workloads",
                         "min_save_pct", "max_slowdown_pct", "limit_bytes", "topics",
                         "prior", "credit"}, "case fields")
    for k, limit in (("project", 96), ("revision", 96), ("goal", 500),
                     ("contract", 500), ("prior", 500)):
        require(string(obj[k], limit, k == "prior"), "invalid " + k)
    require(integer(obj["min_save_pct"]) and obj["min_save_pct"] <= 95, "target must be 1..95")
    require(integer(obj["max_slowdown_pct"], 0) and obj["max_slowdown_pct"] <= 50, "guard must be 0..50")
    require(type(obj["limit_bytes"]) is bool, "limit_bytes must be boolean")
    require(type(obj["topics"]) is list and len(obj["topics"]) <= 20 and
            all(isinstance(x, str) and SLUG.fullmatch(x) for x in obj["topics"]), "topics")
    require(type(obj["credit"]) is dict and {"problem", "benchmark"} <= set(obj["credit"]) <= {"problem", "benchmark", "test"}
            and all(string(x, 100, True) for x in obj["credit"].values()), "credit")
    items = obj["workloads"]
    require(type(items) is list and 2 <= len(items) <= 8, "provide one target and 1..7 guards")
    seen = set()
    for i, item in enumerate(items):
        require(type(item) is dict and set(item) == {"id", "label", "role"}, "workload fields")
        key = item["id"]
        require(isinstance(key, str) and SLUG.fullmatch(key) and key != "verify"
                and key not in seen, "invalid or duplicate workload ID")
        require(item["role"] == ("guard" if i else "target"), "put the target first")
        require(string(item["label"], 160), "workload label")
        seen.add(key)
    return obj


def digest(path):
    h = hashlib.sha256()
    with open(path, "rb") as file:
        for part in iter(lambda: file.read(1 << 18), b""):
            h.update(part)
    return h.hexdigest()


def invoke(exe, key, seed, memory):
    out = subprocess.run([exe, key, str(seed)], stdout=subprocess.PIPE, check=True, timeout=30)
    require(len(out.stdout) <= 4096, "adapter output too large")
    row = json.loads(out.stdout)
    require(type(row) is dict and string(row.get("check"), 128), "missing correctness token")
    if key == "verify":
        require(set(row) == {"check"}, "verification record")
        return row["check"]
    require(set(row) == ({"ns", "ops", "check", "bytes"} if memory else {"ns", "ops", "check"}),
            "adapter fields")
    require(integer(row["ops"]) and integer(row["ns"]), "invalid operation count or elapsed time")
    require(not memory or integer(row["bytes"], 0), "invalid byte count")
    return row


def summarize(spec, rows):
    """A local screen, never a statistical test or an attestation."""
    summary = []
    for work in spec["workloads"]:
        group = [r for r in rows if r["workload"] == work["id"]]
        by_id = {(r["block"], r["half"]): r for r in group}
        require(len(group) == len(by_id) == BLOCKS*2, "incomplete schedule")
        change, drift = [], []
        for block in range(BLOCKS):
            pair = [by_id[block, k] for k in [0, 1]]
            for variant, out in (("candidate", change), ("control", drift)):
                out.append(100 * (1 - sum(r[variant]["ns"] / r["base"]["ns"] for r in pair) / 2))
        item = dict(id=work["id"], saved=median(change), aa=median(map(abs, drift)),
                    wins=sum(x > 0 for x in change),
                    before=median(r["base"]["ns"] / r["base"]["ops"] for r in group),
                    after=median(r["candidate"]["ns"] / r["candidate"]["ops"] for r in group),
                    short=any(r[k]["ns"] < 1_000_000 for k in ("base", "control", "candidate") for r in group),
                    over=False)
        if spec["limit_bytes"]:
            item["over"] = any(r["candidate"]["bytes"] > r["base"]["bytes"] for r in group)
            for k in ("base", "candidate"):
                item[k+"_bytes"] = median(r[k]["bytes"] / r[k]["ops"] for r in group)
        summary.append(item)
    lead = summary[0]
    if any(x["over"] for x in summary) or any(x["saved"] < -spec["max_slowdown_pct"] for x in summary[1:]):
        outcome = "Over budget"
    elif any(x["aa"] > 5 or x["short"] for x in summary) or lead["saved"] <= 2*lead["aa"] or lead["wins"] < 7:
        outcome = "Inconclusive"
    elif lead["saved"] < spec["min_save_pct"]:
        outcome = "Below target"
    else:
        outcome = "Meets brief"
    return outcome, summary


def run(spec, base, candidate, label, out, *, author="", environment="", seed=None,
        sources=None, note=""):
    manifest(spec)
    require(string(label, 80) and string(author, 100, True) and string(environment, 160, True)
            and string(note, 500, True), "invalid label, credit, environment or note")
    require(not out.exists(), f"refusing to replace {out.name}")
    seed = secrets.randbelow(2**32-1)+1 if seed is None else seed
    require(integer(seed) and seed < 2**32, "use a positive 32-bit seed")
    rng = random.Random(seed)
    paths = {"base": base.resolve(), "candidate": candidate.resolve()}
    hashes = {k: digest(path) for k, path in paths.items()}
    verify = [invoke(path, "verify", seed, False) for path in paths.values()]
    require(verify[0] == verify[1], "verification tokens disagree")
    print(f"{label} · checked {verify[0]} · seed {seed}", flush=True)
    rows = []
    for block in range(BLOCKS):
        for work in rng.sample(spec["workloads"], len(spec["workloads"])):
            order = rng.sample(["base", "candidate", "control"], 3)
            for half, roles in enumerate((order, order[::-1])):
                s = rng.randrange(1, 2**32)
                row = dict(workload=work["id"], block=block, half=half, seed=s, order=roles)
                for role in roles:
                    path = paths["candidate" if role == "candidate" else "base"]
                    row[role] = invoke(path, work["id"], s, spec["limit_bytes"])
                require(len({(row[r]["check"], row[r]["ops"]) for r in roles}) == 1,
                        f"work or output mismatch on {work['id']}, seed {s}")
                rows.append(row)
    require(all(hashes[k] == digest(p) for k, p in paths.items()), "binary changed mid-run")
    artifact = dict(format=VERSION, case=spec, label=label, author=author, note=note,
                    host=f"{platform.system()} {platform.machine()}", environment=environment,
                    timestamp=dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
                    binaries=hashes, sources=sources or {}, seed=seed, checked=verify[0], rows=rows)
    outcome, summary = summarize(spec, rows)
    for x in summary:
        memory = ""
        if spec["limit_bytes"]:
            memory = f" · {x['base_bytes']:.2f} → {x['candidate_bytes']:.2f} B/op"
        print(f"  {x['id']:12} {x['before']:.2f} → {x['after']:.2f} ns/op"
              f" · saved {x['saved']:+.1f}% · A/A {x['aa']:.1f}%"
              f" · faster {x['wins']}/{BLOCKS}{memory}")
    data = json.dumps(artifact, ensure_ascii=False, indent=2, allow_nan=False)
    require(len(data.encode()) <= 524288, "record too large")
    with out.open("x", encoding="utf-8") as file:
        file.write(data + "\n")
    print(f"{outcome} · local screen · {out.name}")
    return artifact


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("case", type=Path)
    p.add_argument("baseline", type=Path)
    p.add_argument("candidate", type=Path)
    p.add_argument("--out", required=True, type=Path)
    p.add_argument("--label", default="Candidate")
    p.add_argument("--author", default="")
    p.add_argument("--note", default="", help="What changed, relevant tools and limitations")
    p.add_argument("--environment", default="", help="Public-safe machine and build details")
    p.add_argument("--seed", type=int)
    args = p.parse_args()
    require(args.case.stat().st_size <= 32768, "case too large")
    spec = manifest(json.loads(args.case.read_text(encoding="utf-8")))
    run(spec, args.baseline, args.candidate, args.label, args.out, author=args.author,
        environment=args.environment, seed=args.seed, note=args.note)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, subprocess.SubprocessError) as err:
        sys.exit(str(err))
