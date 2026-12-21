#!/bin/sh
# Inputs are independent, clean trees. Everything generated goes into $3.
set -eu
lab=$(CDPATH='' cd "$(dirname "$0")" && pwd)
base=$1
new=$2
dest=$3
mode=${4:-release}
CC=${CC:-cc}
mkdir -p "$dest"
for side in base patched; do
    d=$base
    defs=""
    if [ "$side" = patched ]; then d=$new; defs="-DCHECK_LIMITS"; fi
    mkdir -p "$dest/$side"
    flags="-O3 -DNDEBUG -fstack-usage"
    if [ "$mode" = sanitize ]; then flags="-O1 -g -fno-omit-frame-pointer -fsanitize=address,undefined -fno-sanitize-recover=all"; fi
    if [ "$mode" = portable ]; then flags="-O3"; fi
    for f in alloc net hiredis sds async read sockcompat; do
        $CC -std=gnu11 $flags -I"$d" -c "$d/$f.c" -o "$dest/$side/$f.o"
    done
    for suite in upstream format; do
        $CC -std=gnu11 $flags -UNDEBUG -I"$d" $defs "$lab/$suite.c" "$dest/$side/"*.o -lm -lpthread -o "$dest/$side/$suite"
    done
    if [ "$mode" = release ] && [ -f "$lab/live.c" ]; then
        $CC -std=gnu11 $flags -I"$d" "$lab/live.c" "$dest/$side/"*.o -lm -lpthread -o "$dest/$side/live"
    fi
done
