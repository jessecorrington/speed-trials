#!/usr/bin/env python3
"""A deterministic ownership exercise. No timing, heap profiling, RSS or network."""
import argparse
import json


def backing_bytes(items):
    """Count each explicit payload owner once, even if many slices refer to it."""
    owners = {}
    for item in items:
        obj = item.obj if isinstance(item, memoryview) else item
        owners[id(obj)] = obj
    return sum(map(len, owners.values()))


def run(size=8192, width=32, keys=3, other=False):
    if not (1 <= keys <= 32 and 1 <= width <= 1024 and width * keys <= size <= 1048576):
        raise ValueError("Use 1–32 keys of 1–1024 B that fit inside a 1–1048576 B source.")
    source = bytearray(range(256)) * (size // 256) + bytearray(range(size % 256))
    borrowed = [memoryview(source)[i * width:(i + 1) * width] for i in range(keys)]
    owned = [bytes(key) for key in borrowed]
    if owned != borrowed:
        raise ValueError("payload mismatch")
    keep = [source] if other else []
    return dict(source=size, width=width, keys=keys, another_owner=other,
                views=backing_bytes(borrowed + keep), copies=backing_bytes(owned + keep),
                copy_overlap=backing_bytes(owned + [source]))


def exercise(result):
    return dict(format="speed-trials/memory-study-1", kind="illustration",
                title="One response, several keys", endpoint="backing", cost="overlap",
                scope="Unique backing payloads reachable from each simulated result",
                phase="After the parser releases its reference. Cost includes the source during copying.",
                host="Deterministic Python illustration", load="unverified",
                builds="ownership.py · memoryview versus owned bytes",
                instrument="Sum lengths of distinct explicit backing objects by identity",
                workload=f"{result['keys']} keys of {result['width']} B from {result['source']} B. "
                         f"Second owner present = {result['another_owner']}.",
                design="count", costDesign="count", order="One constructed case. Compare both sets of owners.",
                correctness="Each owned key matched the bytes of the corresponding view.",
                control="Toggle --other-owner to keep the original source reachable on both paths.",
                competing="Overlap includes all owned keys plus the source. CPU cost is unknown.",
                limits="Payload accounting only. Object headers, allocator occupancy and RSS are outside this model.",
                samples=[["primary",1,result["views"],result["copies"]],
                         ["competing_cost",1,result["views"],result["copy_overlap"]]])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=int, default=8192, help="source bytes")
    parser.add_argument("--width", type=int, default=32, help="bytes per key")
    parser.add_argument("--keys", type=int, default=3)
    parser.add_argument("--other-owner", action="store_true")
    parser.add_argument("--study", action="store_true", help="emit an illustrative JSON study")
    args = parser.parse_args()
    try:
        result = run(args.source, args.width, args.keys, args.other_owner)
    except ValueError as error:
        parser.error(str(error))
    if args.study:
        print(json.dumps(exercise(result), indent=2, ensure_ascii=False))
        return
    print("Ownership illustration · equal result bytes · no heap or timing measurements")
    print(f"Reachable payload after release · views {result['views']:,} B · copies {result['copies']:,} B")
    print(f"During copying · {result['copy_overlap']:,} B including source")
    print("Count each backing object once. Exclude object headers, allocator and OS effects.")


if __name__ == "__main__":
    main()
