"""Compile just the ring buffer caller, using the packaged fmt headers."""
from pathlib import Path
import os
import subprocess
import sys

src, build = map(Path, sys.argv[1:3])
fixture = Path(__file__).with_name('ring.cpp')
program = build / 'ring'
subprocess.run([os.environ.get('CXX','c++'), '-std=c++17', '-O2', '-pthread',
                '-I', src/'include', fixture, '-o', program], check=True)
subprocess.run([program], check=True)
