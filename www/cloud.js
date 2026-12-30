// Sign-in, sync and invites (Appwrite).
const aw=new Appwrite.Client().setEndpoint('https://sgp.cloud.appwrite.io/v1').setProject('6b3117d80022b9e9b2c3');
const auth=new Appwrite.Account(aw),fns=new Appwrite.Functions(aw);
db.base=db.base||{};
const uuid=()=>crypto.randomUUID();
const store=()=>{localStorage.even2=JSON.stringify(db)};
const route=()=>location.hash.slice(1).split('/')[0];
const FORMS=['e','tx','new','s','b','budget','goals','join'];
async function call(action,data={}){
  const r=await fns.createExecution({functionId:'even-api',body:JSON.stringify({action,...data})});
  let out={};try{out=JSON.parse(r.responseBody||'{}')}catch{}
  if(r.status==='failed'||r.responseStatusCode>=400)throw new Error(out.error||'Could not reach the server');
  return out;
}
const payload=(g,x)=>({id:x.id,d:x.d,a:x.a,cat:x.cat||'bill',date:x.date,k:x.k||'exact',pay:x.pay?1:0,
  shares:g.ids.map((m,j)=>({m,paid:x.pd[j]||0,owed:x.s[j]||0,input:JSON.stringify([x.r?.[j]||'',x.pr?.[j]||''])})).filter(s=>s.paid||s.owed||s.input!=='["",""]')});
const snap=g=>Object.fromEntries(g.x.map(x=>[x.id=x.id||uuid(),JSON.stringify(payload(g,x))]));
const sorted=o=>JSON.stringify(Object.entries(o).sort());
const dirty=g=>{const b=db.base[g.id];return !b||g.m.length!==b.ids.length||sorted(snap(g))!==sorted(b.x)};
async function push(g){
  const b=db.base[g.id],attempt=async f=>{try{await f();store()}catch(e){db.err=e.message}};
  for(let j=0;j<g.m.length;j++){g.ids[j]=g.ids[j]||uuid();
    if(!b.ids.includes(g.ids[j]))await attempt(async()=>{await call('addMember',{gid:g.id,id:g.ids[j],name:g.m[j]});b.ids.push(g.ids[j])})}
  const now=snap(g);
  for(const id in now)if(b.x[id]!==now[id])await attempt(async()=>{await call('save',{gid:g.id,item:JSON.parse(now[id])});b.x[id]=now[id]});
  for(const id in b.x)if(!(id in now))await attempt(async()=>{await call('delete',{gid:g.id,id});delete b.x[id]});
}
async function upload(g){
  g.cid=g.cid||uuid();g.ids=g.ids||g.m.map(()=>uuid());store();
  await call('create',{id:g.cid,ids:g.ids,name:g.n,type:g.t,currency:g.c,me:db.me,friends:g.m.slice(1)});
  const old=String(g.id);g.id=g.cid;g.cloud=true;db.base[g.id]={ids:g.ids.slice(),x:{}};
  if(location.hash.includes(old))history.replaceState(null,'',location.hash.replace(old,g.id));
  store();await push(g);
}
function apply(groups){
  for(const r of groups){
    const g=db.groups.find(x=>x.id===r.id);
    if(g&&dirty(g)||!g&&db.base[r.id])continue;   // keep changes not yet sent
    if(g)Object.assign(g,r);else db.groups.push(r);
    db.base[r.id]={ids:r.ids.slice(),x:snap(r)};
  }
  const live=new Set(groups.map(r=>r.id));
  db.groups=db.groups.filter(g=>!g.cloud||live.has(g.id));
  for(const id in db.base)if(!live.has(id))delete db.base[id];
}
async function syncPersonal(){
  const r=(await call('personal')).data;
  if(r&&db.pbase===undefined){const o=JSON.parse(r),seen=new Set((o.tx||[]).map(t=>t.id));o.tx=[...(o.tx||[]),...db.p.tx.filter(t=>!seen.has(t.id))];Object.assign(db.p,o)}
  else if(r&&r!==db.pbase&&JSON.stringify(db.p)===db.pbase)Object.assign(db.p,JSON.parse(r));
  const now=JSON.stringify(db.p);
  if(now!==r)await call('personal',{data:now});
  db.pbase=now;
}
let busy=null,again=false;
function sync(){
  if(!db.user||!navigator.onLine||FORMS.includes(route()))return Promise.resolve();
  if(busy){again=true;return busy}
  return busy=(async()=>{
    db.err='';const before=JSON.stringify([db.groups,db.p]);
    try{
      for(const g of db.groups.filter(g=>!g.cloud))await upload(g);
      for(const gid in db.base){const g=db.groups.find(x=>x.id===gid);if(g)await push(g);else{await call('leave',{gid});delete db.base[gid]}}
      const{groups}=await call('pull');
      if(!FORMS.includes(route())){apply(groups);await syncPersonal();db.synced=Date.now()}
    }catch(e){db.err=e.message}
    busy=null;store();
    if(JSON.stringify([db.groups,db.p])!==before&&!FORMS.includes(route())&&route()!=='account'){const y=scrollY;render();scrollTo(0,y)}
    if(again){again=false;await sync()}
  })();
}
const baseSave=save;save=()=>{baseSave();setTimeout(sync,400)};
addEventListener('online',sync);addEventListener('hashchange',()=>setTimeout(sync,50));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
setInterval(()=>{if(!document.hidden)sync()},30000);

