"""Add a single test-only span counter to an exported scratch tree."""
from pathlib import Path
import os
import subprocess
import sys

src, build = map(Path, sys.argv[1:3])
fixture = Path(__file__).with_name('search.c')
path = src / 'buffer.c'
if (src / '.git').exists() or path.is_symlink():
    raise SystemExit("expected a disposable source export")
text = path.read_text()
a = text.index('struct evbuffer_ptr\nevbuffer_search_range(')
b = text.index('\nint\nevbuffer_peek(', a)
body = text[a:b]
if body.count('memchr(') != 1:
    raise SystemExit("search changed, review instrumentation")
counter = """size_t observed_span;
static const void *observed_find(const void *ptr, int ch, size_t span)
{
    observed_span += span;
    return memchr(ptr, ch, span);
}

"""
path.write_text(text[:a] + counter + body.replace('memchr(', 'observed_find(') + text[b:])
subprocess.run(['cmake', '-S', src, '-B', build, '-DCMAKE_BUILD_TYPE=Release',
                '-DEVENT__LIBRARY_TYPE=STATIC', '-DEVENT__DISABLE_OPENSSL=ON',
                '-DEVENT__DISABLE_MBEDTLS=ON', '-DEVENT__DISABLE_SAMPLES=ON',
                '-DEVENT__DISABLE_BENCHMARK=ON', '-DEVENT__DISABLE_TESTS=ON'], check=True)
subprocess.run(['cmake', '--build', build, '--target', 'event_core_static', '--parallel', '2'], check=True)
program = build / 'search'
subprocess.run([os.environ.get('CC','cc'), '-O2', '-std=c99', '-I', build/'include',
                '-I', src/'include', fixture, build/'lib/libevent_core.a', '-pthread', '-o', program], check=True)
subprocess.run([program], check=True)
