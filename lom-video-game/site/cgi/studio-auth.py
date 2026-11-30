"""Called by the private room CGI to validate or open a Studio session."""
import json
import os
import re
import sys

studio = os.environ['MYRIA_STUDIO_ROOT']
sys.path.insert(0, studio)
os.environ.update(
    LOM_STUDIO_ROOT=studio,
    LOM_TEAM_DATA=os.environ['MYRIA_STUDIO_DATA'],
    LOM_BASE_PATH='/lom/studio',
    LOM_PUBLIC_ORIGIN='https://tanisperez.com',
)
from studio_session import SHARED_COOKIE, configure

configure()
import django

django.setup()
from django.contrib.auth import get_user, get_user_model
from django.contrib.sessions.middleware import SessionMiddleware
from django.test import RequestFactory
from team_studio.views import sign_in, sign_out


def auth(packet):
    method, path = packet['method'], packet['path']
    headers = packet['headers']
    incoming = RequestFactory().generic(
        method, '/api/auth/login' if path == '/session' else '/api/auth/logout',
        data=packet['body'].encode('utf-8'),
        content_type=headers['content-type'],
        secure=True, HTTP_COOKIE=headers['cookie'], REMOTE_ADDR=packet['address'] or ''
    )
    middleware = SessionMiddleware(lambda request: None)
    middleware.process_request(incoming)
    incoming.user = get_user(incoming)
    response = None
    status = None
    if method == 'POST' and path == '/session':
        try:
            data = json.loads(packet['body'])
        except ValueError:
            return {}
        if not isinstance(data, dict):
            return {}
        username = data.get('username')
        if not isinstance(username, str):
            return {}
        username = username.strip().lower()
        if not re.fullmatch(r'[a-z0-9._-]{1,100}', username):
            return {}
        exists = get_user_model().objects.filter(username__iexact=username).exists()
        if not exists:
            if incoming.user.is_authenticated:
                return {'status': 409, 'error': 'Sign out before switching accounts.'}
            return {}
        if data.get('mode') == 'register':
            return {'status': 409, 'error': 'That username is unavailable.'}
        response = sign_in(incoming)
        status = response.status_code
    elif method == 'POST' and path == '/logout' and incoming.user.is_authenticated:
        response = sign_out(incoming)
        status = response.status_code
        incoming.user = get_user(incoming)
    identity = None
    if incoming.user.is_authenticated:
        identity = {
            'id': incoming.user.pk,
            'name': incoming.user.username,
            'developer': incoming.user.is_superuser,
        }
    result = {'identity': identity}
    if response is not None:
        middleware.process_response(incoming, response)
        if SHARED_COOKIE in response.cookies:
            result['cookie'] = response.cookies[SHARED_COOKIE].OutputString()
        if status and status != 200:
            result.update(status=status, error=json.loads(response.content)['error'])
        elif status == 200:
            result['signedIn' if path == '/session' else 'signedOut'] = True
    return result


print(json.dumps(auth(json.load(sys.stdin))))
