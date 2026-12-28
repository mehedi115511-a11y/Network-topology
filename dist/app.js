
const $=id=>document.getElementById(id),areas='Mirpur Uttara Dhanmondi Banani Gulshan Mohammadpur Badda Savar Jatrabari Khilgaon'.split(' '),names=['All devices','Online','Pending','Offline'],colors=['#2765ef','#07976f','#c67605','#dc4056'],rights=areas.map(()=>[true,true]),pad=n=>String(n).padStart(2,'0'),user=n=>'Reseller '+pad(n),dot=c=>'<i class="dot" style="--c:'+c+'"></i>'
let tab=0,page=0,statusId=0,query='',period=24,r,scope,permission
function tag(d){return '<span class="tag" style="--c:'+colors[displayStatus(d)]+'">'+dot(colors[displayStatus(d)])+names[d.s]+'</span>'}
const types=['MikroTik','Radio link','Access point','Router'],icons=['M3 8h26v15H3z M7 13h3m3 0h3m3 0h3M7 18h18','M5 5l20 20Q2 29 5 5M14 15l8-8m-2 0h3v3M12 23l-3 6h12','M3 12Q16 0 29 12M7 17Q16 8 25 17M11 22Q16 16 21 22M15 26h2','M3 16h26v9H3zM6 16V5m20 11V5M8 21h2m4 0h2']
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let selected=0,kind=-1,zoom=1
let version=0,checked=0,account='',ready=false,devices=[],users=[],client=false,links={},rev=0;function options(){}
const children=n=>scope.filter(d=>d.parent===n),find=n=>scope.find(d=>d.n===n),groups=()=>scope.filter(d=>!d.type),byGroup=g=>scope.filter(d=>d.g===g&&d.type),displayStatus=d=>d.s||2
function go(t){tab=t;page=statusId=0;query='';kind=-1;draw()}
function draw(){
r=client?1:0;scope=devices.filter(d=>!r||users[r-1].groups.includes(d.g));permission=[false,false]
if(!find(selected))selected=groups()[0]?.n||0
if(r&&tab===2)tab=0
$('nav').innerHTML=['Network map','Devices','User access'].map((x,i)=>i===2&&r?'':`<button class="${tab===i?'on':''}" onclick="go(${i})">${x}</button>`).join('')
$('nav').innerHTML+=(r?'':'<button onclick="inbox()">UISP radios</button><button onclick="settings()">Settings</button>')+'<button onclick="logout()">Logout</button>';let count=[scope.length,...[1,2,3].map(s=>scope.filter(d=>displayStatus(d)===s).length)]
let head=`<div class="row heading"><div><h1>${['Network topology','Device inventory','User access'][tab]}</h1><p>${r?esc(users[r-1].name):'Super Admin'} · ${groups().length} MikroTik · ${scope.length-groups().length} downstream devices</p></div><div class="filters"><span class="demo">MONITOR</span>${r?'':tab===2?'<button class="primary" onclick="assign(-1)">+ Add user</button>':'<button onclick="add(0)">+ MikroTik</button><button class="primary" onclick="inbox(selected)">Assign UISP radio</button>'}</div></div>`
let cards=`<div class="grid">${names.map((x,i)=>`<button class="card" onclick="filterCard(${i})">${dot(colors[i])}${x}<strong>${count[i]}</strong></button>`).join('')}</div>`
$('app').innerHTML=head+pins()+(tab===2?access():cards+(tab===1?inventory():selected?map():'<section>এই ইউজারকে কোনো MikroTik দেওয়া হয়নি।</section>'))
if(tab===1)list();labels()
$('app').insertAdjacentHTML('beforeend','<footer>LinkView &nbsp; | &nbsp; Last check &nbsp; | &nbsp; '+(checked?new Date(checked*1000).toLocaleTimeString():'Pending')+'</footer>')

}
function endpoint(d){return d.ip+(d.port?':'+d.port:'')}
function pinned(d){return localStorage.getItem('lvpin:'+account+':'+d.n+':'+d.name)==='1'}
function pin(id){let d=find(id);localStorage.setItem('lvpin:'+account+':'+d.n+':'+d.name,pinned(d)?'0':'1');$('info').close();draw()}
function pins(){return '<div class="pins">'+scope.filter(pinned).map(d=>'<button onclick="detail('+d.n+')">★ '+esc(d.name)+'</button>').join('')+'</div>'}
let expanded=new Set()
const identity=d=>d.router?.identity||d.name, hardware=d=>d.router?.hardware||d.model
function toggle(n){if(expanded.has(n))expanded.delete(n);else expanded.add(n);draw()}
function node(d){
let s=displayStatus(d),kids=children(d.n),open=expanded.has(d.n)
let below=kids.slice()
for(let x of below)below.push(...children(x.n))
let off=below.filter(x=>x.s===3).length
return `<div class="line"><div class="unit"><button class="unitName" onclick="detail(${d.n})"><svg viewBox="0 0 32 32" width="26" fill="none" stroke="currentColor" stroke-width="2"><path d="${icons[d.type]}"/></svg><span><b>${esc(d.name)}</b><small>${types[d.type]} · ${esc(d.ip)}</small></span></button><span class="state">${dot(colors[s])}${names[s]}</span>${kids.length?'<button class="fold" aria-expanded="'+open+'" onclick="toggle('+d.n+')">'+(open?'− Hide':'+ '+kids.length+' connected')+(off?' <strong>'+off+' offline</strong>':'')+'</button>':''}</div>${open?'<div class="lower">'+kids.map(node).join('')+'</div>':''}</div>`
}
function map(){
let d=find(selected),all=byGroup(d.g),direct=children(d.n),off=all.filter(x=>x.s===3).length
return `<section class="workspace"><div class="pick"><label for="mt">MikroTik · ${groups().length}</label><select id="mt" onchange="choose(+this.value)">${groups().map(x=>'<option value="'+x.n+'" '+(x.n===selected?'selected':'')+'>'+esc(identity(x))+' · '+esc(hardware(x))+' · '+names[displayStatus(x)]+'</option>').join('')}</select><button onclick="branchList()">Device list</button></div>
<button class="focus" onclick="detail(${d.n})"><svg width="42" viewBox="0 0 32 32" stroke="currentColor" stroke-width="1.6" fill="none"><path d="${icons[0]}"/></svg><span><small>${d.router?.identity?'RouterOS Identity':'Local name'}</small><b>${esc(identity(d))}</b></span><span><small>${d.router?.hardware?(d.router.board?'Board name':'Model'):'Local model'}</small><b>${esc(hardware(d))}</b></span><span>${dot(colors[displayStatus(d)])}${names[displayStatus(d)]}</span></button>
<div class="summary">${d.router?.stale?'Sync failed · ':''}${d.router?.seen?'Last sync '+new Date(d.router.seen*1000).toLocaleTimeString():d.router?.demo?'Demo data':'RouterOS data unavailable'} · ${esc(endpoint(d))}</div>
<div class="row rack"><b>Direct connections (${direct.length})</b><small>${all.length} downstream · ${off} offline</small><button onclick="expandAll()">${expanded.size?'Collapse all':'Expand all'}</button></div>
<div class="lines">${direct.map(node).join('')||'No connections yet'}</div></section>`
}
function expandAll(){expanded=expanded.size?new Set():new Set(byGroup(find(selected).g).map(x=>x.n));draw()}
function choose(n){selected=n;expanded.clear();draw()}
let group=-1
function inventory(){group=-1;return `<section><div class="filters tools"><input placeholder="Name, IP or model" oninput="query=this.value;page=0;list()"><select id="group" onchange="group=+this.value;page=0;list()"><option value="-1">All MikroTik</option>${groups().map(d=>`<option value="${d.g}">${esc(d.name)}</option>`).join('')}</select><select onchange="kind=+this.value;page=0;list()"><option value="-1">All types</option>${types.map((t,i)=>`<option value="${i}">${t}</option>`).join('')}</select><select id="filter" onchange="statusId=+this.value;page=0;list()">${names.map((t,i)=>`<option value="${i}">${t}</option>`).join('')}</select></div><div id="items"></div></section>`}
function filterCard(i){go(1);statusId=i;$('filter').value=i;list()}
function branchList(){let g=find(selected).g;go(1);group=g;$('group').value=g;list()}
function labels(){document.querySelectorAll('table').forEach(t=>{let h=[...t.querySelectorAll('th')];t.querySelectorAll('tr').forEach(row=>row.querySelectorAll('td').forEach((c,i)=>c.dataset.key=h[i]?.textContent||''))})}
function list(){
let a=scope.filter(d=>(group<0||d.g===group)&&(kind<0||kind===d.type)&&(!statusId||displayStatus(d)===statusId)&&[d.name,d.ip,d.model,identity(d),hardware(d)].join(' ').toLowerCase().includes(query.trim().toLowerCase())),start=page*10
$('items').innerHTML=`<div class="scroll"><table><tr><th>Device</th><th>Type</th><th>MikroTik</th><th>Connected to</th><th>State</th><th>Source status</th>${permission[1]?'<th>↓ / ↑ Mbps</th>':''}<th></th></tr>${a.slice(start,start+10).map(d=>`<tr onclick="detail(${d.n})"><td><b>${esc(identity(d))}</b><small>${esc(endpoint(d))}</small></td><td>${types[d.type]}</td><td>${esc(identity(groups().find(x=>x.g===d.g)))}</td><td>${esc(find(d.parent)?.name||'—')}</td><td>${tag({...d,s:displayStatus(d)})}</td><td>${esc(feed(d))}</td>${permission[1]?'<td>'+rate(d)+'</td>':''}<td><button>›</button></td></tr>`).join('')}</table></div><div class="row foot"><p>${a.length?start+1+'–'+Math.min(start+10,a.length)+' of '+a.length:'কোনো ডিভাইস পাওয়া যায়নি'}</p><div><button ${page?'':'disabled'} onclick="page--;list()">Previous</button> <button ${start+10>=a.length?'disabled':''} onclick="page++;list()">Next</button></div></div>`;labels()}
function rate(d){return ['down','up'].map(k=>d.type?d[k]:byGroup(d.g).reduce((a,v)=>a+v[k],0)).join(' / ')}

