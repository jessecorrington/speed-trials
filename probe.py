#!/usr/bin/env python3
"""Run the kit's reviewed correctness fixture in two disposable source exports.

Unlike take.py verify, this executes target code. Inspect the diff, build rules,
dependencies and checks/ first. Use an isolated environment. No timer is used.
"""
import argparse
from pathlib import Path
import re
import subprocess
import sys

import contribute
from take import HERE, evidence_form, require, verify


def observations(log, expected):
    counts = {}
    for line in log.splitlines():
        if not line.startswith("OBS|"):
            continue
        fields = line.split("|")
        require(len(fields) == 4, "malformed observation")
        _, case, unit, value = fields
        require(case in expected and expected[case] == unit, "unexpected case or unit")
        require(case not in counts, "duplicate observation for " + case)
        require(re.fullmatch(r"[0-9]+", value), "invalid count for " + case)
        counts[case] = int(value)
    require(counts.keys() == expected.keys(), "missing observations. Inspect the build log.")
    return counts


def output_digests(log):
    """Compare the same fixture on this machine, never require a historical machine's digest."""
    values = [line[6:] for line in log.splitlines() if line.startswith("MATCH|")]
    require(all(re.fullmatch("[a-f0-9]{64}", value) for value in values), "malformed output digest")
    return values


def compare(spec, info, out):
    expected = {row["case"]: row["unit"] for row in spec["summary"]}
    sides, digests = {}, {}
    for side in ("baseline", "trial"):
        src, build = out / side, out / (side + "-build")
        build.mkdir()
        runner = spec["probe"]
        command = ["node"] if runner.endswith(".cjs") else [sys.executable, "-I", "-B"]
        log = out / (side + ".log")
        print("Checking", side, "·", log, flush=True)
        with log.open("xb") as output:
            subprocess.run([*command, HERE / runner, src, build], cwd=build, check=True,
                           stdout=output, stderr=subprocess.STDOUT)
        raw = log.read_text(encoding="utf-8", errors="replace")
        sides[side] = observations(raw, expected)
        digests[side] = output_digests(raw)
        require(len(digests[side]) == spec.get("match_count", 0), "unexpected number of output digests")
    require(digests["baseline"] == digests["trial"], "base and candidate outputs differ. Inspect both logs.")
    results = {}
    for case, unit in expected.items():
        a, b = sides["baseline"][case], sides["trial"][case]
        results[case] = dict(case=case, unit=unit, method="count", base=[a], change=[b], unmeasured_reason="")
        print(f"{case} · {a:,} → {b:,} {unit}")
    form = evidence_form(spec)
    form.update(revision=info["revision"], candidate_identity="Git tree " + info["candidate_tree"],
                primary=results[spec["hit"]], competing_cost=results[spec["miss"]])
    return results, form


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("work", type=Path, help="workspace prepared by take.py start")
    p.add_argument("out", type=Path, help="new folder for source exports, build logs and observations")
    p.add_argument("--include", action="append", default=[], metavar="PATH",
                   help="allow one additional reviewed file in the staged diff, as in take.py check")
    args = p.parse_args()
    spec = verify(HERE)
    require(spec.get("probe"), "no count fixture in this kit")
    work, out = args.work.resolve(), args.out.resolve()
    info = contribute.state(HERE, spec, work, args.include)
    contribute.scratch(HERE, spec, work, info, args)
    results, form = compare(spec, info, out)
    require(contribute.state(HERE, spec, work, args.include) == info, "workspace changed. Repeat in a new folder.")
    contribute.exclusive(out / "observations.json", contribute.encode(dict(comparison=info, counts=results)))
    contribute.exclusive(out / "measured.json", contribute.encode(form))
    print("Counts only. Inspect both logs and complete", out / "measured.json")
    print("Describe the build, guard case and any unmeasured costs before using take.py finish.")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, subprocess.CalledProcessError, KeyError) as exc:
        sys.exit(f"Count check stopped. {exc}")
