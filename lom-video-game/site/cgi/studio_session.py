"""Share Studio's Django session with the other /lom pages."""

import os

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'team_studio.settings')

from django.conf import settings
from django.contrib.sessions.middleware import SessionMiddleware

LEGACY_COOKIE = 'lom_team_session'
SHARED_COOKIE = 'lom_studio_account'
SHARED_PATH = '/lom/'


def configure():
    settings.SESSION_COOKIE_NAME = SHARED_COOKIE
    settings.SESSION_COOKIE_PATH = SHARED_PATH


class SharedSessionMiddleware(SessionMiddleware):
    def process_request(self, request):
        request.legacy_studio_session = (
            SHARED_COOKIE not in request.COOKIES and LEGACY_COOKIE in request.COOKIES
        )
        if request.legacy_studio_session:
            request.COOKIES[SHARED_COOKIE] = request.COOKIES[LEGACY_COOKIE]
        super().process_request(request)

    def process_response(self, request, response):
        if request.legacy_studio_session and request.user.is_authenticated:
            request.session.modified = True
        response = super().process_response(request, response)
        if SHARED_COOKIE in response.cookies:
            response.delete_cookie(LEGACY_COOKIE, path=settings.BASE_PATH + '/', samesite='Lax')
            response.delete_cookie('myria_session', path=SHARED_PATH, samesite='Strict')
            for name in (LEGACY_COOKIE, 'myria_session'):
                response.cookies[name]['secure'] = True
                response.cookies[name]['httponly'] = True
        return response


def run_studio():
    configure()
    settings.MIDDLEWARE = [
        'studio_session.SharedSessionMiddleware'
        if middleware == 'django.contrib.sessions.middleware.SessionMiddleware' else middleware
        for middleware in settings.MIDDLEWARE
    ]
    from team_studio.cgi import main
    main()
