#!/usr/bin/python3
"""DreamHost game accounts and history only. Live rooms belong to LOM Server."""
import fcntl, json, os, subprocess, sys
from pathlib import Path

os.umask(0o077)
base = Path('/home/tanis_perez/.myria-accounts')
def fail(status):
    print('Status: %s\nContent-Type: application/json\nCache-Control: no-store\n' % status)
    print('{"error":"Game account request unavailable."}')
    sys.exit()

def handle():
    env = os.environ
    origin = 'https://' + env.get('HTTP_HOST', '')
    path = env.get('PATH_INFO','')
    method = env.get('REQUEST_METHOD')
    if origin not in ('https://tanisperez.com','https://lom.tanisperez.com') or path not in ('/session','/account','/accounts','/history','/logout','/history-sync'):
        fail('404 Not Found')
    if method not in ('GET','POST'):
        fail('405 Method Not Allowed')
    headers = {'cookie':env.get('HTTP_COOKIE',''),'origin':env.get('HTTP_ORIGIN',''),'content-type':env.get('CONTENT_TYPE','')}
    bearer=env.get('HTTP_X_LOM_HISTORY_KEY','')
    upload=path=='/history-sync' and method=='POST' and bearer.startswith('lom1.') and len(bearer)<=220
    if upload:
        headers['x-lom-history-key']=bearer
    if method=='POST' and ((headers['origin']!=origin and not upload) or headers['content-type'].split(';')[0]!='application/json'):
        fail('403 Forbidden')
    length=int(env.get('CONTENT_LENGTH') or 0)
    if not 0<=length<=(8388608 if path in ('/history','/history-sync') else 16384):
        fail('413 Request Entity Too Large')
    packet=dict(method=method,path=path,query=env.get('QUERY_STRING',''),headers=headers,address=env.get('REMOTE_ADDR'),body=sys.stdin.buffer.read(length).decode())
    with (base/'request.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX if method=='POST' else fcntl.LOCK_SH)
        config=json.loads((base/'data/config.json').read_text())
        result=subprocess.run(['/usr/bin/node',str(base/'current/online-entry.mjs')],input=json.dumps(packet),text=True,capture_output=True,check=True,timeout=10,
            env={'MYRIA_ORIGIN':origin,'MYRIA_DATA_DIR':str(base/'data'),'MYRIA_CREATORS':config['creators'],'MYRIA_DEVELOPERS':config['developers']})
    reply=json.loads(result.stdout)
    print('Status:',reply['status'])
    for name,value in reply['headers'].items():
        for v in value if isinstance(value,list) else [value]:
            if name=='Set-Cookie' and not v.startswith('myria_session='):continue
            print(name+': '+str(v))
    print()
    print(reply['body'],end='')
try:
    handle()
except Exception as error:
    print(type(error).__name__,file=sys.stderr)
    fail('503 Service Unavailable')
