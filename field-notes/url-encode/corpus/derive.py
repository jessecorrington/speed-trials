"""Reconstruct the included public-data sample from the exact archived CSV."""
import csv
from hashlib import sha256
import heapq
import json
from pathlib import Path
import sys
from urllib.parse import urlencode
from statistics import median

def make(source, dest):
    fields=["name","municipality","iso_country","iso_region","type","ident"]
    digest=sha256(source.read_bytes()).hexdigest()
    if digest!="b5fc2447cbf57fcf6ab90c8008ccfa7af33d0bd995d0cd0d17d0ab13e0fbb363":
        sys.exit("The snapshot differs. Use the included sample for comparison.")
    with source.open(encoding="utf-8",newline="") as f:
        rows=list(csv.DictReader(f))
    if len(rows)!=86581:raise ValueError("record count")
    sample=heapq.nsmallest(1024,rows,key=lambda row:sha256(("go-url-corpus-1/"+row["id"]).encode()).digest())
    data=[{k:r[k] for k in fields} for r in sample]
    payload=(json.dumps(data,ensure_ascii=False,separators=(",",":"))+"\n").encode()
    info={"source":"https://ourairports.com/data/","source_sha256":digest,"total_records":len(rows),
        "source_file":"airports.csv","fields":fields,"sampling":"Lowest 1024 SHA-256 digests of UTF-8 go-url-corpus-1/ concatenated with row id. Digest order.",
        "sample_sha256":sha256(payload).hexdigest(),"n":len(data),
        "non_ascii_name":sum(not r["name"].isascii() for r in data),
        "empty_municipality":sum(not r["municipality"] for r in data),
        "generated_six_key_query_bytes_approx":[median(len(urlencode(r)) for r in data),max(len(urlencode(r)) for r in data)]}
    dest.mkdir(exist_ok=True)
    for name,body in [("airports.json",payload),("dataset.json",(json.dumps(info,indent=2)+"\n").encode())]:
        out=dest/name
        if out.exists() and out.read_bytes()!=body:sys.exit("existing sample differs")
        if not out.exists():out.write_bytes(body)
    print(json.dumps(info,indent=2))

if __name__=="__main__":make(Path(sys.argv[1]),Path(sys.argv[2]))
