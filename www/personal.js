const P=db.p=Object.assign({tx:[],budget:0,cb:{},rec:[],goals:[],shares:true},db.p);
Object.assign(I,{wallet:'M3 7h16a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2h12M16 14h2',cart:'M3 4h2l2 11h11l2-8H6M9 20h.01M17 20h.01',heart:'M12 20l-8-8a5 5 0 017-7l1 1 1-1a5 5 0 017 7z',book:'M4 5a3 3 0 013-2h13v16H7a3 3 0 00-3 2zM4 5v16',bag:'M5 8h14l-1 13H6zM9 8a3 3 0 016 0',bolt:'M13 2L4 14h7l-1 8 9-12h-7z'});
const EXP={Food:'food',Groceries:'cart',Transport:'car',Rent:'home',Bills:'bolt',Shopping:'bag',Health:'heart',Fun:'ticket',Education:'book',Other:'bill'};
const INC={Salary:'cash',Allowance:'wallet',Freelance:'bag',Gift:'heart',Other:'bill'};
const PAY=['UPI','Cash','Card','Bank'].map(x=>[x,x]);
const FROM={food:'Food',car:'Transport',fuel:'Transport',home:'Rent',ticket:'Fun'};
let pm=today().slice(0,7),query='';
const icon=t=>(t.type==='i'?INC:EXP)[t.cat];
function entries(){
  const shared=P.shares?db.groups.filter(g=>g.c===db.cur).flatMap(g=>g.x.map((e,i)=>({e,i})).filter(({e})=>!e.pay&&e.s[0]>0).map(({e,i})=>({type:'e',a:e.s[0],cat:FROM[e.cat]||'Other',note:`${e.d} (your share in ${g.n})`,date:e.date,href:`#e/${g.id}/${i}`}))):[];
  return P.tx.map(t=>({...t,href:'#tx/'+t.id})).concat(shared);
}
const sum=(l,type)=>l.reduce((a,t)=>a+(t.type===type?t.a:0),0);
const shift=(m,n)=>{const[y,mo]=m.split('-').map(Number),d=new Date(y,mo-1+n,1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`};
const monthName=m=>new Date(m+'-01T00:00').toLocaleDateString(undefined,{month:'long',year:'numeric'});
const meter=(v,max)=>`<div class="meter${v>max?' over':''}"><i style="width:${max?Math.min(100,v/max*100):0}%"></i></div>`;
function repeat(){let n=0;P.rec.forEach(r=>M.due(r,today()).forEach(date=>{P.tx.push({id:`${r.id}-${date}`,type:r.type,a:r.a,cat:r.cat,note:r.note,pay:r.pay,date});r.last=date.slice(0,7);n++}));if(n)save()}

Object.assign(T,{
personal(){
  repeat();
  const all=entries(),list=all.filter(t=>t.date.startsWith(pm)).sort((a,b)=>b.date.localeCompare(a.date));
  const spent=sum(list,'e'),income=sum(list,'i'),now=today(),current=pm===now.slice(0,7),left=P.budget-spent;
  const prev=sum(all.filter(t=>t.date.startsWith(shift(pm,-1))&&(!current||t.date.slice(8)<=now.slice(8))),'e');
  const days=new Date(+pm.slice(0,4),+pm.slice(5),0).getDate()-+now.slice(8)+1;
  const tip=left<0?`Over budget by ${money(db.cur,left)}`:current?`${money(db.cur,Math.floor(left/days))} a day for ${days} days`:`${money(db.cur,left)} under budget`;
  const cats=Object.keys(EXP).map(c=>[c,sum(list.filter(t=>t.cat===c),'e')]).filter(([c,v])=>v||P.cb[c]).sort((a,b)=>b[1]-a[1]);
  shell('Personal',`<div class="month"><button class="ghost" id="prev" aria-label="Previous month">‹</button><b>${monthName(pm)}</b><button class="ghost" id="next" aria-label="Next month">›</button></div>
  <section class="card">Spent<p class="sum">${money(db.cur,spent)}</p>${P.budget?meter(spent,P.budget)+`<div class="legend"><span>${tip}</span><span>of ${money(db.cur,P.budget)}</span></div>`:''}<div class="legend"><span>Income ${money(db.cur,income)}</span><span>${income<spent?'Short by':'Saved'} ${money(db.cur,income-spent)}</span></div></section>
  ${prev?`<p class="mut pad">${spent>prev?'Up':'Down'} ${Math.round(Math.abs(spent-prev)*100/prev)}% from ${current?'this point in ':''}${monthName(shift(pm,-1))}.</p>`:''}
  <div class="chips"><a class="btn ghost" href="#budget">Budgets</a><a class="btn ghost" href="#rec">Repeats</a><a class="btn ghost" href="#goals">Goals</a></div>
  ${cats.length?'<h2>Where it went</h2>':''}${cats.map(([c,v])=>row(tile(EXP[c]),c,meter(v,P.cb[c]||spent),`<strong>${money(db.cur,v)}</strong>${P.cb[c]?'of '+money(db.cur,P.cb[c]):''}`)).join('')}
  <h2>Transactions</h2><input id="q" placeholder="Search note, category or payment" value="${esc(query)}"><div id="txs"></div>`,'personal');
  const draw=()=>{const q=query.toLowerCase();let day='';
    $('#txs').innerHTML=list.filter(t=>`${t.note} ${t.cat} ${t.pay||''}`.toLowerCase().includes(q)).map(t=>{
      const head=t.date===day?'':`<h2>${new Date((day=t.date)+'T00:00').toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'})}</h2>`;
      return head+row(tile(icon(t)),esc(t.note||t.cat),`${t.cat}${t.pay?', '+t.pay:''}`,`<strong class="${t.type==='i'?'pos':''}">${t.type==='i'?'+':''}${money(db.cur,t.a)}</strong>`,t.href)}).join('')||empty(list.length?'Nothing matches that search.':'No entries this month. Tap Add to record one.')};
  draw();
  $('#q').oninput=x=>{query=x.target.value;draw()};
  $('#prev').onclick=()=>{pm=shift(pm,-1);T.personal()};
  $('#next').onclick=()=>{pm=shift(pm,1);T.personal()};
},
tx(){
  const id=location.hash.split('/')[1],old=P.tx.find(t=>String(t.id)===id);
  const t=old||{type:'e',a:0,cat:'Food',note:'',pay:'UPI',date:today()};
  shell(old?'Edit entry':'New entry',`${seg('ty',[['e','Expense'],['i','Income']],t.type)}<div class="amount"><span>${db.cur}</span><input id="a" inputmode="decimal" placeholder="0.00" value="${t.a?M.fmt(t.a):''}"></div><h2>Category</h2><div id="cats"></div><label>Note<input id="n" placeholder="Optional" value="${esc(t.note)}"></label><h2>Paid with</h2>${seg('pw',PAY,t.pay)}<label>Date<input type="date" id="dt" value="${t.date}"></label>${old?'':'<label class="row"><div>Repeat every month</div><input type="checkbox" id="rp"></label>'}<p id="msg" class="mut pad"></p><button id="ok">Save</button>${old?'<button class="ghost" id="rm">Delete</button>':''}`);
  const cats=()=>{const set=$('#ty').value==='i'?INC:EXP,was=$('#ct')?$('#ct').value:t.cat;
    $('#cats').innerHTML=seg('ct',Object.entries(set).map(([c,i])=>[c,ic(i)+c]),set[was]?was:Object.keys(set)[0]);wire('ct')};
  wire('ty',cats);wire('pw');cats();
  $('#ok').onclick=()=>{const a=M.parse($('#a').value);if(!a)return say('Enter an amount above zero.');
    const item={id:old?old.id:Date.now(),type:$('#ty').value,a,cat:$('#ct').value,note:$('#n').value.trim(),pay:$('#pw').value,date:$('#dt').value||today()};
    if(old)P.tx[P.tx.indexOf(old)]=item;
    else{P.tx.push(item);if($('#rp').checked)P.rec.push({...item,day:+item.date.slice(8),last:item.date.slice(0,7)})}
    pm=item.date.slice(0,7);save();history.back()};
  if(old)$('#rm').onclick=()=>{if(confirm('Delete this entry?')){P.tx.splice(P.tx.indexOf(old),1);save();history.back()}};
},
budget(){
  const field=(id,label,v)=>`<label>${label}<input id="${id}" inputmode="decimal" placeholder="No limit" value="${v?M.fmt(v):''}"></label>`;
  shell('Budgets',`<p class="mut pad">Monthly limits. Leave a box empty for no limit.</p>${field('total','All spending',P.budget)}${Object.keys(EXP).map(c=>field('c-'+c,c,P.cb[c])).join('')}<label class="row"><div>Count my share of group expenses</div><input type="checkbox" id="sh"${P.shares?' checked':''}></label><p id="msg" class="mut pad"></p><button id="ok">Save budgets</button>`);
  $('#ok').onclick=()=>{const val=i=>{const v=$('#'+i).value.trim();return v?M.parse(v):0};
    const budget=val('total'),cb={};let bad=budget===null;
    Object.keys(EXP).forEach(c=>{const v=val('c-'+c);if(v===null)bad=true;else if(v)cb[c]=v});
    if(bad)return say('Use numbers with up to 2 decimals.');
    Object.assign(P,{budget,cb,shares:$('#sh').checked});save();history.back()};
},
rec(){
  shell('Repeats',P.rec.map((r,j)=>row(tile(icon(r)),esc(r.note||r.cat),`${money(db.cur,r.a)} on day ${r.day} of each month`,`<button data-j="${j}">Stop</button>`)).join('')||empty('Tick “Repeat every month” when you add rent, a subscription or a salary.'));
  $$('[data-j]').forEach(b=>b.onclick=()=>{if(confirm('Stop repeating this?')){P.rec.splice(+b.dataset.j,1);save();T.rec()}});
},
goals(){
  shell('Savings goals',P.goals.map((o,j)=>`<div class="gcard"><div><b>${esc(o.n)}</b><small>${money(db.cur,o.saved)} of ${money(db.cur,o.t)}</small>${meter(Math.min(o.saved,o.t),o.t)}<div class="add"><input id="g${j}" inputmode="decimal" placeholder="Amount"><button data-add="${j}">Save</button><button class="ghost" data-del="${j}">Delete</button></div></div></div>`).join('')+`<h2>New goal</h2><label>Name<input id="gn" placeholder="e.g. Laptop"></label><label>Target<input id="gt" inputmode="decimal" placeholder="0.00"></label><p id="msg" class="mut pad"></p><button id="ok">Add goal</button>`);
  $$('[data-add]').forEach(b=>b.onclick=()=>{const v=M.parse($('#g'+b.dataset.add).value);if(!v)return say('Enter an amount to put aside.');P.goals[b.dataset.add].saved+=v;save();T.goals()});
  $$('[data-del]').forEach(b=>b.onclick=()=>{if(confirm('Delete this goal?')){P.goals.splice(+b.dataset.del,1);save();T.goals()}});
  $('#ok').onclick=()=>{const n=$('#gn').value.trim(),t=M.parse($('#gt').value);if(!n||!t)return say('Add a name and a target.');P.goals.push({n,t,saved:0});save();T.goals()};
}
});

