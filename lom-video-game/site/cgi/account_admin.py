"""Studio account operations for the shared Myria settings dialog."""
import hashlib
from datetime import timedelta

from django.contrib.auth import get_user_model, update_session_auth_hash
from django.contrib.sessions.models import Session
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone

from team_studio import services
from team_studio.models import LoginThrottle, UserPreference
from team_studio.views import user_fields

User = get_user_model()
CREATOR_GROUP = 'Creator'


class AccountError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def studio_directory():
    creators = set(User.objects.filter(groups__name=CREATOR_GROUP).values_list('pk', flat=True))
    return [
        {'id': user.pk, 'kind': 'studio', 'username': user.username,
         'displayName': user.first_name, 'active': user.is_active,
         'creator': user.pk in creators, 'developer': user.is_superuser}
        for user in User.objects.order_by('username')
    ]


def display_name(value):
    if not isinstance(value, str) or len(value.strip()) > 100:
        raise AccountError(400, 'Use a display name of up to 100 characters.')
    return value.strip()


def new_password(value):
    if not isinstance(value, str) or not 10 <= len(value) <= 128:
        raise AccountError(400, 'Use a password of 10–128 characters.')
    return value


def require_password(request, password):
    if not isinstance(password, str) or not 1 <= len(password) <= 1024:
        raise AccountError(403, 'Enter your current password to confirm.')
    key = hashlib.sha256(
        ('myria-account:' + str(request.user.pk) + ':' + request.META.get('REMOTE_ADDR', '')).encode()
    ).hexdigest()
    now = timezone.now()
    with services.WRITE_LOCK, transaction.atomic():
        attempt, _ = LoginThrottle.objects.get_or_create(pk=key, defaults={'window_start': now})
        if now - attempt.window_start > timedelta(minutes=15):
            attempt.failures, attempt.window_start = 0, now
        if attempt.failures >= 5:
            raise AccountError(429, 'Too many attempts. Try again in 15 minutes.')
        valid = request.user.check_password(password)
        if valid:
            attempt.delete()
        else:
            attempt.failures += 1
            attempt.save()
    if not valid:
        raise AccountError(403, 'Your current password is incorrect.')


def update_profile(request, payload):
    name = display_name(payload.get('displayName'))
    password = payload.get('password')
    if password:
        new_password(password)
        require_password(request, payload.get('currentPassword'))
    with services.WRITE_LOCK, transaction.atomic():
        user = request.user
        user.first_name = name
        fields = ['first_name']
        if password:
            user.set_password(password)
            fields.append('password')
        user.save(update_fields=fields)
        if password:
            update_session_auth_hash(request, user)
    return JsonResponse({'ok': True})


def manage_studio(request, payload, player_names):
    action = payload.get('action')
    require_password(request, payload.get('currentPassword'))
    with services.WRITE_LOCK, transaction.atomic():
        if action == 'create':
            username = payload.get('username')
            if not isinstance(username, str) or username.strip().lower() in player_names:
                raise AccountError(409, 'That username is unavailable.')
            password = new_password(payload.get('password'))
            name = display_name(payload.get('displayName'))
            user, _, color = user_fields({
                'username': username, 'name': name or username,
                'password': password, 'passwordConfirm': password,
            })
            user.set_password(password)
            user.save()
            UserPreference.objects.create(user=user, accent_color=color)
            services.personal_workspace(user)
            return
        if type(payload.get('id')) is not int:
            raise AccountError(404, 'That Studio account could not be found.')
        user = User.objects.filter(pk=payload['id']).first()
        if user is None:
            raise AccountError(404, 'That Studio account could not be found.')
        own = user.pk == request.user.pk
        if action == 'update':
            user.first_name = display_name(payload.get('displayName'))
            fields = ['first_name']
            if payload.get('password'):
                if own:
                    raise AccountError(400, 'Use your own Account Settings to change your password.')
                user.set_password(new_password(payload['password']))
                fields.append('password')
            user.save(update_fields=fields)
        elif action in ('delete', 'restore'):
            if own:
                raise AccountError(409, 'You cannot delete your own account.')
            user.is_active = action == 'restore'
            user.save(update_fields=['is_active'])
            if not user.is_active:
                sessions = Session.objects.filter(expire_date__gte=timezone.now())
                keys = [session.pk for session in sessions.iterator()
                        if session.get_decoded().get('_auth_user_id') == str(user.pk)]
                Session.objects.filter(pk__in=keys).delete()
        else:
            raise AccountError(400, 'Choose an available account action.')
