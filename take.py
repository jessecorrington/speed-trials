#!/usr/bin/env python3
"""Inspect or continue a Speed Trials experiment. Only start and prepare fetch source. Never runs the target."""
import argparse
import csv
import hashlib
import json
import math
import os
from pathlib import Path
import re
from statistics import median
import subprocess
import sys

HERE = Path(__file__).resolve().parent
OBSERVATION_STATES = ("unverified", "busy", "interrupted", "idle observed", "controlled load")


def require(value, message):
    if not value:
        raise ValueError(message)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def describe(name, unit, kind, a, b):
    """Spans are observed extremes. Matched differences require actual pairs."""
    require(kind in {"paired", "separate", "count"}, "invalid sample design")
    require(isinstance(a, list) and isinstance(b, list) and a and len(a) == len(b), "missing samples for " + name)
    require(all(type(x) in (int, float) and math.isfinite(x) for x in a+b), "invalid sample in " + name)
    if kind == "count":
        require(len(a) == 1, "only one observation per side for a count")
        require(all(x >= 0 and int(x) == x for x in a+b), "expected nonnegative whole counts")
    stats = {"case": name, "unit": unit, "method": kind, "n": len(a),
             "base": median(a), "change": median(b), "base_span": [min(a), max(a)],
             "change_span": [min(b), max(b)]}
    if kind == "paired":
        stats["median_difference"] = median(y-x for x, y in zip(a, b))
        stats["lower"] = sum(y < x for x, y in zip(a, b))
    require(all(math.isfinite(stats[k]) for k in ("base","change","median_difference") if k in stats),
            "observation out of range")
    return stats


