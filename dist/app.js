
const $=id=>document.getElementById(id),areas='Mirpur Uttara Dhanmondi Banani Gulshan Mohammadpur Badda Savar Jatrabari Khilgaon'.split(' '),names=['All devices','Online','Pending','Offline'],colors=['#2765ef','#07976f','#c67605','#dc4056'],rights=areas.map(()=>[true,true]),pad=n=>String(n).padStart(2,'0'),user=n=>'Reseller '+pad(n),dot=c=>'<i class="dot" style="--c:'+c+'"></i>'
let tab=0,page=0,statusId=0,query='',period=24,r,scope,permission
function tag(d){return '<span class="tag" style="--c:'+colors[displayStatus(d)]+'">'+dot(colors[displayStatus(d)])+names[d.s]+'</span>'}
const types=['MikroTik','Radio link','Access point','Router'],icons=['M3 8h26v15H3z M7 13h3m3 0h3m3 0h3M7 18h18','M5 5l20 20Q2 29 5 5M14 15l8-8m-2 0h3v3M12 23l-3 6h12','M3 12Q16 0 29 12M7 17Q16 8 25 17M11 22Q16 16 21 22M15 26h2','M3 16h26v9H3zM6 16V5m20 11V5M8 21h2m4 0h2']
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let selected=0,kind=-1,zoom=1
let version=0,gateway='',checked=0,account='',ready=false,devices=[],users=[],client=false,links={},rev=0;function options(){}
const children=n=>scope.filter(d=>d.parent===n),find=n=>scope.find(d=>d.n===n),groups=()=>scope.filter(d=>!d.type),byGroup=g=>scope.filter(d=>d.g===g&&d.type),displayStatus=d=>d.s||2
function go(t){tab=t;page=statusId=0;query='';kind=-1;draw()}
function draw(){
r=client?1:0;scope=devices.filter(d=>!r||users[r-1].groups.includes(d.g));permission=[false,false]
if(!find(selected))selected=groups()[0]?.n||0
if(r&&tab===2)tab=0
$('nav').innerHTML=['Network map','Devices','User access'].map((x,i)=>i===2&&r?'':`<button class="${tab===i?'on':''}" onclick="go(${i})">${x}</button>`).join('')
$('nav').innerHTML+=(r?'':'<button onclick="inbox()">Sources</button><button onclick="settings()">Admin tools</button>')+'<button onclick="logout()">Logout</button>';let count=[scope.length,...[1,2,3].map(s=>scope.filter(d=>displayStatus(d)===s).length)]
let head=`<div class="row heading"><div><h1>${['Network topology','Device inventory','User access'][tab]}</h1><p>${r?esc(users[r-1].name):'Super Admin'} · ${groups().length} MikroTik · ${scope.length-groups().length} downstream devices</p></div><div class="filters"><span class="demo">MONITOR</span>${r?'':tab===2?'<button class="primary" onclick="assign(-1)">+ Add user</button>':'<button onclick="add(0)">+ MikroTik</button><button class="primary" onclick="add(1)">+ Add device</button>'}</div></div>`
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
modal(d.name,'<button onclick="pin('+n+')">'+(pinned(d)?'★ Unpin':'☆ Pin device')+'</button> '+tag({...d,s:displayStatus(d)})+`<p class="foot">${esc(path.join(' → '))}</p>`+[['Type',types[d.type]],['Source status',feed(d)],['Identity',d.router?.identity||'—'],[d.router?.board?'Board name':'Model',hardware(d)],['Endpoint',endpoint(d)],['Direct devices',children(n).length],...(!d.type?[['Downstream',byGroup(d.g).length],]:[]),...(permission[0]&&d.signal?[['Signal',d.s===3?'—':d.signal+' dBm']]:[]),...(permission[1]?[['↓ / ↑ Mbps',rate(d)]]:[]),...(!r?[['Users',users.filter(u=>u.groups.includes(d.g)).map(u=>u.name).join(', ')||'Admin only']]:[])].map(([k,v])=>`<div class="row"><p>${k}</p><b>${esc(v)}</b></div>`).join('')+`<div class="filters"><button class="primary" onclick="checkNow(${n},this)">Check now</button><button onclick="$('info').close();selected=${root.n};go(0)">Network map</button>${r?'':'<button class="primary" onclick="add(1,'+n+')">+ Connect device</button><button onclick="editNode('+n+')">Properties</button><button onclick="removeDevice('+n+')">Delete</button>'}</div><p class="foot">${d.port?'Forwarded TCP service':'Reachability'}</p>`)}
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
if(t&&!groups().length)return alert('Add MikroTik first')
modal(t?'Connect device':'Add MikroTik',`<form onsubmit="event.preventDefault();createDevice(${t})">${t?`<label>Device type<select id="dtype"><option value="2">Access point</option><option value="3">Router</option><option value="1">Radio link</option></select></label><label>Connected to<select id="parentId">${groups().map(v=>`<optgroup label="${esc(v.name)}">${[v,...byGroup(v.g)].map(d=>`<option value="${d.n}" ${d.n===n?'selected':''}>${esc(d.name)} · ${esc(endpoint(d))}</option>`).join('')}</optgroup>`).join('')}</select></label>`:''}<label>Device name<input id="dname" placeholder="${t?'Office AP':'Savar Core'}" maxlength="32" required></label><label>Brand / model<input id="model" placeholder="${t?'Any brand':'MikroTik CCR2004'}" maxlength="48"></label><label>Management IPv4 or central VPN IP<input id="ip" placeholder="10.20.1.80" required value="${t?'':esc(gateway)}"></label>${t?'':'<label>External TCP port · blank for direct ping<input type="number" min="1" max="65535" id="port"></label>'}<p>${t?'মূল MikroTik-এর ইউজাররা এটি দেখতে পাবেন।':'যোগ করার পর User access থেকে ইউজার নির্বাচন করুন।'}</p><p id="err"></p><button class="primary">Add to map</button></form>`)}
function createDevice(t){
if(r)return
let name=$('dname').value.trim(),ip=$('ip').value.trim(),type=t?+$('dtype').value:0,parent=t?+$('parentId').value:0,g=t?find(parent).g:Math.max(-1,...groups().map(d=>d.g))+1,n=Math.max(0,...devices.map(d=>d.n))+1,s=0
if(!name||ip.split('.').length!==4||ip.split('.').some(k=>!/^([1-9][0-9]{0,2}|0)$/.test(k)||+k>255))return $('err').textContent='নাম ও সঠিক IPv4 দিন।'
if(devices.some(d=>d.g===g&&d.ip===ip||d.name.toLowerCase()===name.toLowerCase()))return $('err').textContent='এই নাম বা একই নেটওয়ার্কে এই IP আগে থেকেই আছে।'
let port=t?0:+$('port').value
if(port&&ip!==gateway)return $('err').textContent='Set VPN_GATEWAY on the VPS to match this IP'
if(port&&devices.some(d=>d.port===port&&d.ip===ip))return $('err').textContent='External port already assigned'
devices.push({name,n,ip,port,g,type,parent,s,model:$('model').value.trim()||types[type],signal:null})
selected=t?groups().find(d=>d.g===g).n:n;tab=0;finish()
document.querySelector('[onclick="detail('+n+')"]')?.scrollIntoView({block:'nearest',inline:'nearest'})}
async function api(path,q={}){
let res=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-LinkView':'1'},body:JSON.stringify(q)})
if(!res.ok){if(res.status!==401||path==='login')alert('Request failed: '+res.status+' · Check credentials, fields or reload');throw Error(res.status)}
return res.json()}
async function load(){let a=await api('state');version=a.version;gateway=a.gateway||'';checked=a.checked;account=a.client?a.users[0].name:'admin';devices=a.devices;users=a.users;client=!!a.client;ready=a.waReady;links=a.links||{};rev=a.rev;go(0)}
async function save(){try{await api('save',{devices,users,links,rev});location.reload()}catch(e){location.reload();throw e}}
function removeDevice(n){if(children(n).length)return alert('Remove downstream devices first');if(!confirm('Delete '+find(n).name+'?'))return
if(!find(n).type)for(let u of users)u.groups=u.groups.filter(x=>x!==find(n).g)
devices=devices.filter(x=>x.n!==n);save()}
function removeUser(i){if(confirm('Remove this login and alerts?')){users.splice(i,1);save()}}
function settings(){
modal('Admin tools',`<p>WhatsApp Cloud · ${ready?'Configured':'Setup required'}</p><form onsubmit="event.preventDefault();links={UISP:$('UISP').value,Zabbix:$('Zabbix').value};save()">
${['UISP','Zabbix'].map(k=>`<label>${k} ${links[k]?'<a target="_blank" rel="noopener" href="'+esc(links[k])+'">Open ↗</a>':''}<input type="url" id="${k}" placeholder="https://" value="${esc(links[k]||'')}"></label>`).join('')}<button>Save links</button></form><button onclick="credentials()">API tokens & WhatsApp…</button><hr><h2>Git Safe Update</h2><form onsubmit="event.preventDefault();upgrade()"><label>Installed GitHub repository<input id="repo" required type="url"></label><label>Read-only token (private repo)<input type="password" autocomplete="off" id="pat"></label><label>Admin password<input type="password" id="adminpw" required></label><button class="primary">Backup & update master</button></form>`)}
async function upgrade(){if(!confirm('Deploy trusted main branch?'))return;let q={repo:$('repo').value,token:$('pat').value,password:$('adminpw').value};$('pat').value=$('adminpw').value='';await api('update',q);alert('Staged. Reload after 30 seconds and verify the service log.')}
async function logout(){await api('logout');location.reload()}
function login(){ $('app').innerHTML=`<section style="max-width:390px;margin:10vh auto"><h1>LinkView Master</h1><form onsubmit="event.preventDefault();signIn()"><label>Username<input id="who" required></label><label>Password<input type="password" required id="password"></label><button class="primary">Sign in</button></form></section>`}
async function signIn(){await api('login',{name:$('who').value,password:$('password').value});await load()}
load().catch(login)
setInterval(async()=>{if(document.hidden||!scope||$('info').open)return;try{let s=await api('state',{version});if(s.unchanged)return;version=s.version;if(client||s.rev===rev){checked=s.checked;devices=s.devices;users=s.users;if(tab===0){let pos=document.querySelector('.tree');draw();let t=document.querySelector('.tree');if(t&&pos)t.scrollTo(pos.scrollLeft,pos.scrollTop)}if(tab===1)listRefresh() }else location.reload()}catch{location.reload()}},30000)
function listRefresh(){scope=devices;if(!find(selected))selected=groups()[0]?.n||0;list()}
function feed(d){return (d.feeds||[]).map(f=>(f.id.startsWith('U')?'UISP ':'Zabbix ')+f.status+(Number.isFinite(f.signal)?' · '+f.signal+' dBm':'')).join(' / ')||'—'}
let records=[]
async function inbox(){
let data=await api('sources')
records=[]
modal('Device sources',`<div class="row"><small>Read-only sync · cached</small><button onclick="inbox()">Refresh</button></div>`+['UISP','Zabbix'].map(k=>{
let v=data[k.toUpperCase()]||{}
return `<div class="row"><b>${k}</b>${links[k]?'<a target="_blank" rel="noopener" href="'+esc(links[k])+'">Open ↗</a>':''}</div><p>${esc(v.error||(v.time?new Date(v.time*1000).toLocaleString():'Waiting for sync'))}</p>`+(v.error?'':(v.records||[]).map(x=>{
let i=records.push(x)-1,d=devices.find(a=>a.sources?.includes(x.id))
return `<div class="row"><span>${esc(x.name)}<br><small>${esc(x.ip)} · ${esc(x.status)}</small></span>${d?'<button onclick="detail('+d.n+')">Mapped</button>':'<button onclick="attach('+i+')">Map…</button>'}</div>`}).join(''))
}).join(''))}
function choices(a,id){return a.map(d=>`<option value="${d.n}" ${d.n===id?'selected':''}>${esc(d.name)} · ${esc(endpoint(d))}</option>`).join('')}
function attach(i){
let x=records[i]
modal('Map · '+x.name,`<form onsubmit="event.preventDefault();importNode(${i})"><label>Existing device<select id="existing"><option value="0">Create a new device</option>${choices(devices)}</select></label><p>একই ডিভাইস দুই সিস্টেমে থাকলে উপরের তালিকা থেকে মিলিয়ে নিন। নতুন হলে নিচের তথ্য দিন।</p><label>Type<select id="itype">${types.map((t,j)=>`<option value="${j}" ${x.type===j?'selected':''}>${t}</option>`).join('')}</select></label><label>Parent (except MikroTik)<select id="up"><option value="0">Select parent</option>${choices(devices,devices.find(d=>d.ip===x.parent)?.n)}</select></label><label>Routable IP<input id="addr" value="${esc(x.ip)}"></label><button class="primary">Apply</button></form>`)}
function importNode(i){
let x=records[i],d=find(+$('existing').value)
if(!d){
let type=+$('itype').value,p=type?find(+$('up').value):null,ip=$('addr').value.trim()
if(type&&!p)return alert('Select parent')
if(!ip||devices.some(d=>d.ip===ip))return alert('Use a unique address or choose an existing device')
d={n:Math.max(0,...devices.map(a=>a.n))+1,parent:p?.n||0,g:p?p.g:Math.max(-1,...groups().map(a=>a.g))+1,name:String(x.name),type,model:x.model,ip,s:0}
devices.push(d)}
d.sources=[...(d.sources||[]),x.id];save()}
function editNode(n){
let d=find(n),exclude=new Set([n])
for(let a of devices)if(exclude.has(a.parent))exclude.add(a.n)
modal('Properties',`<form onsubmit="event.preventDefault();editSave(${n})"><label>Name<input id="rename" required value="${esc(d.name)}"></label><label>IP<input id="newip" required value="${esc(d.ip)}"></label>${d.type?'':'<label>External TCP port<input type="number" min="1" max="65535" id="port" value="'+(d.port||'')+'"></label>'}${d.type?'<label>Parent<select id="parent">'+choices(devices.filter(x=>!exclude.has(x.n)),d.parent)+'</select></label>':''}${(d.sources||[]).map((x,i)=>`<label class="assign"><input id="src${i}" checked type="checkbox">${esc(x)}</label>`).join('')}<button>Apply</button></form>`)}
function editSave(n){
let d=find(n),p=d.type?find(+$('parent').value):null
if(p&&p.g!==d.g&&!confirm('Move entire branch and change client access?'))return
if(!d.type)d.port=+$('port').value;d.name=$('rename').value.trim();d.ip=$('newip').value.trim();d.sources=(d.sources||[]).filter((_,i)=>$('src'+i).checked)
if(p){let moved=new Set([n]);d.parent=p.n;for(let x of devices)if(moved.has(x.parent))moved.add(x.n)
devices=[...devices.filter(a=>!moved.has(a.n)),...devices.filter(a=>moved.has(a.n)).map(a=>({...a,g:p.g}))]}
save()}
const fields=['UISP_TOKEN','ZABBIX_TOKEN','WA_ID','WA_TOKEN','WA_TEMPLATE','WA_LANG','WA_VERSION']
function credentials(){
modal('API tokens / WhatsApp','<p>Blank fields keep current values. API hosts are fixed on the VPS.</p><form onsubmit="event.preventDefault();setKeys()">'+fields.map(k=>'<label>'+k+'<input autocomplete="off" type="'+(k.endsWith('TOKEN')?'password':'text')+'" id="'+k+'"></label>').join('')+'<label>Admin password<input required type="password" id="reauth"></label><button>Apply</button></form>')}
async function setKeys(){
let q={password:$('reauth').value}
for(let k of fields)q[k]=$(k).value.trim()
await api('keys',q);location.reload()}
