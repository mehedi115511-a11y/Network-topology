import socket,os,json,time,sqlite3,secrets,threading,subprocess,re,ssl,urllib.request,ipaddress
from pathlib import Path
from sources import collect
from concurrent.futures import ThreadPoolExecutor
from flask import Flask,request,session,abort,send_from_directory
from werkzeug.security import generate_password_hash,check_password_hash
E=os.environ
base=Path(E['DATA'])
from cryptography.fernet import Fernet
keyfile=base/'router.key'
if not keyfile.exists():
 with keyfile.open('xb') as f:
  os.fchmod(f.fileno(),0o600)
  f.write(Fernet.generate_key())
cipher=Fernet(keyfile.read_bytes())
wake=threading.Event()
def decode(s):
 return json.loads(cipher.decrypt(s['routerVault'].encode())) if s.get('routerVault') else {}
keys=('WA_ID','WA_TOKEN','WA_TEMPLATE','WA_LANG','WA_VERSION','UISP_TOKEN','ZABBIX_TOKEN')
vault=base/'credentials.json'
if vault.exists():E.update(json.loads(vault.read_text()))
app=Flask(__name__,static_folder=None)
app.config.update(SESSION_COOKIE_NAME='lv_master',SECRET_KEY=E['KEY'],SESSION_COOKIE_SECURE=True,SESSION_COOKIE_SAMESITE='Strict',MAX_CONTENT_LENGTH=2000000,PERMANENT_SESSION_LIFETIME=28800)
lock=threading.RLock()
db=sqlite3.connect(base/'network.db',check_same_thread=False)
db.execute('create table if not exists state(id integer primary key, body text)')
version=[time.time_ns()//1000000]
snap={}
quick={}
probes=threading.BoundedSemaphore(3)
def invalidate():
 version[0]+=1
 snap.clear()
def store(s):
 with db:
  db.execute('insert or replace into state values(1,?)',(json.dumps(s),))
 invalidate()
def read():
 return json.loads(db.execute('select body from state').fetchone()[0])
if not db.execute('select count(*) from state').fetchone()[0]:
 store(dict(devices=[],users=[],rev=0,links={},admin=generate_password_hash(E['INITIAL_PASSWORD'])))
@app.get('/')
def home():return send_from_directory('dist','index.html')
@app.get('/<any("app.js","map.css"):asset>')
def asset(asset):return send_from_directory('dist',asset)
@app.after_request
def headers(resp):
 resp.headers.update({'Cache-Control':'no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'})
 return resp
def valid_host(host,router):
 try:
  ip=ipaddress.IPv4Address(host)
  return not (ip.is_loopback or ip.is_link_local or ip.is_multicast or ip.is_unspecified or ip.is_reserved)
 except ValueError:
  return router and len(host)<=253 and '.' in host and not host.split('.')[-1].isdigit() and all(re.fullmatch(r'[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?',x) for x in host.split('.'))
def check(dev):
 seen={}
 pairs=set()
 for d in dev:
  d['ip']=d['ip'].strip().lower()
  if not valid_host(d['ip'],not d['type']):raise ValueError()
  port=d.get('port',0)
  if type(port)!=int or not 0<=port<=65535 or (port and d['type']):raise ValueError()
  if not d['type']:
   pair=(d['ip'],port)
   if pair in pairs:raise ValueError()
   pairs.add(pair)
  assert all(type(d[k])==int for k in ('g','n','parent','type'))
  assert d['n']>0 and d['n'] not in seen and d['type'] in range(4)
  if d['type']:assert seen[d['parent']]==d['g']
  else:assert not d['parent'] and d['g'] not in seen.values()
  seen[d['n']]=d['g']
def validate_mapping(state,devices):
 old={d['n']:d for d in state['devices']}
 roots={d['n']:d for d in devices if not d['type']}
 src=cache.get('UISP',{})
 radios={x['id']:x for x in src.get('records',[]) if x.get('radio') and not src.get('error')}
 assigned={k:d['n'] for d in old.values() for k in d.get('sources',[]) if k.startswith('U:')}
 for d in devices:
  prev=old.get(d['n'])
  if prev:
   if any(d.get(k)!=prev.get(k) for k in ('type','g','parent','sources')):raise ValueError()
   if d['type'] and any(d.get(k)!=prev.get(k) for k in ('ip','name','model')):raise ValueError()
   continue
  keys=d.get('sources',[])
  if not d['type']:
   if keys:raise ValueError()
   continue
  if d['type']!=1 or d['parent'] not in roots or len(keys)!=1 or keys[0] in assigned:raise ValueError()
  x=radios[keys[0]]
  if d['ip']!=x['ip']:raise ValueError()
  d.update(name=x['name'],model=x['model'],signal=None)

def backup():
 with sqlite3.connect(base/('backup-'+str(time.time_ns())+'.db')) as out:db.backup(out)
@app.post('/api/<action>')
def api(action):
 if request.headers.get('X-LinkView')!='1' or not request.is_json:abort(403)
 q=request.json
 with lock:
  s=read()
  owner=s.get('owner','admin')
  if action=='logout':session.clear();return {}
  if action=='login':
   name=q['name']
   h=s['admin'] if name==owner else next((u['hash'] for u in s['users'] if u['name']==name),s['admin'])
   if not check_password_hash(h,q['password']) or (name!=owner and h==s['admin']):abort(401)
   session.clear();session.permanent=True;session['name']=name;session['key']=h[-24:];return {}
  name=session.get('name')
  u=next((u for u in s['users'] if u['name']==name),None)
  admin=name==owner
  if not (admin or u) or session.get('key')!=(s['admin'] if admin else u['hash'])[-24:]:abort(401)
  if action=='probe':
   d=next((x for x in s['devices'] if x['n']==q.get('n')),None)
   if not d or not (admin or d['g'] in u['groups']):abort(403)
   key=(d['n'],d['ip'],d.get('port'))
   recent=quick.get(key)
   if recent and time.time()-recent['at']<15:return dict(recent,cached=True)
   if not probes.acquire(False):return dict(busy=True)
   lock.release()
   try:result=dict(status=ping(d),at=int(time.time()))
   finally:
    lock.acquire()
    probes.release()
   if s['rev']!=read()['rev']:abort(409)
   quick[key]=result
   return result
  if action=='sources' and admin:return dict(cache)
  if action=='state':
   if q.get('version')==version[0]:return dict(unchanged=True)
   if name in snap:return snap[name]
   s['version']=version[0]
   credentials=decode(s) if admin else {}
   s.pop('routerVault',None)
   s['owner']=owner
   source={x['id']:x for v in cache.values() if not v.get('error') for x in v.get('records',[])}
   for d in s['devices']:
    if not d['type']:d['router']=dict(metadata.get(endpoint(d),{}))
    if admin and not d['type'] and credentials.get(endpoint(d)):
     d['loginInfo']={k:credentials[endpoint(d)][k] for k in ('host','port','user')}
     d['loginInfo']['mode']=credentials[endpoint(d)].get('mode','rest')
    d['feeds']=[{k:x[k] for k in ('status','signal','id') if k in x} for key in d.get('sources',[]) if (x:=source.get(key))]
    if not admin:
     if d.pop('port',0):d['ip']='TCP link'
     d.pop('sources',None)
     for f in d['feeds']:f['id']=f['id'][:1]
   if admin:
    for k in ('UISP','ZABBIX'):
     if E.get(k+'_URL'):s['links'].setdefault('Zabbix' if k=='ZABBIX' else k,E[k+'_URL'])

   if not admin:
    snap[name]=dict(version=version[0],checked=s.get("checked"),devices=[d for d in s['devices'] if d['g'] in u['groups']],users=[dict(name=name,groups=u['groups'])],client=True)
    return snap[name]
   for a in s['users']:a.pop('hash')
   s.pop('admin')

   s['repo']=E.get('REPO','')
   s['waReady']=bool(E.get('WA_TOKEN') and E.get('WA_ID'))
   snap[name]=s
   return s
  if not admin:abort(403)
  credentials=decode(s)
  if action=='account':
   if not check_password_hash(s['admin'],q.get('current','')):abort(403)
   new=q.get('name','').strip()
   password=q.get('password','')
   if not re.fullmatch('[a-zA-Z0-9_.@-]{1,48}',new) or any(a['name'].casefold()==new.casefold() for a in s['users']):abort(400)
   if password:
    if not 12<=len(password)<=256:abort(400)
    s['admin']=generate_password_hash(password)
   s['owner']=new
   s['rev']+=1
   store(s);session.clear();return {}
  if action=='routerlogin':
   if not check_password_hash(s['admin'],q.get('current','')):abort(403)
   d=next((x for x in s['devices'] if not x['type'] and x['n']==q.get('n')),None)
   if not d or s['rev']!=q.get('rev'):abort(409)
   k=endpoint(d)
   if q.get('remove'):
    credentials[k]=None
   else:
    host=q.get('host','').lower().strip()
    port=q.get('port')
    user=q.get('user','').strip()
    pw=q.get('password','')
    if not valid_host(host,True) or type(port)!=int or not 1<=port<=65535 or not user or ':' in user or not pw:abort(400)
    from sources import vpn_address
    mode=q.get('mode','rest')
    if mode not in ('ssl','vpn','rest') or (mode=='vpn' and not vpn_address(host)):abort(400)
    credentials[k]=dict(mode=mode,host=host,port=port,user=user,password=pw)
   s['routerVault']=cipher.encrypt(json.dumps(credentials).encode()).decode()
   s['rev']+=1
   store(s);metadata.pop(k,None);wake.set();return {}
  if action=='links':
   urls=q.get('links',{})
   if set(urls)!={'UISP','Zabbix'} or not all(not v or v.startswith('https://') for v in urls.values()):abort(400)
   s.update(links=urls,rev=s['rev']+1);store(s);return {}
  if action=='keys':
   if not check_password_hash(s['admin'],q['password']):abort(403)
   data={k:q.get(k) or E.get(k,'') for k in keys}
   if data['WA_ID'] and not data['WA_ID'].isdigit():abort(400)
   if data['WA_VERSION'] and not re.fullmatch(r'v[0-9]+\.[0-9]+',data['WA_VERSION']):abort(400)
   temp=vault.with_suffix('.tmp')
   temp.write_text(json.dumps(data));temp.chmod(0o600);temp.replace(vault)
   E.update(data);invalidate()
   return {}
  if action=="update":
   if not E.get("REPO") or q["repo"]!=E["REPO"] or not check_password_hash(s['admin'],q['password']):abort(403)
   if (base/'pending').exists():abort(409)
   backup()
   subprocess.run(['bash','stage.sh'],env=dict(PATH='/usr/bin:/bin',REPO=E['REPO'],TOKEN=q['token'],DATA=str(base),HOME=str(base)),timeout=100,check=True)
   return {}
  if action!='save' or q['rev']!=s['rev']:abort(409)
  try:
   check(q['devices'])
   validate_mapping(s,q['devices'])
   ids=[key for d in q['devices'] for key in d.get('sources',[])]
   assert len(set(ids))==len(ids)
   for user in q['users']:assert set(user['groups'])<={d['g'] for d in q['devices'] if not d['type']}
   assert len(set(a['name'] for a in q['users']))==len(q['users'])
   old={a['name']:a['hash'] for a in s['users']}
   for a in q['users']:
    assert a['name'] and a['name'].casefold()!=owner.casefold()
    pw=a.pop('password','')
    if pw:assert len(pw)>=12
    a['hash']=generate_password_hash(pw) if pw else old[a['name']]
    assert not a.get('phone') or re.fullmatch('[0-9]{8,15}',a['phone'])
    a.pop('email',None)
   for url in q['links'].values():assert not url or url.startswith('https://')
  except Exception:abort(400)
  prev={d['n']:d for d in s['devices']}
  for d in q['devices']:
   d.pop('loginInfo',None);d.pop('feeds',None);d.pop('router',None)
   olddev=prev.get(d['n'],{})
   d['s']=olddev.get('s',0) if olddev.get('ip')==d['ip'] and d.get('port')==olddev.get('port') else 0
   d['miss']=0
  if set(prev)-{d['n'] for d in q['devices']}:backup()
  kept={endpoint(d) for d in q['devices'] if not d['type']}
  if credentials:
   s['routerVault']=cipher.encrypt(json.dumps({k:v for k,v in credentials.items() if k in kept}).encode()).decode()
  s.update(users=q['users'],devices=q['devices'],links=q['links'],rev=s['rev']+1)
  store(s);return {}
def notify(u,d):
 status='ONLINE' if d['s']==1 else 'OFFLINE'
 if not u.get('phone'):return
 channel='phone'
 try:
    payload=dict(messaging_product='whatsapp',to=u[channel],type='template',template=dict(name=E['WA_TEMPLATE'],language=dict(code=E['WA_LANG']),components=[dict(type='body',parameters=[dict(type='text',text=x) for x in (d['name'],status)])]))
    req=urllib.request.Request('https://graph.facebook.com/'+E['WA_VERSION']+'/'+E['WA_ID']+'/messages',json.dumps(payload).encode(),{'Authorization':'Bearer '+E['WA_TOKEN'],'Content-Type':'application/json'})
    urllib.request.urlopen(req,timeout=10).close()
 except Exception:print('Notification failed',channel,d['n'],flush=True)
def ping(d):
 host=d['ip']
 if not valid_host(host,not d['type']):return 0
 try:ipaddress.IPv4Address(host)
 except ValueError:
  try:host=socket.gethostbyname(host)
  except OSError:return 3
  if not valid_host(host,False) or not ipaddress.IPv4Address(host).is_global:return 0
 if d.get('port'):
  try:
   with socket.create_connection((host,d['port']),timeout=2):return 1
  except OSError:return 3
 return 1 if subprocess.run(['ping','-c','1','-W','2',host],stdout=subprocess.DEVNULL).returncode==0 else 3
def cycle():
 with lock:s=read()
 with ThreadPoolExecutor(4) as pool:results=list(pool.map(ping,s['devices']))
 events=[]
 with lock:
  if read()['rev']!=s['rev']:return
  for d,v in zip(s['devices'],results):
   if not v:d['s']=0;continue
   if v==d['s']:d['miss']=0;continue
   if v==3 and not d.get('miss'):d['miss']=1;continue
   if d['s']:events.append(d)
   d.update(s=v,miss=0)
  quick.clear()
  s['checked']=int(time.time())
  store(s)
 for d in events:
  for u in s['users']:
   with lock:
    if read()['rev']!=s['rev']:return
   if d['g'] in u['groups']:notify(u,d)
metadata={}
def endpoint(d):return d['ip']+':'+str(d.get('port') or 0)
def read_routers():
 from sources import router_info
 file=base/'routers.json'
 with lock:state=read()
 targets={endpoint(d) for d in state['devices'] if not d['type']}
 configs=json.loads(file.read_text()) if file.exists() else {}
 configs.update(decode(state))
 configs={k:v for k,v in configs.items() if v}
 def query(k):
  try:return k,router_info(configs[k])
  except Exception:return k,dict(metadata.get(k,{}),stale=True)
 with ThreadPoolExecutor(3) as pool:new=dict(pool.map(query,targets.intersection(configs)))
 with lock:
  if read()['rev']!=state['rev']:return
  metadata.clear();metadata.update(new);invalidate()
def router_loop():
 while True:
  try:read_routers()
  except Exception:app.logger.warning('Check routers.json')
  wake.wait(300);wake.clear()
if E.get('MONITOR')=='yes':threading.Thread(target=router_loop,daemon=True).start()
cache={}
def refresh():
 result=collect()
 with lock:
  for key,v in result.items():
   if v.get('error'):cache.setdefault(key,{})['error']=v['error']
   else:cache[key]=v
  invalidate()
def sync_loop():
 while True:
  refresh()
  time.sleep(max(120,int(E.get("SYNC_SECONDS","300"))))
if E.get('MONITOR')=='yes':threading.Thread(target=sync_loop,daemon=True).start()
def monitor():
 while True:
  try:cycle()
  except Exception:app.logger.exception('Monitor error')
  time.sleep(max(30,int(E.get("POLL_SECONDS","120"))))
if E.get('MONITOR')=='yes':threading.Thread(target=monitor,daemon=True).start()
@app.get('/health')
def health():
 with lock:read()
 return 'ok'
