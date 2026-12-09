#!/usr/bin/env python3
"""Follow localhost.run address changes for a website relay."""
import argparse
import importlib.util
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time
import urllib.request

parser = argparse.ArgumentParser()
parser.add_argument('--events', type=Path, required=True)
parser.add_argument('--data-dir', type=Path, required=True)
parser.add_argument('--hosting-config', type=Path, required=True)
args = parser.parse_args()
spec = importlib.util.spec_from_file_location('hosting', args.hosting_config)
hosting = importlib.util.module_from_spec(spec)
spec.loader.exec_module(hosting)
allowed = re.compile(r'[a-z0-9]{8,32}\.app\.lhr\.life')
ssh = ['ssh', '-o', 'ControlPath=none', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=8',
       *hosting.access.OPTIONS, hosting.access.TARGET, 'python3 -']


def latest():
    selected = None
    for line in args.events.read_text(errors='replace').splitlines():
        if line.startswith('{'):
            try:
                item = json.loads(line)
            except ValueError:
                continue  # SSH may still be writing the current line.
            host = item.get('subject', '')
            if item.get('type') == 'run.localhost.tunnel.registered' and allowed.fullmatch(host):
                selected = host
    return selected


def publish(host):
    with tempfile.NamedTemporaryFile(mode='w', dir=args.data_dir, delete=False) as output:
        output.write(host + '\n')
    os.replace(output.name, args.data_dir / 'website-relay-host')
    with urllib.request.urlopen('https://' + host + '/lom/game/healthz', timeout=6) as response:
        if json.load(response).get('status') != 'ready':
            raise ValueError('LOM Server is not ready on the new tunnel.')
    script = 'HOST='+repr(host)+'''
import os,re,tempfile
from pathlib import Path
folder=Path.home()/'.myria-online'
target=folder/'lom-host-relay'
assert target.is_file() and not target.is_symlink()
assert re.fullmatch(r'[a-z0-9]{8,32}\.app\.lhr\.life',HOST)
with tempfile.NamedTemporaryFile(mode='w', dir=folder, delete=False) as new:
    new.write(HOST+chr(10))
os.replace(new.name,target)
'''
    result = subprocess.run(ssh, input=script, text=True, capture_output=True, timeout=15)
    if result.returncode:
        raise OSError('Could not update the website relay.')
    print('Website relay updated for the new tunnel.', flush=True)


if __name__ == '__main__':
    current = None
    while True:
        try:
            host = latest()
            if host and host != current:
                publish(host)
                current = host
        except (OSError, ValueError, subprocess.SubprocessError):
            # Wait for DNS and the game process rather than publishing an unavailable tunnel.
            pass
        time.sleep(5)
