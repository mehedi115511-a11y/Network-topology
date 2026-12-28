import os,tempfile
tmp=tempfile.TemporaryDirectory()
os.environ.update(DATA=tmp.name,KEY='test',MONITOR='no',INITIAL_PASSWORD='test')
import server as s
c=s.app.test_client()
def post(path,**q):
 return c.post('/api/'+path,json=q,headers={'X-LinkView':'1'},base_url='https://localhost')
assert c.get('/').status_code==200 and c.get('/app.js').status_code==200
assert post('state').status_code==401
assert post('login',name='admin',password='test').status_code==200
dev=[dict(n=i,g=i,type=0,parent=0,name=str(i),ip='10.0.0.'+str(i)) for i in (1,2)]
dev.append(dict(n=3,g=1,type=1,parent=1,name="AP",ip="10.0.0.3",sources=["U:124"]))
s.cache["UISP"]=dict(records=[dict(id="U:124",radio=True,name="Radio",ip="10.0.0.3",model="LBE")])
u=[dict(name='a',password='abcdefghijkl',groups=[1])]
assert post('save',devices=dev,users=u,links={},rev=0).status_code==200
out=[]
s.notify=lambda u,d:out.append(d['n'])
original_ping=s.ping
s.ping=lambda d:1
s.cycle()
s.ping=lambda d:3
s.cycle();s.cycle()
assert out==[1,3]
s.backup()
assert post('login',name='a',password='abcdefghijkl').status_code==200
assert len(post('state').json['devices'])==2
assert post('save').status_code==403 and post('update').status_code==403
print('PASS')
import sources
assert post('sources').status_code==403
assert post('keys').status_code==403
print(post('login',name='admin',password='test').status_code)
os.environ.update(UISP_URL='https://u.invalid',ZABBIX_URL='https://z.invalid')
assert post('keys',password='test',UISP_TOKEN='U-secret',ZABBIX_TOKEN='Z-secret').status_code==200
def fixture(url,h,payload=None):
 if payload:
  assert payload['method']=='host.get'
  return {'result':[dict(hostid='9',name='AP',interfaces=[dict(main='1',ip='10.0.0.3',available='1')],tags=[],status='0')]}
 return [dict(identification=dict(id='124',name='AP'),ipAddress='10.0.0.3/24',overview=dict(status='active',signal=-62))]
sources.get=fixture
s.refresh()
assert post('sources').json['UISP']['records'][0]['ip']=='10.0.0.3'
dev[2].update(name='Radio',model='LBE')
assert post('save',devices=dev,users=u,links={},rev=1).status_code==200
post('login',name='a',password='abcdefghijkl')
state=post('state')
assert len(state.json['devices'][1]['feeds'])==1
assert all(v not in state.data for v in (b'U:124',b'Z:9',b'secret',b'10.0.0.2'))
print('Radio source, scoped read and credentials PASS')
s.ping=original_ping
from unittest.mock import patch
os.environ['VPN_GATEWAY']='192.0.2.1'
routers=[dict(n=i,g=i,type=0,parent=0,ip='192.0.2.1',port=21000+i) for i in (1,2)]
s.check(routers)
with patch('socket.create_connection') as dial:
 assert s.ping(routers[0])==1
 dial.assert_called_once_with(('192.0.2.1',21001),timeout=2)
 dial.side_effect=TimeoutError
 assert s.ping(routers[1])==3
print('Forwarded endpoint selection and timeout PASS')
import json
class Reply:
 def __init__(self,v):self.v=v
 def __enter__(self):return self
 def __exit__(self,*a):pass
 def read(self):return json.dumps(self.v).encode()
with patch('urllib.request.build_opener') as op:
 op.return_value.open.side_effect=[Reply({'name':'Core-A'}),Reply({'model':'RB5009'})]
 m=sources.router_info(dict(host='router.invalid',user='fixture',password='fixture'))
 assert m['identity']=='Core-A' and m['hardware']=='RB5009'
