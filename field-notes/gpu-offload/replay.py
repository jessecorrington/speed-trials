"""Run both workloads, or verify the packaged results without a GPU."""
import argparse
import csv
import hashlib
import json
import platform
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CASES = (("data", 128, "search"), ("wide", 768, "search768"))
RUNS = (("first", 819127), ("repeat", 6493519))
BUILD = ["xcrun", "clang", "-O3", "-Wall", "-Wextra", "-fobjc-arc",
         "-framework", "Foundation", "-framework", "Metal", "-framework",
         "Accelerate", "-framework", "MetalPerformanceShaders", "search.m"]


def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def analyze(folder):
    subprocess.run([sys.executable, "-B", str(ROOT / "analyze.py"), str(folder)], check=True)


def verify():
    for line in (ROOT / "SHA256SUMS").read_text().splitlines():
        checksum, name = line.split("  ", 1)
        if digest(ROOT / name) != checksum:
            raise SystemExit("File differs from the original: " + name)
    with tempfile.TemporaryDirectory() as temp:
        for session in (Path("."), Path("replay")):
            for name, dim, _ in CASES:
                folder = Path(temp) / session / name
                folder.mkdir(parents=True)
                original = ROOT / session / name
                print(f"\n{session / name}, {dim} dimensions", flush=True)
                for run, _ in RUNS:
                    src = original / (run + ".csv")
                    shutil.copyfile(src, folder / src.name)
                    if session == Path("replay"):
                        with src.open() as f, (ROOT / name / src.name).open() as before:
                            initial = [row[:8] for row in csv.reader(before)]
                            replay = [row[:8] for row in csv.reader(f)]
                        if replay != initial:
                            raise SystemExit(f"Replay schedule differs for {name}/{src.name}")
                analyze(folder)
                if digest(folder / "comparisons.csv") != digest(original / "comparisons.csv"):
                    raise SystemExit(f"Recomputed table differs for {session / name}")
    print("\nChecksums, replay schedules and four recomputed tables match.")


def capture(argv):
    proc = subprocess.run(argv, capture_output=True, text=True)
    return proc.stdout.strip() if proc.returncode == 0 else "unavailable"


def run(out, smoke):
    if sys.platform != "darwin" or not shutil.which("xcrun"):
        raise SystemExit("Benchmark requires macOS with Metal, MPS and Xcode tools. Use --verify anywhere.")
    if out.exists():
        raise SystemExit("Choose a new output directory. Existing data will be retained.")
    out.mkdir(parents=True)
    host = {
        "utc_started": datetime.now(timezone.utc).isoformat(),
        "smoke": smoke, "architecture": platform.machine(),
        "macOS": capture(["sw_vers", "-productVersion"]),
        "build": capture(["sw_vers", "-buildVersion"]),
        "compiler": capture(["xcrun", "clang", "--version"]).splitlines()[0],
        "sdk": capture(["xcrun", "--show-sdk-version"]),
        "search_sha256": digest(ROOT / "search.m"),
        "build_arguments": BUILD,
        "sysctl": {key: capture(["sysctl", "-n", key]) for key in
                   ["machdep.cpu.brand_string", "hw.memsize", "hw.physicalcpu",
                    "hw.perflevel0.physicalcpu", "hw.perflevel1.physicalcpu"]},
        "runs": [],
    }
    (out / "host.json").write_text(json.dumps(host, indent=2) + "\n")
    with tempfile.TemporaryDirectory() as temp:
        for folder, dim, binary in CASES:
            print(f"\n{dim} dimensions", flush=True)
            subdir = out / folder
            subdir.mkdir()
            exe = Path(temp) / binary
            extra = ["-DWIDTH=768"] if dim == 768 else []
            subprocess.run(BUILD + ["-o", str(exe)] + extra, cwd=ROOT, check=True)
            for label, seed in (RUNS[:1] if smoke else RUNS):
                name = "smoke" if smoke else label
                raw = subdir / (name + ".csv")
                with raw.open("w") as f:
                    proc = subprocess.run([str(exe), str(seed)] + (["smoke"] if smoke else []),
                                          stdout=f, stderr=subprocess.PIPE, text=True)
                print(proc.stderr, end="", file=sys.stderr)
                (subdir / (name + ".log")).write_text(proc.stderr)
                proc.check_returncode()
                with raw.open() as f:
                    count = sum(1 for _ in csv.DictReader(f))
                if count != (144 if smoke else 8064) or "All timed results checked." not in proc.stderr:
                    raise SystemExit("Incomplete measurement. See " + str(subdir))
                host["runs"].append({"width": dim, "seed": seed, "device": proc.stderr.splitlines()[0],
                                     "binary_sha256": digest(exe), "extra_flags": extra,
                                     "raw_sha256": digest(raw), "calls": count})
                (out / "host.json").write_text(json.dumps(host, indent=2) + "\n")
            if not smoke:
                analyze(subdir)
    print("Smoke check passed. No performance conclusions." if smoke else "Replay complete.", out)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path, help="new directory for a live run")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--verify", action="store_true", help="offline check, no GPU needed")
    group.add_argument("--smoke", action="store_true", help="quick correctness check on a Mac")
    args = parser.parse_args()
    if args.verify and args.output is None:
        verify()
    elif not args.verify and args.output is not None:
        run(args.output.resolve(), args.smoke)
    else:
        parser.error("Choose --verify or supply a new output directory.")