const account=T.account;
T.account=()=>{account.call(T);
  $('main').insertAdjacentHTML('beforeend',`<h2>Your data</h2><button class="ghost" id="csv">Copy personal entries as CSV</button><button class="ghost" id="bk">Copy full backup</button><label>Restore<textarea id="rs" rows="3" placeholder="Paste a backup here"></textarea></label><button class="ghost" id="rb">Restore backup</button><p id="msg" class="mut pad"></p>`);
  const copy=text=>navigator.clipboard.writeText(text).then(()=>say('Copied to clipboard.'),()=>say('Could not copy.'));
  $('#csv').onclick=()=>copy(['date,type,category,amount,paid with,note',...entries().map(t=>[t.date,t.type==='i'?'income':'expense',t.cat,M.fmt(t.a),t.pay||'',`"${t.note.replace(/"/g,'""')}"`].join(','))].join('\n'));
  $('#bk').onclick=()=>copy(JSON.stringify(db));
  $('#rb').onclick=()=>{try{const d=JSON.parse($('#rs').value);if(!d.me||!Array.isArray(d.groups)||!Array.isArray(d.log))throw 0;
    if(confirm('Replace everything on this phone with this backup?')){localStorage.even2=JSON.stringify(d);location.reload()}}catch{say('That is not an Even backup.')}};
};
repeat();render();