function modal(title,html){$('info').innerHTML=`<div class="row"><h2>${esc(title)}</h2><button onclick="$('info').close()">Close ×</button></div>${html}`;if(!$('info').open)$('info').showModal()}
async function checkNow(n,btn){
btn.disabled=true
try{
const x=await api('probe',{n})
if(btn.isConnected)btn.textContent=x.busy?'Busy · retry':(names[x.status]||'Unknown')+' · '+new Date(x.at*1000).toLocaleTimeString()+(x.cached?' · cached':'')
}finally{btn.disabled=false}
}
function detail(n){
let d=find(n);if(!d)return
let path=[],p=d;while(p){path.unshift(p.name);p=find(p.parent)}
let root=groups().find(x=>x.g===d.g)
modal(d.name,'<button onclick="pin('+n+')">'+(pinned(d)?'★ Unpin':'☆ Pin device')+'</button> '+tag({...d,s:displayStatus(d)})+`<p class="foot">${esc(path.join(' → '))}</p>`+[['Type',types[d.type]],['Source status',feed(d)],['Identity',d.router?.identity||'—'],...(d.router?.cpu!=null?[['CPU',d.router.cpu+'%'],['Free RAM',Math.round(d.router.free/1048576)+' MiB'],['Uptime',d.router.uptime]]:[]),[d.router?.board?'Board name':'Model',hardware(d)],['Endpoint',endpoint(d)],['Direct devices',children(n).length],...(!d.type?[['Downstream',byGroup(d.g).length],]:[]),...(permission[0]&&d.signal?[['Signal',d.s===3?'—':d.signal+' dBm']]:[]),...(permission[1]?[['↓ / ↑ Mbps',rate(d)]]:[]),...(!r?[['Users',users.filter(u=>u.groups.includes(d.g)).map(u=>u.name).join(', ')||'Admin only']]:[])].map(([k,v])=>`<div class="row"><p>${k}</p><b>${esc(v)}</b></div>`).join('')+`<div class="filters"><button class="primary" onclick="checkNow(${n},this)">Check now</button>${!r&&!d.type?'<button onclick="routerForm('+n+')">MikroTik API</button>':''}<button onclick="$('info').close();selected=${root.n};go(0)">Network map</button>${r?'':(d.type?'':'<button onclick="inbox('+n+')">Assign UISP radio</button><button onclick="editNode('+n+')">Properties</button>')+'<button onclick="removeDevice('+n+')">Delete</button>'}</div><p class="foot">${d.port?'Forwarded TCP service':'Reachability'}</p>`)}
function access(){return `<section><p>এক বা একাধিক MikroTik নির্বাচন করুন। তার নিচের সব ডিভাইস ও ভবিষ্যতে যোগ করা ডিভাইসও ওই ইউজার দেখতে পাবেন।</p><div class="scroll foot"><table><tr><th>User</th><th>MikroTik</th><th>Downstream</th><th>Alerts</th><th></th></tr>${users.map((u,i)=>`<tr><td><b>${esc(u.name)}</b></td><td>${groups().filter(d=>u.groups.includes(d.g)).map(d=>esc(d.name)).join('<br>')||'—'}</td><td>${scope.filter(d=>d.type&&u.groups.includes(d.g)).length}</td><td>${[u.phone?'WhatsApp':''].filter(Boolean).join(' · ')||'Off'}</td><td><button onclick="assign(${i})">Edit access</button> <button onclick="removeUser(${i})">Remove</button></td></tr>`).join('')}</table></div></section>`}
function assign(i){if(r)return;let u=users[i]||{name:'',groups:[],perm:[true,true]}
modal(i<0?'Add user':'Edit access',`<form onsubmit="event.preventDefault();applyAccess(${i})"><label>User name<input id="uname" maxlength="30" value="${esc(u.name)}" required></label><b>MikroTik access</b>${groups().map(d=>`<label class="assign"><input type="checkbox" id="g${d.g}" ${u.groups.includes(d.g)?'checked':''}>${esc(d.name)} · ${byGroup(d.g).length} devices</label>`).join('')}<label>New password (12+ characters)<input type="password" id="pw" minlength="12" ${i<0?"required":""}></label><label>WhatsApp alerts (country code, digits only)<input id="phone" value="${esc(u.phone||'')}"></label><p id="err"></p><button class="primary">Save access</button></form>`)}
function applyAccess(i){
if(r)return
let name=$('uname').value.trim()
if(!name||['admin','super admin',...users.filter((u,j)=>i!==j).map(u=>u.name.toLowerCase())].includes(name.toLowerCase()))return $('err').textContent='অন্য নাম দিন।'
users[i<0?users.length:i]={name,groups:groups().filter(d=>$('g'+d.g).checked).map(d=>d.g),password:$('pw').value,phone:$('phone').value}
options();finish()}
async function finish(){await save();$('info').close();go(tab)}
function add(t,n=selected){
if(r)return
if(t)return inbox(n)
modal('Add MikroTik',`<form onsubmit="event.preventDefault();createDevice(0)"><label>Name<input id="dname" required></label><label>Model (optional)<input id="model"></label><label>API address<input id="ip" placeholder="router.example.com:8729" required></label><label>TCP port if not in address<input type="number" min="1" max="65535" id="port"></label><p>After saving, select the MikroTik and open MikroTik API to set credentials.</p><p id="err"></p><button>Add MikroTik</button></form>`)}
function parseAddress(raw,port,router,skip=0){
let parts=raw.toLowerCase().trim().split(':'),host=parts[0]
let ip=host.split('.').length===4&&host.split('.').every(x=>/^(0|[1-9][0-9]{0,2})$/.test(x)&&+x<=255)
let dns=router&&host.length<=253&&host.includes('.')&&!/^[0-9]+$/.test(host.split('.').pop())&&host.split('.').every(x=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x))
if(!(ip||dns)||parts.length>2||parts.length===2&&(!router||!/^\d{1,5}$/.test(parts[1])||+parts[1]<1))throw Error('Enter IPv4 or host:port without a URL path')
let n=parts.length===2?+parts[1]:port
if(n>65535||n<0||!Number.isInteger(n))throw Error('Invalid TCP port')
if(router&&devices.some(d=>!d.type&&d.n!==skip&&d.ip===host&&(d.port||0)===n))throw Error('This host and port are already assigned')
return [host,n]
}
function createDevice(t){
if(r)return
let name=$('dname').value.trim(),ip=$('ip').value.trim(),type=t?+$('dtype').value:0,parent=t?+$('parentId').value:0,g=t?find(parent).g:Math.max(-1,...groups().map(d=>d.g))+1,n=Math.max(0,...devices.map(d=>d.n))+1,s=0
let port
try{[ip,port]=parseAddress(ip,t?0:+$('port').value,!t)}catch(e){return $('err').textContent=e.message}
if(!name||devices.some(d=>d.g===g&&d.ip===ip||d.name.toLowerCase()===name.toLowerCase()))return $('err').textContent='Use a unique name and address within this site'
devices.push({name,n,ip,port,g,type,parent,s,model:$('model').value.trim()||types[type],signal:null})
selected=t?groups().find(d=>d.g===g).n:n;tab=0;finish()
document.querySelector('[onclick="detail('+n+')"]')?.scrollIntoView({block:'nearest',inline:'nearest'})}
async function api(path,q={}){
let res=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-LinkView':'1'},body:JSON.stringify(q)})
if(!res.ok){if(res.status!==401||path==='login')alert('Request failed: '+res.status+' · Check credentials, fields or reload');throw Error(res.status)}
return res.json()}
async function load(){let a=await api('state');installedRepo=a.repo||'';version=a.version;checked=a.checked;account=a.client?a.users[0].name:a.owner||'admin';devices=a.devices;users=a.users;client=!!a.client;ready=a.waReady;links=a.links||{};rev=a.rev;go(0)}
async function save(){try{await api('save',{devices,users,links,rev});location.reload()}catch(e){location.reload();throw e}}
function removeDevice(n){if(children(n).length)return alert('Remove downstream devices first');if(!confirm('Delete '+find(n).name+'?'))return
if(!find(n).type)for(let u of users)u.groups=u.groups.filter(x=>x!==find(n).g)
devices=devices.filter(x=>x.n!==n);save()}
function removeUser(i){if(confirm('Remove this login and alerts?')){users.splice(i,1);save()}}
let installedRepo=''
function settings(){
modal('Settings',`<div class="settings"><button onclick="linkForm()">UISP & Zabbix links</button><button onclick="credentials(false)">Monitoring API tokens</button><button onclick="credentials(true)">WhatsApp API · ${ready?'Configured':'Setup'}</button><button onclick="accountForm()">System username & password</button><button onclick="gitForm()">Git Safe Update</button></div>`)}
function linkForm(){modal('UISP & Zabbix links',['UISP','Zabbix'].map(k=>field(k,k,links[k]||'','url')).join('')+'<p>Shortcuts only. API hosts are configured on the VPS.</p><button onclick="saveLinks()">Save links</button>')}
async function saveLinks(){await api('links',{links:{UISP:$('UISP').value,Zabbix:$('Zabbix').value}});location.reload()}
function gitForm(){modal('Git Safe Update',field('repo','GitHub repository · main',installedRepo)+field('pat','Token · leave blank for public repository','','password')+field('adminpw','Admin password','','password')+'<button onclick="upgrade()">Backup & update master</button>')}
async function upgrade(){if(!confirm('Deploy trusted main branch?'))return;let q={repo:$('repo').value,token:$('pat').value,password:$('adminpw').value};$('pat').value=$('adminpw').value='';await api('update',q);alert('Staged. Reload after 30 seconds and verify the service log.')}
async function logout(){await api('logout');location.reload()}
function login(){ $('app').innerHTML=`<section style="max-width:390px;margin:10vh auto"><h1>LinkView Master</h1><form onsubmit="event.preventDefault();signIn()"><label>Username<input id="who" required></label><label>Password<input type="password" required id="password"></label><button class="primary">Sign in</button></form></section>`}
async function signIn(){await api('login',{name:$('who').value,password:$('password').value});await load()}
load().catch(login)
setInterval(async()=>{if(document.hidden||!scope||$('info').open)return;try{let s=await api('state',{version});if(s.unchanged)return;version=s.version;if(client||s.rev===rev){checked=s.checked;devices=s.devices;users=s.users;if(tab===0){let pos=document.querySelector('.tree');draw();let t=document.querySelector('.tree');if(t&&pos)t.scrollTo(pos.scrollLeft,pos.scrollTop)}if(tab===1)listRefresh() }else location.reload()}catch{location.reload()}},30000)
function listRefresh(){scope=devices;if(!find(selected))selected=groups()[0]?.n||0;list()}
function feed(d){return (d.feeds||[]).map(f=>(f.id.startsWith('U')?'UISP ':'Zabbix ')+f.status+(Number.isFinite(f.signal)?' · '+f.signal+' dBm':'')).join(' / ')||'—'}
let records=[]
async function inbox(n=0){
let src=(await api('sources')).UISP||{}
records=(src.error?[]:src.records||[]).filter(x=>x.radio)
let free=records.filter(x=>!devices.some(d=>d.sources?.includes(x.id)))
modal('UISP radio links',`<p>${esc(src.error||(!src.time?'Waiting for UISP sync':new Date(src.time*1000).toLocaleString()))}</p>
<label>MikroTik<select id="target">${groups().map(d=>'<option value="'+d.n+'" '+(d.n===n?'selected':'')+'>'+esc(identity(d))+'</option>').join('')}</select></label>
<p>${free.length} unassigned · ${records.length-free.length} assigned</p>
${free.map(x=>`<div class="row"><span>${esc(x.name)}<small> · ${esc(x.ip)}</small></span><button onclick="attach(${records.indexOf(x)})">Assign</button></div>`).join('')}
${records.map(x=>{let d=devices.find(a=>a.sources?.includes(x.id));return d?'<p>'+esc(x.name)+' → '+esc(identity(groups().find(a=>a.g===d.g)))+' · Locked</p>':''}).join('')}`)}
function attach(i){
let x=records[i],p=find(+$('target').value)
if(!p||p.type)return alert('Add a MikroTik first')
if(!x.ip)return alert('Set the management IPv4 in UISP first')
if(devices.some(d=>d.sources?.includes(x.id)))return alert('Already assigned')
if(!confirm(x.name+' → '+identity(p)+'?'))return
devices.push({n:Math.max(0,...devices.map(d=>d.n))+1,g:p.g,type:1,parent:p.n,name:x.name,ip:x.ip,model:x.model,s:0,sources:[x.id]})
save()}
function editNode(n){
let d=find(n)
if(d.type)return
modal('MikroTik properties','<button onclick="inbox('+n+')">Assign UISP radio</button><button onclick="routerForm('+n+')">MikroTik API</button>'+field('rename','Name',d.name)+field('newip','Address',d.ip)+field('port','TCP port',d.port||'','number')+'<button onclick="editSave('+n+')">Save device</button>')}
function editSave(n){
let d=find(n)
try{[d.ip,d.port]=parseAddress($('newip').value,+$('port').value,true,n)}catch(e){return alert(e.message)}
d.name=$('rename').value.trim();save()}
let fields=[]
function credentials(wa){
fields=wa?['WA_ID','WA_TOKEN','WA_TEMPLATE','WA_LANG','WA_VERSION']:['UISP_TOKEN','ZABBIX_TOKEN']
modal(wa?'WhatsApp API':'Monitoring tokens','<p>Blank fields keep current values.</p>'+fields.map(k=>field(k,k,'',k.endsWith('TOKEN')?'password':'text')).join('')+field('reauth','Admin password','','password')+'<button onclick="setKeys()">Save '+(wa?'WhatsApp API':'monitoring tokens')+'</button>')}
async function setKeys(){
let q={password:$('reauth').value}
for(let k of fields)q[k]=$(k).value.trim()
await api('keys',q);location.reload()}
function field(id,label,value='',type='text'){
return '<label>'+label+'<input id="'+id+'" type="'+type+'" autocomplete="off" value="'+esc(value)+'"></label>'}
function accountForm(){
modal('Admin login',field('an','Username',account)+field('old','Current admin password','','password')+field('new1','New password · 12+ characters or blank to keep','','password')+field('new2','Repeat new password','','password')+'<button class="primary" onclick="changeAccount()">Save & sign out</button>')}
async function changeAccount(){
if($('new1').value!==$('new2').value)return alert('Passwords do not match')
await api('account',{current:$('old').value,name:$('an').value,password:$('new1').value})
location.reload()}
function routerForm(n){
let d=find(n),v=d.loginInfo||{}
modal('MikroTik API','<label>Protocol<select id="protocol" onchange="setDefaultPort()"><option value="ssl">API-SSL · TLS</option><option value="rest">REST · HTTPS</option><option value="vpn">API · private VPN IPv4 only</option></select></label>'+field('rh','API IP / domain or host:port',v.host||d.ip)+field('rp','API port',v.port||d.port||8729,'number')+field('ru','Router username',v.user)+field('rw','Router password','','password')+field('old','Master admin password','','password')+'<button onclick="setRouter('+n+',false)">Save API</button> <button onclick="setRouter('+n+',true)">Disable API</button>')
$('protocol').value=v.mode||'ssl'}
function setDefaultPort(){$('rp').value={rest:443,vpn:8728,ssl:8729}[$('protocol').value]}
async function setRouter(n,remove){
if(remove&&!confirm('Disable REST sync for this device?'))return
let parts=$('rh').value.trim().split(':')
if(!remove&&parts.length>2)return alert('Use host:port')
await api('routerlogin',{n,rev,remove,mode:$('protocol').value,current:$('old').value,user:$('ru').value,password:$('rw').value,host:parts[0],port:+(parts[1]||$('rp').value)})
location.reload()}
