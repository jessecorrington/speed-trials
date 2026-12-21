#!/bin/sh
set -eu
bin=$1
out=$2
mkdir -p "$out"
for v in base patched; do
    "$bin/$v/upstream" >"$bin/$v/upstream.log"
    tail -1 "$bin/$v/upstream.log" >"$out/$v-upstream.txt"
    "$bin/$v/format" counts >"$out/$v-counts.csv" 2>"$out/$v-checks.txt"
    "$bin/$v/format" wire >"$bin/$v/wire" 2>>"$out/$v-checks.txt"
    cat "$out/$v-upstream.txt" "$out/$v-checks.txt"
    if [ -f "$bin/$v/hiredis.su" ]; then
        grep -E 'redisvFormatCommand|formatSimpleCommand|redisFormatCommandArgv' "$bin/$v/hiredis.su" |
            sed 's/^.*hiredis\.c:/hiredis.c:/' >"$out/$v-stack.txt"
    fi
done
cmp "$bin/base/wire" "$bin/patched/wire"
python3 - "$bin" "$out" <<'PY'
import hashlib, sys, pathlib
out=pathlib.Path(sys.argv[2])
data=(pathlib.Path(sys.argv[1])/'patched/wire').read_bytes()
report=f'Both outputs match, {len(data)} bytes with length framing and final NULs\nSHA-256 {hashlib.sha256(data).hexdigest()}\n'
print(report,end='')
(out/'comparison.txt').write_text(report)
PY
