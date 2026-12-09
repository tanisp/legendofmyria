#!/usr/bin/python3
"""Run one Myria room request under Apache CGI."""
import fcntl
import base64
import hashlib
import hmac
import http
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import uuid

os.umask(0o077)
private = Path('/home/tanis_perez/.myria-online')
public_path = '/lom/game/api/online/'
origin = 'https://tanisperez.com'
studio = Path('/home/tanis_perez/lom-studio')
allowed = re.compile(r'^(?:session|studio-exchange|logout|history|accounts?|rooms(?:/[\w-]{12}(?:/(?:join|hero|unready|start|leave|close|action|ping|hover|energy-preference|relic-preference))?)?)$', re.ASCII)


def emit(status, headers, body):
    print(f'Status: {status} {http.HTTPStatus(status).phrase}')
    for name, value in headers.items():
        for item in value if isinstance(value, list) else [value]:
            print(f'{name}: {item}')
    print()
    print(body, end='')


def error(status, message):
    emit(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'},
         json.dumps({'error': message}))

def encode_url(value):
    return base64.urlsafe_b64encode(value).decode('ascii').rstrip('=')


def studio_exchange(packet, config):
    if packet['method'] != 'POST':
        return error(405, 'That method is unavailable.')
    identity = packet.get('studio', {}).get('identity')
    if not identity:
        return error(401, 'Sign in to Studio first.')
    key = config.get('studioExchangeKey', '')
    audience = config.get('studioExchangeAudience')
    if not isinstance(key, str) or len(key) < 32 or not isinstance(audience, str) or not audience.startswith('https://'):
        return error(503, 'Studio online sign-in is unavailable.')
    claims = {'aud': audience, 'exp': int(time.time() * 1000) + 45000, 'jti': str(uuid.uuid4()), 'identity': identity}
    body = encode_url(json.dumps(claims, separators=(',', ':')).encode())
    signature = encode_url(hmac.new(key.encode(), body.encode('ascii'), hashlib.sha256).digest())
    return emit(200, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'},
                json.dumps({'ticket': body + '.' + signature}))


def handle():
    path, _, query = os.environ.get('REQUEST_URI', '').partition('?')
    if not path.startswith(public_path) or not allowed.fullmatch(path[len(public_path):]):
        return error(404, 'Room endpoint not found.')
    length = int(os.environ.get('CONTENT_LENGTH') or 0)
    limit = 8 * 1024 * 1024 if path == public_path + 'history' else 16384
    if not 0 <= length <= limit:
        return error(413, 'That request is too large.')
    headers = {
        'content-type': os.environ.get('CONTENT_TYPE', ''),
        'cookie': os.environ.get('HTTP_COOKIE', ''),
        'origin': os.environ.get('HTTP_ORIGIN', ''),
    }
    packet = {
        'method': os.environ.get('REQUEST_METHOD'),
        'path': '/' + path[len(public_path):],
        'query': query,
        'headers': headers,
        'address': os.environ.get('REMOTE_ADDR'),
        'body': sys.stdin.buffer.read(length).decode('utf-8'),
    }
    if packet['method'] == 'POST' and headers['origin'] != origin:
        return error(403, 'This request must come from the Legend of Myria website.')
    if packet['method'] == 'POST' and headers['content-type'].split(';')[0] != 'application/json':
        return error(415, 'Use JSON for this request.')
    with (private / 'request.lock').open('a') as lock:
        mode = fcntl.LOCK_SH if packet['method'] == 'GET' else fcntl.LOCK_EX
        fcntl.flock(lock, mode)
        if 'lom_studio_account=' in headers['cookie'] or (packet['method'] == 'POST' and packet['path'] == '/session'):
            if packet['method'] == 'POST' and packet['path'] == '/accounts':
                store = private / 'data/rooms.json'
                if store.is_file():
                    packet['playerNames'] = list(json.loads(store.read_text()).get('users', {}))
            result = subprocess.run(
                [str(studio / '.venv/bin/python'), str(private / 'current/studio-auth.py')],
                input=json.dumps({**packet, 'body': ''} if packet['path'] == '/history' else packet),
                text=True, capture_output=True, check=True, timeout=15,
                env={'MYRIA_STUDIO_ROOT': str(studio), 'MYRIA_STUDIO_DATA': str(studio / '.team-data')}
            )
            packet['studio'] = json.loads(result.stdout)
        config = json.loads((private / 'config.json').read_text())
        if packet['path'] == '/studio-exchange':
            return studio_exchange(packet, config)
        result = subprocess.run(
            ['/usr/bin/node', str(private / 'current/online-entry.mjs')],
            input=json.dumps(packet), text=True, capture_output=True, check=True, timeout=8,
            env={'MYRIA_ORIGIN': origin, 'MYRIA_DATA_DIR': str(private / 'data'),
                 'MYRIA_DEVELOPERS': config.get('developers', ''), 'MYRIA_CREATORS': config.get('creators', '')}
        )
    reply = json.loads(result.stdout)
    emit(reply['status'], reply['headers'], reply['body'])


try:
    handle()
except (ValueError, OSError, subprocess.SubprocessError) as problem:
    print(f'Myria online CGI: {type(problem).__name__}', file=sys.stderr)
    error(503, 'The room service is temporarily unavailable.')
