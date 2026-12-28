import os,json,urllib.request,time,ipaddress
E=os.environ
class Direct(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args):return None
def get(url,headers,payload=None):
 if not url.startswith('https://'):raise ValueError()
 req=urllib.request.Request(url,json.dumps(payload).encode() if payload else None,headers)
 with urllib.request.build_opener(Direct()).open(req,timeout=12) as res:return json.load(res)
def fetch(src):
 url=E[src+'_URL'].rstrip('/')
 token=E[src+'_TOKEN']
 if not token:raise ValueError()
 if src=='UISP':
  rows=get(url+'/nms/api/v2.1/devices',{'x-auth-token':token})
  for d in rows:
   ident=d.get('identification') or {}
   overview=d.get('overview') or {}
   yield dict(id='U:'+str(ident['id']),name=ident.get('displayName') or ident.get('name') or ident['id'],model=ident.get('model') or 'UISP',ip=str(d.get('ipAddress') or ident.get('ipAddress') or '').split('/')[0],status=overview.get('status') or 'unknown',signal=overview.get('signal'),parent='',type=1)
 else:
  ans=get(url+'/api_jsonrpc.php',{'Authorization':'Bearer '+token,'Content-Type':'application/json-rpc'},dict(jsonrpc='2.0',method='host.get',params=dict(output=['name','hostid','status'],selectInterfaces=['ip','main','available'],selectTags=['tag','value']),id=1))
  for h in ans['result']:
   tags={x['tag']:x['value'] for x in h['tags']}
   iface=next((i for i in h['interfaces'] if i['main']=='1'),{})
   yield dict(id='Z:'+str(h['hostid']),name=h['name'],ip=iface.get('ip',''),status='disabled' if h['status']=='1' else {'1':'available','2':'unavailable'}.get(iface.get('available'),'unknown'),parent=tags.get('lv.parent',''),model=tags.get('lv.model','Zabbix host'),type={'ap':2,'radio':1,'router':3,'mikrotik':0}.get(tags.get('lv.type'),3))
def collect():
 out={}
 for src in ('UISP','ZABBIX'):
  try:out[src]=dict(records=list(fetch(src)),time=int(time.time()),error='')
  except KeyError as e:out[src]=dict(error='Not configured' if str(e).strip("'") in [src+'_TOKEN',src+'_URL'] else 'Check API schema')
  except Exception:out[src]=dict(error='Check URL, token and TLS')
 return out

def router_info(cfg):
 import base64,ssl,re
 host=cfg['host']
 if not re.fullmatch('[a-zA-Z0-9.-]+',host):raise ValueError()
 ctx=ssl.create_default_context(cafile=cfg.get('ca'))
 opener=urllib.request.build_opener(Direct(),urllib.request.HTTPSHandler(context=ctx))
 auth=base64.b64encode((cfg['user']+':'+cfg['password']).encode()).decode()
 def read(path):
  req=urllib.request.Request('https://%s:%d/rest/system/%s'%(host,int(cfg.get('port',443)),path),headers={'Authorization':'Basic '+auth})
  with opener.open(req,timeout=5) as res:
   row=json.load(res)
   return row[0] if isinstance(row,list) else row
 identity=read('identity')['name']
 try:model=read('routerboard').get('model')
 except Exception:model=None
 board=False
 if not model:
  board=True
  try:model=read('resource').get('board-name')
  except Exception:model=None
 return dict(identity=identity,hardware=model,board=board,seen=int(time.time()))
