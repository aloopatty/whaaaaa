const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const db=JSON.parse(localStorage.even2||'{"me":"","cur":"₹","groups":[],"log":[]}');
let save=()=>localStorage.even2=JSON.stringify(db);
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const money=(c,n)=>{const[w,f]=M.fmt(Math.abs(n)).split('.');return c+Number(w).toLocaleString(c==='₹'?'en-IN':'en-US')+'.'+f};
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const CUR=['₹','$','€','£'].map(c=>[c,c]);
const opts=(l,cur)=>l.map(([v,t])=>`<option value="${v}"${String(v)===String(cur)?' selected':''}>${esc(t)}</option>`).join('');
const I={
groups:'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21v-2a5 5 0 015-5h4a5 5 0 015 5v2M16 3.5a4 4 0 010 7M18 14a5 5 0 014 5v2',
user:'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
activity:'M3 12h4l3-8 4 16 3-8h4',
account:'M12 22a10 10 0 100-20 10 10 0 000 20zM12 13a3 3 0 100-6 3 3 0 000 6zM6 19a7 5 0 0112 0',
plus:'M12 5v14M5 12h14',back:'M15 18l-6-6 6-6',
food:'M6 3v6a2 2 0 004 0V3M8 11v10M17 21V3c-4 3-4 9 0 11',
car:'M4 17v-5l2-5h12l2 5v5zM4 12h16M7 17v2M17 17v2',
fuel:'M5 21V4h9v17M3 21h13M5 10h9M14 8l5 4v6a2 2 0 01-3 0',
home:'M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6',
ticket:'M3 7h18v3a2 2 0 000 4v3H3v-3a2 2 0 000-4zM14 7v10',
trip:'M21 3L3 11l7 3 3 7zM10 14l11-11',
bill:'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6',
cash:'M2 6h20v12H2zM12 15a3 3 0 100-6 3 3 0 000 6z'};
const ic=n=>`<svg viewBox="0 0 24 24"><path d="${I[n]||I.bill}"/></svg>`;
const tile=n=>`<i class="tile">${ic(n)}</i>`;
const av=n=>`<i class="av" style="--h:${[...n].reduce((a,c)=>a+c.charCodeAt(0),0)*47%360}">${esc([...n][0].toUpperCase())}</i>`;
const cat=d=>(Object.entries({food:/\b(food|dinner|lunch|breakfast|chai|tea|coffee|lassi|snacks?|pizza)\b/i,fuel:/\b(fuel|petrol|diesel)\b/i,car:/\b(auto|cab|taxi|uber|ola|bus|train|flight|bike|scooty|parking)\b/i,home:/\b(hotel|hostel|room|rent|stay)\b/i,ticket:/\b(tickets?|movie|entry)\b/i}).find(([,r])=>r.test(d))||['bill'])[0];
const name=(g,i)=>i?g.m[i]:'You';
const bal=g=>M.balances(g.m.length,g.x);
const mine=g=>M.settle(bal(g)).filter(d=>!d.from||!d.to);
const amt=(label,c,n)=>`<span class="${n>0?'pos':'neg'}">${label}<strong>${money(c,n)}</strong></span>`;
const flat='<span class="mut">settled up</span>';
const row=(lead,title,sub,right='',href='')=>`<${href?`a href="${href}"`:'div'} class="row">${lead}<div><b>${title}</b><small>${sub}</small></div><em>${right}</em></${href?'a':'div'}>`;
const empty=t=>`<p class="mut pad">${t}</p>`;
const log=(text,i,c,net)=>db.log.unshift({at:Date.now(),text,i,c,net});
const say=t=>{$('#msg').textContent=t};
const person=(g,j)=>av(j?g.m[j]:db.me);
const faces=g=>`<span class="stack">${g.m.slice(0,5).map((m,j)=>person(g,j)).join('')}</span>`;
const seg=(id,list,cur)=>`<div class="seg" data-for="${id}">${list.map(([v,t])=>`<button data-v="${v}"${String(v)===String(cur)?' class="on"':''}>${t}</button>`).join('')}</div><input type="hidden" id="${id}" value="${cur}">`;
const wire=(id,fn)=>$$(`[data-for="${id}"] button`).forEach(b=>b.onclick=()=>{$('#'+id).value=b.dataset.v;$$(`[data-for="${id}"] button`).forEach(x=>x.classList.toggle('on',x===b));if(fn)fn()});
function shell(title,body,tab){
  const tabs=[['groups','groups'],['personal','wallet'],['friends','user'],['activity','activity'],['account','account']];
  $('#app').innerHTML=`<header>${tab?'':`<a class="ib" onclick="history.back()">${ic('back')}</a>`}<h1>${title}</h1></header><main>${body}</main>`+
  (tab?`${tab==='account'?'':`<a class="fab" href="#${tab==='personal'?'tx':'add'}">${ic('plus')}Add expense</a>`}<nav>${tabs.map(([t,i])=>`<a href="#${t}"${t===tab?' class="on"':''}>${ic(i)}${t[0].toUpperCase()+t.slice(1)}</a>`).join('')}</nav>`:'');
}
const overall=()=>{const t={};db.groups.forEach(g=>t[g.c]=(t[g.c]||0)+bal(g)[0]);
  const p=Object.entries(t).filter(e=>e[1]).map(([c,v])=>`${v>0?'you are owed':'you owe'} <span class="${v>0?'pos':'neg'}">${money(c,v)}</span>`);
  return `<p class="hero">${p.length?'Overall, '+p.join(' and '):'You’re all settled up.'}</p>`};

