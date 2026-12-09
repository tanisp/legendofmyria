#!/usr/bin/python3
"""Relay the canonical game page to the configured LOM Server."""
import base64
import hashlib
import hmac
import http.client
import json
import os
from pathlib import Path
import re
from http import HTTPStatus
from http.cookies import SimpleCookie, CookieError
import sys
import time
from uuid import uuid4

PREFIX = '/lom/game/lom-host/api/online'
ORIGIN = 'https://tanisperez.com'
ROOM_PATH = re.compile(r'/rooms/[A-Za-z0-9_-]{12}(?:/(?:join|hero|unready|start|leave|close|action|ping|hover|energy-preference|relic-preference))?')
COOKIE_NAMES = {'myria_session': 'lom_host_session', 'myria_guest': 'lom_host_guest'}
TOKEN = re.compile(r'[A-Za-z0-9_-]{30,80}')
UPSTREAM_CONFIG = Path.home() / '.myria-online' / 'lom-host-relay'
LOGIN_KEY = Path.home() / '.myria-online' / 'lom-website-login-key'


def emit(status, body=b'', cookies=(), build=''):
    out = sys.stdout.buffer
    out.write(f'Status: {status} {HTTPStatus(status).phrase}\r\n'.encode('ascii'))
    out.write(b'Content-Type: application/json\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\n')
    if re.fullmatch(r'Beta v[0-9]+', build):
        out.write(('X-Myria-Build: ' + build + '\r\n').encode('ascii'))
    for cookie in cookies:
        out.write(('Set-Cookie: ' + cookie + '\r\n').encode('ascii'))
    out.write(b'\r\n' + body)


def fail(status, error):
    return emit(status, json.dumps({'error': error}).encode())


def safe_cookies(header):
    parsed = SimpleCookie()
    try:
        parsed.load(header)
    except CookieError:
        return parsed
    return parsed


def website_sign_in(body):
    try:
        request = json.loads(body)
    except (ValueError, UnicodeError):
        return None
    if not isinstance(request, dict) or request.get('mode') != 'login' or not LOGIN_KEY.is_file():
        return None
    link = http.client.HTTPSConnection('tanisperez.com', timeout=5)
    try:
        link.request('POST', '/lom/game/api/online/session', body,
                     {'Origin': ORIGIN, 'Content-Type': 'application/json', 'Accept': 'application/json'})
        response = link.getresponse()
        if response.status >= 500:
            raise OSError('Website login temporarily unavailable.')
        if response.status != 200 or 'application/json' not in response.getheader('content-type', ''):
            return None
        user = json.loads(response.read(65536)).get('user')
        if not isinstance(user, dict) or not isinstance(user.get('name'), str):
            return None
        data = {'aud': ORIGIN, 'realm': 'studio' if user.get('studio') else 'player',
                'name': user['name'], 'displayName': (user.get('displayName') or '')[:150],
                'expires': int(time.time() * 1000) + 30000, 'nonce': uuid4().hex}
        ticket = base64.urlsafe_b64encode(json.dumps(data, separators=(',', ':')).encode()).decode().rstrip('=')
        signature = hmac.new(bytes.fromhex(LOGIN_KEY.read_text().strip()), ticket.encode(), hashlib.sha256).hexdigest()
        return json.dumps({'ticket': ticket, 'signature': signature}).encode()
    finally:
        link.close()


def main():
    uri, _, query = os.environ.get('REQUEST_URI', '').partition('?')
    route = uri[len(PREFIX):] if uri.startswith(PREFIX + '/') else ''
    if not (ROOM_PATH.fullmatch(route) or route in {'/session', '/logout', '/history', '/rooms'}):
        return fail(404, 'That game route is unavailable.')
    method = os.environ.get('REQUEST_METHOD')
    if method not in {'GET', 'POST'}:
        return fail(405, 'That method is unavailable.')
    if len(query) > 8192 or any(ord(char) < 33 or ord(char) > 126 for char in query):
        return fail(400, 'Invalid game query.')
    has_body = method == 'POST'
    if has_body and os.environ.get('HTTP_ORIGIN') != ORIGIN:
        return fail(403, 'Open the game on tanisperez.com.')
    if has_body and os.environ.get('CONTENT_TYPE', '').split(';')[0] != 'application/json':
        return fail(415, 'Send a JSON request.')
    size = int(os.environ.get('CONTENT_LENGTH') or 0)
    if not 0 <= size <= (8 * 1024 * 1024 if route == '/history' else 16384):
        return fail(413, 'That request is too large.')
    body = sys.stdin.buffer.read(size) if has_body else None
    host = UPSTREAM_CONFIG.read_text().strip()
    if not re.fullmatch(r'[a-z0-9]{8,32}\.app\.lhr\.life', host):
        raise ValueError('Invalid configured LOM host.')
    headers = {'Accept': 'application/json', 'Cache-Control': 'no-store'}
    if has_body:
        headers.update({'Content-Type': 'application/json', 'Origin': ORIGIN})
    browser_cookies = safe_cookies(os.environ.get('HTTP_COOKIE', ''))
    translated = []
    for upstream, browser in COOKIE_NAMES.items():
        value = browser_cookies.get(browser)
        if value and TOKEN.fullmatch(value.value):
            translated.append(upstream + '=' + value.value)
    if translated:
        headers['Cookie'] = '; '.join(translated)
    if has_body and route == '/session':
        grant = website_sign_in(body)
        if grant is not None:
            route, body = '/website-session', grant
    link = http.client.HTTPSConnection(host, timeout=10)
    try:
        link.request(method, '/lom/game/api/online' + route + ('?' + query if query else ''), body, headers)
        reply = link.getresponse()
        build = reply.getheader('X-Myria-Build', '')
        if reply.status == 204:
            return emit(204, build=build)
        if not 200 <= reply.status < 300 and not 400 <= reply.status <= 599:
            return fail(502, 'LOM Server returned an unexpected response.')
        if 'application/json' not in reply.getheader('content-type', ''):
            return fail(503, 'The host is offline. Try again once their LOM Server connects.')
        data = reply.read(16 * 1024 * 1024 + 1)
        if len(data) > 16 * 1024 * 1024:
            return fail(502, 'The host response was too large.')
        cookies = []
        for name, raw in reply.getheaders():
            if name.lower() != 'set-cookie':
                continue
            for key, value in safe_cookies(raw).items():
                if key not in COOKIE_NAMES or (value.value and not TOKEN.fullmatch(value.value)):
                    continue
                seconds = value['max-age'] or '0'
                if not re.fullmatch(r'\d{1,8}', seconds):
                    continue
                cookies.append(COOKIE_NAMES[key] + '=' + value.value +
                               '; Path=/lom/game/lom-host/; HttpOnly; Secure; SameSite=Strict; Max-Age=' + seconds)
        return emit(reply.status, data, cookies, build)
    finally:
        link.close()


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, http.client.HTTPException):
        fail(503, 'LOM Server could not be reached. Try again shortly.')