def read_summary(path):
    """Compute descriptive statistics. Never combine cases, hosts or separate studies."""
    data = {}
    with path.open(encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            key = row["case"]
            mode = row["method"]
            require(key.strip() and mode in {"paired", "separate", "count"}, "bad series")
            sample = int(row["sample"])
            value = int(row["value"]) if mode == "count" else float(row["value"])
            require(sample >= 0 and math.isfinite(value) and row["unit"].strip(), "invalid sample")
            unit, kind, groups = data.setdefault(key, (row["unit"], mode, {"base": {}, "change": {}}))
            require((unit, kind) == (row["unit"], mode), "mixed series")
            require(row["version"] in groups, "unexpected variant")
            group = groups[row["version"]]
            require(sample not in group, "duplicate observation")
            group[sample] = value
    require(data, "empty series")
    result = []
    for name, (unit, kind, groups) in data.items():
        a, b = groups["base"], groups["change"]
        require(a and b and set(a) == set(b), "missing data in " + name)
        result.append(describe(name, unit, kind, list(a.values()), [b[j] for j in a]))
    return result


def evidence_form(spec):
    def blank():
        return dict(case="", unit="", method="", base=[], change=[], unmeasured_reason="")
    return dict(schema="speed-trials/evidence-1", repo=spec["repo"], study_base=spec["base"],
                revision="", candidate_identity="", scope="", dataset="", machine="", build="",
                host_status="unverified", conditions="", protocol="", correctness="", control="",
                primary=blank(), competing_cost=blank(), limitations="", credit="")


def report(spec, data, draft=False, *, comparison=False):
    """Draft plain Markdown from the contributor's own observations. No automatic verdict."""
    empty = evidence_form(spec)
    require(set(data) == set(empty), "use a copy of evidence.json")
    for key in ("schema", "repo", "study_base"):
        require(data[key] == empty[key], "wrong package in " + key)
    require(re.fullmatch("[0-9a-f]{40}", data["revision"]), "give the full revision actually tested")
    require(data["host_status"] in OBSERVATION_STATES, "unknown host status")
    if draft:
        route = {"patch":"Patch review", "discuss":"Design discussion", "coordinate":"Scope and ownership", "local":"Local experiment"}[spec["path"]]
        out = [f'# {route} · {spec["title"]}', "",
               "<!-- Local draft. Check current guidance, credit, AI disclosure and sensitive data before sharing. -->",
               spec["first"], "", "## Proposed approach", "", spec["pitch"], "",
               "**Behavior to preserve**  ", spec["invariant"], "",
               "**Regression case to check**  ", spec["guard"], "",
               "## Evidence for this build", ""]
    else:
        out = ["# Reproduction for " + spec["repo"], "", spec["title"], ""]
    out += ["Self-reported. Each comparison covers one revision, build, workload and machine.",
            "The original study is background only. Review all fields before sharing.", ""]
    if data["host_status"] not in ("idle observed", "controlled load"):
        out += ["**Exploratory only. Host conditions do not support a timing claim.**", ""]
    insert = len(out)
    series = []
    for key in ("revision", "candidate_identity", "scope", "dataset", "machine", "build", "host_status",
                "conditions", "protocol", "correctness", "control", "limitations", "credit"):
        value = data[key]
        require(isinstance(value, str) and value.strip(), "complete " + key)
        out += ["**" + key.replace("_", " ").capitalize() + "**  ", value.strip(), ""]
    for key in ("primary", "competing_cost"):
        item = data[key]
        require(set(item) == set(empty[key]), "check the fields for " + key)
        name, unit, mode = item["case"], item["unit"], item["method"]
        require(all(isinstance(t, str) for t in (name, unit, mode, item["unmeasured_reason"])) and name.strip(),
                "name the case for " + key)
        heading = "## " + key.replace("_", " ").capitalize() + " · " + name
        reason = item["unmeasured_reason"].strip()
        if reason:
            require(key == "competing_cost" and item["base"] == item["change"] == [] and not unit and not mode,
                    "supply primary measurements and never hide observations behind a reason")
            out += [heading, "", "**Unmeasured**  ", reason, ""]
            continue
        require(unit.strip(), "supply a unit for " + key)
        s = describe(name, unit, mode, item["base"], item["change"])
        if key == "competing_cost":
            require((name.strip().casefold(),unit.strip().casefold()) !=
                    (data["primary"]["case"].strip().casefold(),data["primary"]["unit"].strip().casefold()),
                    "use a distinct metric or guard workload for competing_cost")
        if comparison:
            series.append(s)
            continue
        out += [heading, ""]
        out += [f'{mode} · {s["n"]} per side · {unit}', ""]
        if mode == "count":
            out += [f'Observed count {s["base"]:,} → {s["change"]:,}. No variation estimate.', ""]
        else:
            out += [f'Medians {s["base"]:.8g} → {s["change"]:.8g}. Observed ranges '
                    f'{s["base_span"]} → {s["change_span"]}.', ""]
        if mode == "paired":
            out += [f'Median of candidate minus baseline {s["median_difference"]:.8g}. '
                    f'Candidate lower in {s["lower"]} of {s["n"]} pairs.', ""]
        out += ["Baseline samples `" + json.dumps(item["base"]) + "`  ",
                "Candidate samples `" + json.dumps(item["change"]) + "`", ""]
    if comparison:
        from charts import markdown
        out[insert:insert] = [markdown(series), ""]
    out += ["## Scope and provenance", "", "Starting point · Speed Trials, " + spec["repo"] +
            " at `" + spec["base"] + "`. Attach the exact diff, commands and raw logs.",
            "These observations are descriptive. No significance, general speedup or production effect is inferred."]
    return "\n".join(out)


def project_url(spec):
    """Use fixed forge hosts. A package cannot supply an arbitrary Git URL."""
    key, repo = spec["id"], spec["repo"]
    if key == "dns":
        require(repo == "miekg/dns" and spec["branch"] == "main" and spec["path"] == "discuss",
                "expected the DNS v2 discussion on Codeberg")
        return "https://codeberg.org/miekg/dns"
    require(repo == "karpathy/llama2.c" or re.fullmatch(r"[a-zA-Z0-9_-]+/[a-zA-Z0-9_-]+", repo), "invalid project")
    require(spec["branch"] in {"main", "master"} or
            (repo, spec["branch"]) == ("nmslib/hnswlib", "develop") or
            (key, repo, spec["branch"]) == ("spdlog", "gabime/spdlog", "v1.x"), "unexpected target branch")
    return "https://github.com/" + repo


def verify(root):
    root = root.resolve()
    require(not (root / "pickup.json").is_symlink(), "unexpected manifest link")
    spec = json.loads((root / "pickup.json").read_text(encoding="utf-8"))
    require(spec["schema"] == "speed-trials/pickup-1", "unsupported package")
    require(re.fullmatch(r"[a-z][a-z0-9-]*", spec["id"]), "invalid project ID")
    require(project_url(spec) == spec["upstream"], "unexpected project host")
    require(re.fullmatch(r"[a-f0-9]{40}", spec["base"]), "invalid base")
    files = spec["files"]
    if "probe" in spec:
        require(spec["timings"] == "counts_only" and all(row["method"] == "count" for row in spec["summary"]),
                "expected work counts only")
        require(spec["probe"] in {"checks/observe.py", "checks/response_queue.py", "checks/formdata.cjs"}
                and {"probe.py", spec["probe"]} <= set(files), "missing or invalid count fixture")
    else:
        require(spec["timings"] == "exploratory_unverified_host", "unexpected timing status")
    for name, expected in files.items():
        require(re.fullmatch(r"(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-][a-zA-Z0-9._-]*", name), "invalid package path")
        path = root / name
        require(path.is_file() and not path.is_symlink() and root.resolve() in path.resolve().parents, "missing " + name)
        require(digest(path) == expected, "changed file " + name)
    steps = spec["steps"]
    require([s["patch"] for s in steps] in (["change.patch"], ["bench.patch", "change.patch"]), "unexpected patch series")
    for step in steps:
        require(step["patch"] in files and re.fullmatch("[a-f0-9]{40}", step["tree"]), "missing patch identity")
    require({"samples.csv", "sources.json", "take.py", "AGENT.md", "README.md", "proposal.md", "evidence.json",
             "SOURCES.md", "measurement_policy.md", "contribute.py", "charts.py", "CONTRIBUTE.md",
             "chart.html", "LICENSE"} <= set(files), "missing study files")
    require(read_summary(root / "samples.csv") == spec["summary"], "sample summary mismatch")
    require(json.loads((root / "evidence.json").read_text(encoding="utf-8")) == evidence_form(spec), "unexpected report template")
    return spec


def git_bytes(dest, *args):
    env = {key:value for key,value in os.environ.items() if not key.startswith("GIT_")}
    env.update(GIT_TERMINAL_PROMPT="0", GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1")
    return subprocess.check_output(["git", "-c", "core.autocrlf=false", "-c", "core.whitespace=cr-at-eol",
                                    "-c", "core.hooksPath=/dev/null",
                                    "-c", "core.fsmonitor=false", *args], cwd=dest, env=env)


def prepare(root, spec, dest, source=None, baseline=False, current=False, revision=None):
    """Use a new local checkout with no push remote. Stop on conflicts, before running any tests."""
    dest = dest.absolute()
    root = root.resolve()
    if revision is not None:
        require(not current and re.fullmatch("[a-f0-9]{40}", revision), "expected one explicit Git commit")
    if source:
        source = source.resolve(strict=True)
        require(source.is_dir() and source != dest.resolve() and source not in dest.resolve().parents, "use a separate destination")
    require(root not in dest.resolve().parents and dest.resolve() != root, "choose a sibling directory")
    dest.mkdir(exist_ok=False)
    def run(*args):
        return git_bytes(dest,*args).decode().strip()

    url = str(source) if source else project_url(spec) + ".git"
    rev = "refs/heads/" + spec["branch"] if current else revision or spec["base"]
    run("init", "--quiet")
    run("fetch", "--quiet", "--no-tags", "--no-recurse-submodules", "--depth=1", url, rev)
    actual = run("rev-parse", "--verify", "FETCH_HEAD^{commit}")
    if not current:
        require(actual == rev, "the pinned source could not be restored")
    run("switch", "--quiet", "--no-track", "-c", "trial-" + spec["id"], actual)
    print("Base", actual, "in", dest)
    if actual != spec["base"]:
        print("This revision differs from the study. Inspect every hunk and collect new evidence.")
    steps = spec["steps"][:-1] if baseline else spec["steps"]
    for step in steps:
        patch = str((root / step["patch"]).resolve())
        run("apply", "--check", "--index", "--whitespace=error", patch)
        run("apply", "--index", "--whitespace=error", patch)
        tree = run("write-tree")
        if actual == spec["base"]:
            require(tree == step["tree"], "unexpected result tree for " + step["patch"])
        print(step["patch"], tree)
    run("diff", "--cached", "--check")
    print(run("diff", "--cached", "--stat") or "Unchanged baseline")
    print("Inspect the staged files and README.md. No tests, commits or pushes were performed.")
    return actual


def main():
    import contribute
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    contribute.options(commands)
    commands.add_parser("verify", help="check contents and recompute the published statistics offline")
    commands.add_parser("stats", help="show descriptive statistics from the archived observations")
    r = commands.add_parser("report", help="check your evidence form and print a local Markdown draft")
    r.add_argument("evidence", type=Path)
    r.add_argument("--draft", action="store_true", help="include project-specific context for a discussion or PR")
    p = commands.add_parser("prepare", help="stage a patch in a new directory only")
    p.add_argument("dest", type=Path)
    p.add_argument("--source", type=Path, help="use an existing local Git repository instead of GitHub")
    p.add_argument("--baseline", action="store_true", help="apply only the benchmark step, when present")
    target = p.add_mutually_exclusive_group()
    target.add_argument("--current", action="store_true", help="try the current upstream branch instead of the pinned revision")
    target.add_argument("--revision", help="use a specific full commit ID to match an alternate baseline")
    args = parser.parse_args()
    require((HERE/"pickup.json").is_file(),
            "Run take.py from an extracted patch ZIP, beside pickup.json. In the repository, open docs/downloads/pickup_hiredis.zip to start.")
    spec = verify(HERE)
    if args.action == "verify":
        print("Checked", len(spec["files"]), "files and", len(spec["summary"]), "series for", spec["repo"], spec["base"])
    elif args.action == "stats":
        print(json.dumps({"timings":spec["timings"], "machine":spec["machine"], "summary":spec["summary"]},
                         indent=2, ensure_ascii=False))
    elif args.action == "report":
        require(args.evidence.resolve() != HERE/"evidence.json",
                "Copy evidence.json to mine.json and fill in the copy. Leave the original template unchanged.")
        print(report(spec, json.loads(args.evidence.read_text(encoding="utf-8")), args.draft))
    elif args.action == "prepare":
        try:
            prepare(HERE, spec, args.dest, args.source, args.baseline, args.current, args.revision)
        except FileExistsError:
            sys.exit("Stopped. The destination already exists. Choose a new empty path for preparation.")
        except (ValueError, OSError, subprocess.CalledProcessError) as exc:
            sys.exit("Stopped. Inspect the source and any partial new directory before retrying. " + str(exc))
    else:
        contribute.run(HERE, spec, args)


if __name__ == "__main__":
    try:
        main()
    except (KeyError, TypeError, ValueError, OverflowError, OSError, csv.Error, subprocess.CalledProcessError) as exc:
        sys.exit("Stopped. " + str(exc))