const T={
groups(){
  const t={[db.cur]:{owe:0,owed:0}};
  db.groups.forEach(g=>{const v=bal(g)[0],x=t[g.c]=t[g.c]||{owe:0,owed:0};if(v>0)x.owed+=v;else x.owe-=v});
  const cards=Object.entries(t).filter(([c,x])=>c===db.cur||x.owe||x.owed).map(([c,x])=>{
    const n=x.owed-x.owe,max=Math.max(x.owe,x.owed),w=v=>max?Math.max(4,v/max*100):100;
    return `<section class="card">${n?(n>0?'Overall, you are owed':'Overall, you owe'):x.owed?'Balanced overall':'You’re all even'}<p class="sum">${money(c,n)}</p><div class="bars"><i style="width:${w(x.owed)}%"></i><i style="width:${w(x.owe)}%"></i></div><div class="legend"><span>Owed to you ${money(c,x.owed)}</span><span>You owe ${money(c,x.owe)}</span></div></section>`}).join('');
  const list=db.groups.map(g=>{const v=bal(g)[0];return `<a class="gcard" href="#g/${g.id}"><i class="tile t-${g.t}">${ic(g.t)}</i><div><b>${esc(g.n)}</b>${faces(g)}</div><em>${v?amt(v>0?'you’re owed':'you owe',g.c,v):flat}</em></a>`}).join('');
  const h=new Date().getHours();
  shell('Even',`<p class="hero">${h<12?'Good morning':h<17?'Good afternoon':'Good evening'}, ${esc(db.me)}</p>${cards}`+(list?`<div class="sec"><h2>Your groups</h2><a href="#new">+ New group</a></div>${list}`:`<div class="zero"><h3>Start your first group</h3><p class="mut">A trip, a flat or one dinner: add friends, note who paid, and Even does the maths.</p><a class="btn" href="#new">Create a group</a></div>`),'groups')},
friends(){const f={};db.groups.forEach(g=>{
    g.m.slice(1).forEach(n=>(f[n]=f[n]||{g:[],t:{}}).g.push(g.n));
    mine(g).forEach(d=>{const t=f[g.m[d.from||d.to]].t;t[g.c]=(t[g.c]||0)+(d.from?d.a:-d.a)})});
  const list=Object.entries(f).map(([n,x])=>row(av(n),esc(n),esc(x.g.join(', ')),Object.entries(x.t).filter(e=>e[1]).map(([c,v])=>amt(v>0?'owes you':'you owe',c,v)).join('')||flat)).join('');
  shell('Friends',overall()+(list||empty('Friends appear here when you create a group.')),'friends')},
activity(){shell('Activity',db.log.map(l=>row(tile(l.i),esc(l.text),new Date(l.at).toLocaleString(undefined,{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}),l.net?amt(l.net>0?'you get back':'you owe',l.c,l.net):'')).join('')||empty('Your expenses and payments will show up here.'),'activity')},
account(){shell('Account',`${row(av(db.me),esc(db.me),'Your data stays on this phone')}<label>Your name<input id="nm" value="${esc(db.me)}"></label><label>Default currency<select id="cu">${opts(CUR,db.cur)}</select></label><button id="ok">Save changes</button>`,'account');
  $('#ok').onclick=()=>{db.me=$('#nm').value.trim()||db.me;db.cur=$('#cu').value;save();T.account()}},
new(){
  const picked=[],known=[...new Set(db.groups.flatMap(g=>g.m.slice(1)))];
  shell('New group',`<label>Group name<input id="gn" placeholder="e.g. Goa trip"></label><h2>Type</h2>${seg('gt',['trip','home','bill'].map((t,j)=>[t,ic(t)+['Trip','Home','Other'][j]]),'trip')}<h2>Currency</h2>${seg('gc',CUR,db.cur)}<h2>Who’s in?</h2><div class="add"><input id="gm" placeholder="Friend’s name" enterkeyhint="done"><button id="plus">Add</button></div><div id="tags"></div><p id="msg" class="mut pad"></p><button id="ok">Create group</button>`);
  wire('gt');wire('gc');
  const add=n=>{n=n.trim();if(!n)return;
    if([db.me,'you',...picked].some(p=>p.toLowerCase()===n.toLowerCase()))return say(n+' is already in the group.');
    picked.push(n);$('#gm').value='';say('');draw()};
  const draw=()=>{const more=known.filter(k=>!picked.includes(k));
    $('#tags').innerHTML=picked.map((n,j)=>`<div class="row">${av(n)}<div>${esc(n)}</div><button class="ghost" data-rm="${j}">Remove</button></div>`).join('')+(more.length?`<h2>Friends from other groups</h2><div class="seg">${more.map(k=>`<button data-k="${esc(k)}">+ ${esc(k)}</button>`).join('')}</div>`:'');
    $$('[data-rm]').forEach(b=>b.onclick=()=>{picked.splice(+b.dataset.rm,1);draw()});
    $$('[data-k]').forEach(b=>b.onclick=()=>add(b.dataset.k))};
  $('#plus').onclick=()=>add($('#gm').value);
  $('#gm').onkeydown=x=>{if(x.key==='Enter')add($('#gm').value)};
  draw();
  $('#ok').onclick=()=>{add($('#gm').value);const n=$('#gn').value.trim();
    if(!n||!picked.length)return say('Add a group name and at least one friend.');
    const g={id:Date.now(),n,t:$('#gt').value,c:$('#gc').value,m:['You',...picked],x:[]};db.groups.push(g);log(`You created the group “${n}”`,g.t);save();location.replace('#g/'+g.id)}},
add(){if(!db.groups.length)return location.replace('#new');
  if(db.groups.length===1)return location.replace('#e/'+db.groups[0].id);
  shell('Choose a group',db.groups.map(g=>row(tile(g.t),esc(g.n),g.m.length+' people','','#e/'+g.id)).join(''));
  $$('a.row').forEach(a=>a.onclick=e=>{e.preventDefault();location.replace(a.getAttribute('href'))})}
};

