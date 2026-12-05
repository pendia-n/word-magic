import {DurableObject} from 'cloudflare:workers';
import {gameAuth,gameUser} from './auth.js';
import {begin,view,act,pass,rewardMilestones,rewardForLevel,upgrade,refreshDeck} from './game-public/rules.js';
const game='word-magic';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const wallet=(env,path,data)=>env.BALAGAN_WALLET.fetch(new Request('https://wallet.internal/'+path,{method:'POST',body:JSON.stringify({game,...data})}));
export default {
 async fetch(req,env){
  const url=new URL(req.url),path=url.pathname;
  if(path.startsWith('/auth/'))return await gameAuth(req,env,game)??json({},404);
  if(!path.startsWith('/api/'))return env.ASSETS.fetch(req);
  if(!['/api/session','/api/run','/api/start','/api/cast','/api/refresh'].includes(path))return json({},404);
  const isPost=path==='/api/start'||path==='/api/cast'||path==='/api/refresh';
  if(req.method!==(isPost?'POST':'GET'))return json({},405);
  if(isPost&&req.headers.get('Origin')!==url.origin)return json({},403);
  const user=await gameUser(req,env,game).catch(()=>null);
  if(path==='/api/session')return json({username:user?.username??null});
  if(!user)return json({error:'Sign in with Balagan to play the daily run.'},401);
  const day=new Date().toISOString().slice(0,10);
  const body=isPost?await req.json().catch(()=>null):null;
  return env.RUNS.get(env.RUNS.idFromName(user.id+':'+day)).fetch('https://run'+path,{method:'POST',body:JSON.stringify({id:user.id,body})});
 }
};
export class DailyRun extends DurableObject {
 constructor(ctx,env){
  super(ctx,env);this.sql=ctx.storage.sql;
  this.sql.exec('CREATE TABLE IF NOT EXISTS run (id INTEGER PRIMARY KEY, data TEXT NOT NULL)');
 }
 read(){const row=this.sql.exec('SELECT data FROM run WHERE id=1').toArray()[0];return row?JSON.parse(row.data):null;}
 save(r){this.sql.exec('INSERT OR REPLACE INTO run VALUES (1,?)',JSON.stringify(r));}
 async fetch(req){
  const path=new URL(req.url).pathname,{id,body}=await req.json();
  let run=this.read();
  if(path==='/api/start'&&run?.state?.ended){
   await this.alarm();run=this.read();
   if(rewardMilestones(run.state.cleared).some(at=>!run.paid.includes(at)))return json({error:'Your previous rewards are still settling. Please retry shortly.'},503);
   run={id,receipt:crypto.randomUUID(),paid:[],seq:run.seq+1};this.save(run);
  }
  if(path==='/api/start'&&!run?.state){
   if(!run){run={id,receipt:crypto.randomUUID(),paid:[],seq:0};this.save(run);}
   const response=await wallet(this.env,'entry',{userId:id,runId:run.receipt}).catch(()=>null);
   if(!response?.ok)return json({error:response?.status===402?'You need 15 Balagan tokens.':'Wallet unavailable. Try again.'},response?.status===402?402:503);
   run=this.read();
   if(!run.state){run.state=begin(crypto.getRandomValues(new Uint32Array(1))[0]);this.save(run);}
  }
  if(run?.state&&!run.state.handCards){upgrade(run.state);this.save(run);}
  const now=Date.now();
  if(run?.state&&!run.state.ended&&!run.deadline){
   run.deadline=now+7000;this.save(run);
  }
  if(run?.state&&!run.state.ended&&now>=run.deadline){
   pass(run.state);
   run.seq++;run.deadline=run.state.ended?null:now+7000;this.save(run);
  }else if(path==='/api/cast'){
   if(!run?.state||run.state.ended||body?.seq!==run.seq||(!['cast','discard'].includes(body?.action)&&body?.action!=='pass'))return json({error:'That hand has changed.'},409);
   if(body.action==='pass'){pass(run.state);run.seq++;run.deadline=run.state.ended?null:now+7000;this.save(run);}
   else{
    if(!act(run.state,body.choice,body.action))return json({error:'That hand has changed.'},409);
    if(body.action==='cast'||run.state.ended)run.deadline=run.state.ended?null:now+7000;
    run.seq++;this.save(run);
   }
  }
  if(path==='/api/refresh'){
   const reply=await this.ctx.blockConcurrencyWhile(async()=>{
    const current=this.read();
    if(!current?.state||current.state.ended||body?.seq!==current.seq)return json({error:'That hand has changed.'},409);
    if((current.state.refreshes??0)>=3)return json({error:'You have used all three refreshes this round.'},409);
    const attempt=current.refreshAttempt??{receipt:crypto.randomUUID(),seq:current.seq};current.refreshAttempt=attempt;this.save(current);
    const paid=await wallet(this.env,'word-refresh',{userId:id,runId:attempt.receipt}).catch(()=>null);
    if(!paid?.ok)return json({error:paid?.status===402?'You need 3 Balagan tokens.':'Refresh payment is pending. Retry to recover it.'},paid?.status===402?402:503);
    refreshDeck(current.state);current.seq++;current.deadline=Date.now()+7000;delete current.refreshAttempt;this.save(current);run=current;
    return null;
   });
   if(reply)return reply;
  }
  if(run?.state){
   const pending=rewardMilestones(run.state.cleared).some(at=>!run.paid.includes(at));
   const next=pending?Date.now()+100:!run.state.ended?run.deadline:null;
   if(next)await this.ctx.storage.setAlarm(next);
  }
  return json({run:run?.state?{...view(run.state),seq:run.seq,remaining:run.deadline?Math.max(0,run.deadline-Date.now()):0,credited:run.paid.reduce((n,at)=>n+rewardForLevel(at),0)}:null});
 }
 async alarm(){
  const run=this.read();
  if(!run?.state)return;
  if(!run.state.ended&&run.deadline&&Date.now()>=run.deadline){pass(run.state);run.seq++;run.deadline=run.state.ended?null:Date.now()+7000;this.save(run);}
  for(const at of rewardMilestones(run.state.cleared)){
   if(run.paid.includes(at))continue;
   const result=await wallet(this.env,'word-reward',{userId:run.id,runId:run.receipt,milestone:Number(at)}).catch(()=>null);
   if(result?.ok){
    const current=this.read();
    if(!current.paid.includes(at)){current.paid.push(at);this.save(current);}
   }
  }
  const current=this.read();
  const unpaid=rewardMilestones(current.state.cleared).some(at=>!current.paid.includes(at));
  if(!current.state.ended||unpaid)await this.ctx.storage.setAlarm(!current.state.ended?current.deadline:Date.now()+7000);
 }
}
