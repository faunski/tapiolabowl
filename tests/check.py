"""After python build.py, run python tests/check.py [-j 3] [1 15 23 ...].

Requires Node, Python Playwright, and Chrome (set CHROME to its executable).
Run browser suites in separate processes so each has an isolated test server.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import os
from pathlib import Path
import re
import subprocess
import sys

HERE = Path(__file__).resolve().parent
OUT = HERE / 'out'


def passed(code, output):
    # Some older suites report page/console errors but still exit with code 0.
    reports = [line.strip() for line in output.splitlines() if line.startswith('ERRORS')]
    if code or any(line != 'ERRORS []' for line in reports):
        return False
    return bool(reports or re.search(r'^run\d+ (?:PASS|OK):', output, re.M))


def check(script):
    command = 'node' if script.suffix == '.mjs' else sys.executable
    log = OUT / (script.stem + '.log')
    try:
        result = subprocess.run(
            [command, str(script)], cwd=HERE, stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT, encoding='utf8', errors='replace',
            env={**os.environ, 'PYTHONUTF8': '1', 'PYTHONIOENCODING': 'utf8'},
            timeout=360,
        )
        output = result.stdout
        ok = passed(result.returncode, output)
    except (OSError, subprocess.TimeoutExpired) as exc:
        output = str(exc)
        ok = False
    log.write_text(output, encoding='utf8')
    print(f'{script.name} passed' if ok else f'{script.name} failed, see {log}', flush=True)
    return ok


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('-j', '--jobs', type=int, default=3)
    parser.add_argument('suites', type=int, nargs='*', help='Browser suite numbers, 1 means run.py')
    args = parser.parse_args()
    if args.jobs < 1:
        parser.error('Jobs must be positive')
    if sys.flags.optimize or os.environ.get('PYTHONOPTIMIZE'):
        parser.error('Run with Python assertions enabled')
    suites = {int(m[1] or 1): p for p in HERE.glob('run*.py')
              if (m := re.fullmatch(r'run(\d*)\.py', p.name))}
    missing = set(args.suites) - suites.keys()
    if missing:
        parser.error(f'Unknown suite numbers {sorted(missing)}')
    OUT.mkdir(exist_ok=True)
    scripts = [suites[n] for n in sorted(set(args.suites) or suites)]
    scripts.append(HERE / 'worker-test.mjs')
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        results = list(pool.map(check, scripts))
    print(f'{sum(results)}/{len(results)} passed')
    return 0 if all(results) else 1


if __name__ == '__main__':
    sys.exit(main())