function group(g){
  const v=bal(g)[0];let month='';
  const list=g.x.map((e,i)=>[e,i]).sort((a,b)=>b[0].date.localeCompare(a[0].date)||b[1]-a[1]).map(([e,i])=>{
    const d=new Date(e.date+'T00:00'),mon=d.toLocaleDateString(undefined,{month:'long',year:'numeric'}),head=mon===month?'':`<h2>${month=mon}</h2>`;
    const date=`<i class="date">${d.toLocaleDateString(undefined,{month:'short'})}<b>${d.getDate()}</b></i>`,who=e.pd.map((x,j)=>x?j:-1).filter(j=>j>=0),net=e.pd[0]-e.s[0];
    if(e.pay)return head+`<div data-del="${i}">${row(date+tile('cash'),`${esc(name(g,who[0]))} paid ${esc(name(g,e.s.findIndex(x=>x)))}`,'Payment',`<strong>${money(g.c,e.a)}</strong>`)}</div>`;
    return head+row(date+tile(e.cat),esc(e.d),`${who.length>1?who.length+' people':esc(name(g,who[0]))} paid ${money(g.c,e.a)}`,net?amt(net>0?'you lent':'you borrowed',g.c,net):'<span class="mut">not involved</span>',`#e/${g.id}/${i}`)}).join('');
  shell(esc(g.n),`<section class="card">${faces(g)}<p class="sum">${v?money(g.c,v):'All even'}</p>${v?(v>0?'You are owed in this group':'You owe in this group'):'Nothing to settle right now.'}</section><div class="chips"><a class="btn" href="#s/${g.id}">Settle up</a><a class="btn ghost" href="#b/${g.id}">Balances</a></div>${list||'<div class="zero"><h3>No expenses yet</h3><p class="mut">Add the first one and Even keeps count.</p></div>'}<a class="fab low" href="#e/${g.id}">${ic('plus')}Add expense</a>`);
  $$('[data-del]').forEach(x=>x.onclick=()=>{if(confirm('Delete this payment?')){g.x.splice(+x.dataset.del,1);save();group(g)}});
}

