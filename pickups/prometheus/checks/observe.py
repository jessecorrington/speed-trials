"""Add a deterministic counter to a disposable, untracked source export."""
from pathlib import Path
import os
import shutil
import subprocess
import sys

src, build = map(Path, sys.argv[1:3])
path = src / 'prometheus/vec.go'
if path.resolve() != path:
    raise SystemExit("unexpected path link")
text = path.read_text()
header = '// indexOf searches'
anchor = 'func indexOf(target string, items []string) (int, bool) {'
if (src / '.git').exists() or text.count(header) != 1 or text.count(anchor) != 1:
    raise SystemExit("expected an untracked scratch copy with a single reviewed call site")
text = text.replace('import (', 'import (\n\tstcounter "sync/atomic"', 1)
text = text.replace(header, 'var speedTrialsLookups stcounter.Int64\n\n' + header)
path.write_text(text.replace(anchor, anchor + '\n\tspeedTrialsLookups.Add(1)'))
destination = src / './prometheus' / 'speed_trials_count_test.go'
if destination.exists() or destination.resolve() != destination:
    raise SystemExit("a test with the probe name already exists")
shutil.copyfile(Path(__file__).with_name('values.go'), destination)
subprocess.run(['go', 'test', '-mod=readonly', '-count=1', '-v',
                '-run', '^TestSpeedTrialsPartialDelete$', './prometheus'],
               cwd=src, env=dict(os.environ, GOWORK='off'), check=True)
