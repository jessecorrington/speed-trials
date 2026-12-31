"""Compile JSON-C without installing it. Build an independent API caller."""
from pathlib import Path
import os
import subprocess
import sys

src, build = map(Path, sys.argv[1:3])
fixture = Path(__file__).with_name('pointer.c')
subprocess.run(['cmake', '-S', src, '-B', build, '-DCMAKE_BUILD_TYPE=Release',
                '-DBUILD_SHARED_LIBS=OFF', '-DBUILD_STATIC_LIBS=ON', '-DBUILD_TESTING=OFF',
                '-DDISABLE_WERROR=ON'], check=True)
subprocess.run(['cmake', '--build', build, '--target', 'json-c', '--parallel', '2'], check=True)
program = build / 'pointer'
subprocess.run([os.environ.get('CC','cc'), '-O2', '-I', build, '-I', src, fixture,
                build/'libjson-c.a', '-lm', '-o', program], check=True)
subprocess.run([program], check=True)