function expense(g,i){
  const e=i===null?{d:'',a:0,p:0,k:'equal',date:today()}:g.x[i];
  const line=(j,control,share)=>`<label class="row">${person(g,j)}<div>${esc(name(g,j))}${share?`<small data-sh="${j}"></small>`:''}</div>${control}</label>`;
  const input=(c,v)=>`<input class="${c}" inputmode="decimal" placeholder="0" value="${esc(v||'')}">`;
  const hints={equal:'Tick everyone who shared this.',exact:'Enter each person’s share.',percent:'Percentages should add up to 100.',shares:'For example, 2 shares for a couple and 1 for a single.',adjust:'Enter any extras. The rest is split equally.'};
  shell(i===null?'Add expense':'Edit expense',`<div class="amount"><span>${g.c}</span><input id="a" inputmode="decimal" placeholder="0.00" value="${e.a?M.fmt(e.a):''}"></div>
  <div class="field"><i class="tile" id="ci">${ic(e.cat)}</i><input id="d" placeholder="What was it for?" value="${esc(e.d)}"></div>
  <h2>Paid by</h2>${seg('pb',[...g.m.map((m,j)=>[j,person(g,j)+esc(name(g,j))]),['m','Multiple people']],e.p)}<div id="pr"></div>
  <h2>Split</h2>${seg('sb',[['equal','Equally'],['exact','Exact amounts'],['percent','Percent'],['shares','Shares'],['adjust','Adjustment']],e.k)}<p class="mut pad" id="hint"></p><div id="sr"></div><p id="msg" class="mut pad"></p>
  <label>Date<input type="date" id="dt" value="${e.date}"></label><button id="ok">Save expense</button>${i===null?'':'<button class="ghost" id="rm">Delete expense</button>'}`);
  const calc=()=>{
    const a=M.parse($('#a').value),k=$('#sb').value,p=$('#pb').value;
    $$('[data-sh]').forEach(x=>x.textContent='');
    const read=s=>$$(s).map(x=>x.type==='checkbox'?(x.checked?'1':''):x.value.trim());
    const r=read('.sv'),pr=read('.pv'),num=v=>v===''?0:M.parse(v),total=l=>l.reduce((x,y)=>x+y,0);
    const w=r.map(num),pd=p==='m'?pr.map(num):g.m.map((m,j)=>j==p?a:0);
    const left=n=>money(g.c,n)+(n>0?' left to assign':' over the total');
    if(!a)return say('Enter an amount to see each share.');
    if(w.includes(null)||pd.includes(null))return say('Use numbers with up to 2 decimals.');
    if(total(pd)!==a)return say('Amounts paid: '+left(a-total(pd)));
    if(k==='exact'&&total(w)!==a)return say(left(a-total(w)));
    if(k==='percent'&&total(w)!==10000)return say('Percentages must add up to 100. Now: '+M.fmt(total(w)));
    const s=k==='adjust'?M.adjust(a,w):M.split(a,w);
    if(!s)return say(k==='adjust'?'Adjustments are more than the total.':'Choose at least one person.');
    $$('[data-sh]').forEach(x=>x.textContent=money(g.c,s[x.dataset.sh]));
    say('The split adds up to '+money(g.c,a)+'.');
    return{a,s,pd,p,pr,k,r};
  };
  const splitRows=()=>{const k=$('#sb').value,old=e.k===k&&e.r;$('#hint').textContent=hints[k];
    $('#sr').innerHTML=g.m.map((m,j)=>line(j,k==='equal'?`<input type="checkbox" class="sv"${!old||old[j]?' checked':''}>`:input('sv',old&&old[j]),true)).join('');calc()};
  const payRows=()=>{$('#pr').innerHTML=$('#pb').value==='m'?g.m.map((m,j)=>line(j,input('pv',e.pr&&e.pr[j]))).join(''):'';calc()};
  wire('pb',payRows);wire('sb',splitRows);
  $('main').oninput=x=>{if(x.target.id==='d')$('#ci').innerHTML=ic(cat(x.target.value));calc()};
  splitRows();payRows();
  $('#ok').onclick=()=>{const c=calc(),d=$('#d').value.trim();if(!c)return;if(!d)return say('Add a description.');
    const item={...c,d,cat:cat(d),date:$('#dt').value||today()};
    if(i===null)g.x.push(item);else g.x[i]={...item,id:g.x[i].id};
    log(`You ${i===null?'added':'updated'} “${d}” in “${g.n}”`,item.cat,g.c,item.pd[0]-item.s[0]);save();history.back()};
  if(i!==null)$('#rm').onclick=()=>{if(confirm('Delete this expense?')){g.x.splice(i,1);log(`You deleted “${e.d}” from “${g.n}”`,e.cat);save();history.back()}};
}

