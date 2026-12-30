import{Client,TablesDB,Users,Query,ID}from'node-appwrite';
import{createHash,randomBytes}from'node:crypto';
const D=process.env.EVEN_DATABASE_ID||'even_main';
const sha=s=>createHash('sha256').update(String(s)).digest('hex');
const fail=(m,c=400)=>{throw Object.assign(new Error(m),{c})};
const iso=()=>new Date().toISOString();
const txt=(v,n)=>String(v||'').trim().slice(0,n)||fail('Missing text');
export default async({req,res,error})=>{try{
const uid=req.headers['x-appwrite-user-id']||fail('Sign in first',401);
const client=new Client().setEndpoint(process.env.APPWRITE_FUNCTION_API_ENDPOINT).setProject(process.env.APPWRITE_FUNCTION_PROJECT_ID).setKey(req.headers['x-appwrite-key']);
const db=new TablesDB(client),b=JSON.parse(req.bodyText||'{}'),g=b.gid;
const list=async(t,...q)=>(await db.listRows({databaseId:D,tableId:t,queries:[...q,Query.limit(5000)]})).rows;
const find=(t,id)=>db.getRow({databaseId:D,tableId:t,rowId:id}).catch(()=>null);
const op=(action,tableId,rowId,data)=>({action,databaseId:D,tableId,rowId,data});
const commit=async operations=>{const{$id:transactionId}=await db.createTransaction({});await db.createOperations({transactionId,operations});await db.updateTransaction({transactionId,commit:true})};
const members=id=>list('members',Query.equal('group_id',id));
const mine=ms=>ms.find(m=>m.user_id===uid&&!m.left_at);
const guard=async()=>{const ms=await members(g);if(!mine(ms))fail('Not in this group',403);return ms};
const person=(gid,id,name,user_id=null,role='member')=>op('create','members',id,{group_id:gid,user_id,name:txt(name,60),role,rev:0,left_at:null});
const view=async id=>{
const[row,ms,xs,ss]=await Promise.all([find('groups',id),members(id),list('expenses',Query.equal('group_id',id),Query.isNull('deleted_at')),list('expense_shares',Query.equal('group_id',id))]);
const me=mine(ms),order=[me,...ms.filter(m=>m!==me)];
return{id,cloud:true,n:row.name,t:row.type,c:row.currency,ids:order.map(m=>m.$id),m:order.map(m=>m===me?'You':m.name),x:xs.map(e=>{
const sh=order.map(m=>ss.find(s=>s.expense_id===e.$id&&s.member_id===m.$id)||{}),pd=sh.map(s=>Number(s.paid||0)),inp=sh.map(s=>JSON.parse(s.input||'["",""]'));
const x={id:e.$id,d:e.description,a:Number(e.amount),cat:e.category,date:e.spent_on.slice(0,10),pd,s:sh.map(s=>Number(s.owed||0))};
return e.kind==='payment'?{...x,pay:1}:{...x,k:e.split_type,r:inp.map(i=>i[0]),pr:inp.map(i=>i[1]),p:pd.filter(Boolean).length>1?'m':String(pd.findIndex(Boolean))}})}};
const invite=async()=>{const[i]=await list('invites',Query.equal('token_hash',sha(b.code)));if(!i||i.revoked||Date.parse(i.expires_at)<Date.now()||i.uses>=i.max_uses)fail('This invite code no longer works');return i};
switch(b.action){
case'pull':{const rows=await list('members',Query.equal('user_id',uid),Query.isNull('left_at'));return res.json({groups:await Promise.all(rows.map(m=>view(m.group_id)))})}
case'create':{if(!await find('groups',b.id))await commit([op('create','groups',b.id,{name:txt(b.name,80),type:txt(b.type,30),currency:txt(b.currency,8),rev:0,created_by:uid,created_at:iso()}),person(b.id,b.ids[0],b.me,uid,'owner'),...b.friends.map((f,j)=>person(b.id,b.ids[j+1],f))]);return res.json({})}
case'addMember':{await guard();if(!await find('members',b.id))await commit([person(g,b.id,b.name)]);return res.json({})}
case'save':{const ms=await guard(),x=b.item,sh=x.shares,int=v=>Number.isInteger(v)&&v>=0,sum=k=>sh.reduce((t,s)=>t+s[k],0);
if(!Number.isInteger(x.a)||x.a<1||x.a>1e11||!sh.every(s=>int(s.paid)&&int(s.owed)&&ms.some(m=>m.$id===s.m))||sum('paid')!==x.a||sum('owed')!==x.a)fail('Shares must add up to the amount');
const old=await find('expenses',x.id);if(old&&old.group_id!==g)fail('Wrong group',403);
const prev=await list('expense_shares',Query.equal('expense_id',x.id));
await commit([op('upsert','expenses',x.id,{group_id:g,kind:x.pay?'payment':'expense',description:txt(x.d,200),category:txt(x.cat,60),amount:x.a,spent_on:x.date+'T00:00:00.000+00:00',split_type:['equal','percent','shares','adjust'].includes(x.k)?x.k:'exact',version:(old?.version||0)+1,last_op:ID.unique(),rev:Date.now(),updated_by:uid,updated_at:iso(),deleted_at:null}),
...prev.map(s=>op('delete','expense_shares',s.$id)),
...sh.map(s=>op('create','expense_shares',ID.unique(),{expense_id:x.id,group_id:g,member_id:s.m,paid:s.paid,owed:s.owed,input:String(s.input||'').slice(0,200)}))]);return res.json({})}
case'delete':{await guard();const old=await find('expenses',b.id);if(old&&old.group_id===g&&!old.deleted_at)await commit([op('update','expenses',b.id,{deleted_at:iso(),updated_by:uid,updated_at:iso()})]);return res.json({})}
case'invite':{await guard();const code=randomBytes(9).toString('base64url');await commit([op('create','invites',ID.unique(),{group_id:g,token_hash:sha(code),created_by:uid,expires_at:new Date(Date.now()+7*864e5).toISOString(),max_uses:20,uses:0,revoked:false})]);return res.json({code})}
case'preview':{const i=await invite(),row=await find('groups',i.group_id),ms=await members(i.group_id);return res.json({group:row.name,member:!!mine(ms),open:ms.filter(m=>!m.user_id&&!m.left_at).map(m=>({id:m.$id,name:m.name}))})}
case'join':{const i=await invite(),ms=await members(i.group_id),was=ms.find(m=>m.user_id===uid);
if(!mine(ms)){const claim=ms.find(m=>m.$id===b.memberId&&!m.user_id&&!m.left_at);if(b.memberId&&!claim&&!was)fail('That name is already taken');
await commit([was?op('update','members',was.$id,{left_at:null}):claim?op('update','members',claim.$id,{user_id:uid}):person(i.group_id,ID.unique(),b.me,uid),op('update','invites',i.$id,{uses:i.uses+1})])}
return res.json({id:i.group_id})}
case'leave':{const me=mine(await members(g));if(me)await commit([op('update','members',me.$id,{left_at:iso()})]);return res.json({})}
case'personal':{const row=await find('personal_settings',uid);if(b.data!==undefined)await db.upsertRow({databaseId:D,tableId:'personal_settings',rowId:uid,data:{user_id:uid,data:String(b.data),updated_at:iso()}});return res.json({data:row?.data??null})}
case'deleteAccount':{for(const m of await list('members',Query.equal('user_id',uid)))await db.updateRow({databaseId:D,tableId:'members',rowId:m.$id,data:{user_id:null,name:'Former member',left_at:iso()}});await db.deleteRow({databaseId:D,tableId:'personal_settings',rowId:uid}).catch(()=>{});await new Users(client).delete({userId:uid});return res.json({})}
default:fail('Unknown action')}
}catch(e){error(e.stack||e.message);return res.json({error:e.c?e.message:'Server error'},e.c||500)}};
