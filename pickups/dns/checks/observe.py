"""Add a deterministic counter to a disposable, untracked source export."""
from pathlib import Path
import os
import shutil
import subprocess
import sys

src, build = map(Path, sys.argv[1:3])
path = src / 'serve_mux.go'
if path.resolve() != path:
    raise SystemExit("unexpected path link")
text = path.read_text()
header = '// update calls f with a copy'
anchor = '\tm := maps.Clone(z[c])'
if (src / '.git').exists() or text.count(header) != 1 or text.count(anchor) != 1:
    raise SystemExit("expected an untracked scratch copy with a single reviewed call site")
text = text.replace(header, 'var SpeedTrialsEntries, SpeedTrialsUpdates atomic.Int64\n\n' + header)
path.write_text(text.replace(anchor, anchor + '\n\tSpeedTrialsEntries.Add(int64(len(z[c])))\n\tSpeedTrialsUpdates.Add(1)'))
destination = src / './cmd/atomdns/atom' / 'speed_trials_count_test.go'
if destination.exists() or destination.resolve() != destination:
    raise SystemExit("a test with the probe name already exists")
shutil.copyfile(Path(__file__).with_name('startup.go'), destination)
subprocess.run(['go', 'test', '-mod=readonly', '-count=1', '-v',
                '-run', '^TestSpeedTrialsStartup$', './cmd/atomdns/atom'],
               cwd=src, env=dict(os.environ, GOWORK='off'), check=True)