print('Identity and model fixture PASS')
assert post('probe',n=2).status_code==403
with patch.object(s,'ping',return_value=1) as p:
 assert post('probe',n=1).json['status']==1
 assert post('probe',n=1).json['cached']
 assert p.call_count==1
v=post('state').json['version']
assert post('state',version=v).json=={'unchanged':True}
print('Live access, throttling and cache PASS')
a=[dict(n=i,g=i,parent=0,type=0,ip='mehedi.nextganwifi.xyz',port=9014+i) for i in (1,2)]
a.append(dict(n=3,g=3,parent=0,type=0,ip='192.0.2.5',port=9015))
s.check(a)
with patch('socket.gethostbyname',return_value='8.8.8.8'),patch('socket.create_connection') as dial:
 assert s.ping(a[1])==1
 dial.assert_called_once_with(('8.8.8.8',9016),timeout=2)
with patch('socket.gethostbyname',return_value='127.0.0.1'):
 assert s.ping(a[1])==0
try:s.check(a+[dict(a[0],n=8,g=8)])
except ValueError:pass
else:raise AssertionError
print('Independent endpoints PASS')
assert post('account',current='test',name='owner').status_code==403
assert post('routerlogin',n=1).status_code==403
post('login',name='admin',password='test')
assert post('account',name='owner',password='replacement1',current='test').status_code==200
assert post('state').status_code==401
assert post('login',name='admin',password='test').status_code==401
assert post('login',name='owner',password='replacement1').status_code==200
rev=post('state').json['rev']
assert post('routerlogin',rev=rev,current='replacement1',n=1,host='router.example.com',port=443,user='monitor',password='test-router-secret').status_code==200
assert 'test-router-secret' not in str(s.read())
assert s.decode(s.read())['10.0.0.1:0']['password']=='test-router-secret'
assert b'test-router-secret' not in post('state').data
post('login',name='a',password='abcdefghijkl')
assert b'loginInfo' not in post('state').data
print('Credentials PASS')
from copy import deepcopy
import librouteros
from unittest.mock import MagicMock
router=MagicMock(side_effect=lambda path:[{'/system/identity/print':{'name':'MT1'},'/system/resource/print':{'cpu-load':4,'free-memory':8192},'/system/routerboard/print':{'model':'RB5009'}}[path]])
with patch('librouteros.connect',return_value=router) as con:
 data=sources.router_info(dict(host='mt.example.com',user='test',password='test',port=9015,mode='ssl'))
 assert data['identity']=='MT1' and data['cpu']==4 and data['hardware']=='RB5009'
 assert con.call_args.kwargs['port']==9015 and con.call_args.kwargs['ssl_wrapper']
 router.close.assert_called_once()
assert not sources.is_radio({'type':'switch','model':'EdgeSwitch'})
assert sources.is_radio({'type':'airMax'})
assert post('links',links={}).status_code==403
assert post('login',name='owner',password='replacement1').status_code==200
assert post('links',links={'UISP':'https://u.invalid','Zabbix':'https://z.invalid'}).status_code==200
s.cache['UISP']=dict(records=[dict(id='U:23',radio=True,name='test',ip='10.0.0.23',model='LBE')])
def save_devices(ds):
 state=post('state').json
 return post('save',links=state['links'],users=state['users'],rev=state['rev'],devices=ds).status_code
ds=post('state').json['devices']
d=dict(n=4,g=2,type=1,parent=2,ip='10.0.0.23',sources=['U:23'])
assert save_devices(ds+[dict(d,sources=[])])==400
assert save_devices(ds+[dict(d,type=2)])==400
assert save_devices(ds+[dict(d,sources=['U:999'])])==400
assert save_devices(ds+[d])==200
ds=post('state').json['devices']
assert save_devices(ds+[dict(d,n=5,g=1,parent=1)])==400
ds[-1].update(g=1,parent=1)
assert save_devices(ds)==400
print('API-SSL, UI settings and exclusive radio checks PASS')