function signOut(){db.user=null;db.groups=db.groups.filter(g=>!g.cloud);db.base={};delete db.pbase;store();T.account()}
const baseAccount=T.account;
T.account=()=>{
  baseAccount.call(T);
  $('main').insertAdjacentHTML('afterbegin',db.user
    ?`<h2>Sync</h2><p class="mut pad">Signed in as ${esc(db.user)}.${db.synced?' Last synced at '+new Date(db.synced).toLocaleTimeString()+'.':''} ${esc(db.err||'')}</p><button id="sy">Sync now</button><button class="ghost" id="so">Sign out</button><button class="ghost" id="da">Delete account</button>`
    :`<h2>Sync and share</h2><p class="mut pad">Sign in with your email to share groups with friends and keep your data across phones.</p><label>Email<input id="em" type="email" placeholder="you@example.com"></label><button id="sc">Email me a code</button><div id="cd" hidden><label>Code from the email<input id="otp" inputmode="numeric" autocomplete="one-time-code"></label><button id="vf">Verify and sync</button></div><p id="am" class="mut pad"></p>`);
  if(db.user){
    $('#sy').onclick=async()=>{await sync();T.account()};
    $('#so').onclick=async()=>{await auth.deleteSession({sessionId:'current'}).catch(()=>{});signOut()};
    $('#da').onclick=async()=>{if(!confirm('Delete your account? In shared groups your past entries stay under “Former member”.'))return;
      try{await call('deleteAccount');signOut()}catch(e){alert(e.message)}};
    return;
  }
  let token;const tell=t=>{$('#am').textContent=t};
  $('#sc').onclick=async()=>{const email=$('#em').value.trim();if(!email)return tell('Enter your email.');tell('Sending…');
    try{token=await auth.createEmailToken({userId:Appwrite.ID.unique(),email});$('#cd').hidden=false;tell('Check your email for the code.')}catch(e){tell(e.message)}};
  $('#vf').onclick=async()=>{try{
    await auth.deleteSession({sessionId:'current'}).catch(()=>{});
    await auth.createSession({userId:token.userId,secret:$('#otp').value.trim()});
    const u=await auth.get();if(!u.name)await auth.updateName({name:db.me}).catch(()=>{});
    db.user=u.email;store();tell('Syncing…');await sync();T.account()}catch(e){tell(e.message)}};
};
const baseGroup=group;
group=g=>{
  baseGroup(g);
  $('main .chips').insertAdjacentHTML('afterend','<button class="ghost" id="iv">Invite friends</button><p id="im" class="mut pad"></p>');
  $('#iv').onclick=async()=>{
    if(!db.user)return location.hash='#account';
    const tell=t=>{$('#im').textContent=t};
    try{tell('Creating a code…');if(!g.cloud)await sync();
      const{code}=await call('invite',{gid:g.id});
      const text=`Join “${g.n}” on Even: open the app, tap “Join a group” and enter ${code}`;
      navigator.clipboard?.writeText(code).catch(()=>{});
      $('#im').innerHTML=`Code <b>${esc(code)}</b> (copied, valid 7 days). <a href="https://wa.me/?text=${encodeURIComponent(text)}"><u>Send on WhatsApp</u></a>`;
    }catch(e){tell(e.message)}
  };
};
T.join=()=>{
  if(!db.user){shell('Join a group','<p class="mut pad">Sign in first, then come back to join.</p><a class="btn" href="#account">Sign in</a>');return}
  shell('Join a group','<label>Invite code<input id="jc" autocapitalize="off" autocomplete="off"></label><button id="jp">Find group</button><div id="jr"></div><p id="msg" class="mut pad"></p>');
  $('#jp').onclick=async()=>{const code=$('#jc').value.trim();say('Looking…');
    try{const p=await call('preview',{code});say('');
      $('#jr').innerHTML=`<h2>${esc(p.group)}</h2>`+(p.member?'<p class="mut pad">You are already in this group.</p>':
        (p.open.length?'<p class="mut pad">Are you one of these people?</p>':'')+p.open.map(m=>`<button class="ghost" data-c="${esc(m.id)}">I’m ${esc(m.name)}</button>`).join('')+'<button data-c="">Join as myself</button>');
      $$('[data-c]').forEach(b=>b.onclick=async()=>{try{const{id}=await call('join',{code,memberId:b.dataset.c||null,me:db.me});
        history.replaceState(null,'','#');await sync();location.hash='#g/'+id}catch(e){say(e.message)}});
    }catch(e){say(e.message)}};
};
const baseHome=T.groups;
T.groups=()=>{baseHome.call(T);$('main').insertAdjacentHTML('beforeend','<a class="btn ghost" href="#join">Join a group with a code</a>')};
render();sync();