function settleUp(g){
  const due=M.settle(bal(g)),who=g.m.map((m,j)=>[j,name(g,j)]);
  shell('Settle up',(due.map((d,j)=>row(tile('cash'),`${esc(name(g,d.from))} → ${esc(name(g,d.to))}`,money(g.c,d.a),`<button data-j="${j}">Mark paid</button>`)).join('')||empty('Everyone is settled up.'))+
  `<h2>Record another payment</h2><label>From<select id="f">${opts(who,0)}</select></label><label>To<select id="t">${opts(who,1)}</select></label><label>Amount (${g.c})<input id="a" inputmode="decimal" placeholder="0.00"></label><p id="msg" class="mut pad"></p><button id="ok">Record payment</button>`);
  const pay=(from,to,a)=>{g.x.push({d:'Payment',pay:1,a,date:today(),pd:g.m.map((m,j)=>j===from?a:0),s:g.m.map((m,j)=>j===to?a:0)});
    log(`${name(g,from)} paid ${name(g,to)} ${money(g.c,a)} in “${g.n}”`,'cash');save()};
  $$('[data-j]').forEach(b=>b.onclick=()=>{const d=due[b.dataset.j];pay(d.from,d.to,d.a);settleUp(g)});
  $('#ok').onclick=()=>{const a=M.parse($('#a').value),f=+$('#f').value,t=+$('#t').value;
    if(!a||f===t)return say('Choose two different people and an amount.');pay(f,t,a);history.back()};
}

function balancesView(g){
  const b=bal(g);
  shell('Balances',g.m.map((m,j)=>row(av(name(g,j)),esc(name(g,j)),'',b[j]?amt(b[j]>0?'to receive':'to pay',g.c,b[j]):flat)).join('')+
  `<label>Add a friend<input id="nm" placeholder="Name"></label><p id="msg" class="mut pad"></p><button id="ok">Add to group</button><button class="ghost" id="rm">Leave group</button>`);
  $('#ok').onclick=()=>{const n=$('#nm').value.trim();if(!n||g.m.some(m=>m.toLowerCase()===n.toLowerCase()))return say('Enter a new name.');
    g.m.push(n);log(`You added ${n} to “${g.n}”`,g.t);save();balancesView(g)};
  $('#rm').onclick=()=>{if(confirm('Leave this group? It will be removed from this phone.')){db.groups.splice(db.groups.indexOf(g),1);save();history.go(-2)}};
}

function welcome(){
  $('#app').innerHTML=`<section class="welcome"><div class="logo">=</div><h1>Split fairly.<br>Stay friends.</h1><p class="mut">Track shared expenses and settle up, exact to the last paisa.</p><label>Your name<input id="nm" placeholder="What friends call you"></label><label>Currency<select id="cu">${opts(CUR,'₹')}</select></label><p id="msg" class="mut pad"></p><button id="ok">Get started</button></section>`;
  $('#ok').onclick=()=>{const n=$('#nm').value.trim();if(!n)return say('Enter your name to continue.');db.me=n;db.cur=$('#cu').value;save();render()};
}

function render(){
  if(!db.me)return welcome();
  const[r,id,i]=location.hash.slice(1).split('/'),g=db.groups.find(x=>x.id==id);
  scrollTo(0,0);
  if(g&&r==='g')group(g);else if(g&&r==='e')expense(g,i===undefined?null:+i);
  else if(g&&r==='s')settleUp(g);else if(g&&r==='b')balancesView(g);else(T[r]||T.groups).call(T);
}
onhashchange=render;render();
