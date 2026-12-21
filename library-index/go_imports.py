#!/usr/bin/env python3
"""Separate Go importer observations. This signal never enters the Debian score."""
from datetime import datetime, timezone, date
from hashlib import sha256
from pathlib import Path
import argparse
import json
import re

PACKAGES = {
    "golang": "net/url",
    "grpcgo": "google.golang.org/grpc",
    "prometheus": "github.com/prometheus/client_golang/prometheus",
    "protobufgo": "google.golang.org/protobuf/proto",
    "chi": "github.com/go-chi/chi/v5",
    "pgx": "github.com/jackc/pgx/v5",
    "dns": "github.com/miekg/dns"
}


def url(pkg):
    return f"https://pkg.go.dev/v1/package/{pkg}?imported-by-counts=true"


def read_counts(file):
    rows = json.loads(file.read_text())
    if set(rows) != set(PACKAGES):
        raise ValueError("check Go package mappings")
    for key, r in rows.items():
        if (set(r) != {"path", "modules", "date", "url", "response_sha256"} or r["path"] != PACKAGES[key]
                or type(r["modules"]) is not int or r["modules"] < 0 or r["url"] != url(PACKAGES[key])
                or not re.fullmatch("[0-9a-f]{64}", r["response_sha256"])):
            raise ValueError("invalid Go import count for " + key)
        date.fromisoformat(r["date"])
    return rows


def fetch(output):
    from urllib.request import Request, urlopen
    if output.exists():
        raise ValueError("choose a fresh output path")
    data = {}
    for key, pkg in PACKAGES.items():
        with urlopen(Request(url(pkg), headers={"User-Agent": "SpeedTrials/0.1 (local library index)"}), timeout=45) as f:
            body = f.read(1024 * 1024)
        result = json.loads(body)
        if result.get("path") != pkg:
            raise ValueError("unexpected package name")
        data[key] = {"path": pkg, "modules": result["importedByCounts"]["modules"],
                     "date": datetime.now(timezone.utc).date().isoformat(), "url": url(pkg),
                     "response_sha256": sha256(body).hexdigest()}
        print(pkg, data[key]["modules"])
    with output.open("x") as f:
        json.dump(data, f, indent=2)
        f.write("\n")
    read_counts(output)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("output", type=Path, help="new JSON path for reviewed replacement")
    fetch(cli.parse_args().output)
