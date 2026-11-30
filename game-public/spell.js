import {begin,act,view} from './rules.js?v=3';
const $=id=>document.getElementById(id);
const hue={Water:'#8bd5ed',Fire:'#ffa681',Earth:'#e5c286',Metal:'#d5d4ef',Wood:'#99d5a5'};
const symbols={Water:'💧',Fire:'🔥',Earth:'◈',Metal:'⛓',Wood:'🌿'};
const icons={Heal:'♨',Defend:'⛨',Attack:'⚔'};
let mode='',practice,state,busy=false,account=null,selected=null,fx;
function renderScene(canvas,seed,level=1,element='Fire'){
 const c=canvas.getContext('2d');
 let r=seed>>>0;
 const random=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296);
 const polygon=(points,color)=>{
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();
 };
 const sky=c.createLinearGradient(0,0,0,390);
 const palette=Math.floor(random()*320),ridge=(palette+48)%360;
 sky.addColorStop(0,'hsl('+palette+' 32% 15%)');sky.addColorStop(1,'hsl('+ridge+' 29% 43%)');
 c.fillStyle=sky;c.fillRect(0,0,820,390);
 for(let i=0;i<58;i++){c.fillStyle='rgba(255,236,200,'+(.15+random()*.55)+')';c.fillRect(random()*820,random()*200,1+random()*2,1+random()*2);}
 c.fillStyle='#f3dab0';c.beginPath();c.arc(70+random()*680,55+random()*55,32,0,Math.PI*2);c.fill();
 for(let layer=0;layer<3;layer++){
  const points=[[0,390]];
  for(let x=0;x<=840;x+=70)points.push([x,150+layer*33+random()*115]);
  points.push([840,390]);polygon(points,'hsl('+((ridge+layer*12)%360)+' 23% '+(28-layer*4)+'%)');
 }
 polygon([[85,390],[278,256],[545,256],[751,390]],'#342c47');
 c.strokeStyle='#b1899d';
 for(let i=0;i<5;i++){c.beginPath();c.ellipse(410,302,55+i*23,11+i*7,0,0,7);c.stroke();}
 const accent=hue[element],x=410,y=284,size=43+random()*45;
 c.fillStyle='#100f1f88';c.beginPath();c.ellipse(x,y+15,size*.88,15,0,0,7);c.fill();
 c.save();c.translate(x,y);c.shadowColor=accent;c.shadowBlur=18;
 const sides=5+Math.floor(random()*4);
 polygon(Array.from({length:sides},(_,i)=>{const a=i*Math.PI*2/sides;return [Math.cos(a)*size,-52+Math.sin(a)*size*.85];}),accent);
 c.shadowBlur=0;
 polygon([[-size*.76,0],[-size*.56,-58],[0,-90],[size*.54,-55],[size*.79,0],[0,18]],'hsl('+palette+' 22% 25%)');
 polygon([[0,-90],[size*.54,-55],[size*.79,0],[0,18]],'hsl('+ridge+' 25% 32%)');
 for(const dx of [-.23,.23]){c.fillStyle=accent;c.fillRect(dx*size-4,-53,10,6);}
 for(let i=0;i<3;i++){const side=i%2?-1:1;polygon([[side*size*.5,-18-i*22],[side*size*(1.04+random()*.28),-49-i*21],[side*size*.62,-4-i*22]],accent);}
 c.restore();
 c.font='700 15px system-ui';c.fillStyle='#fff0d4';c.fillText(window.balaganText?.('Level '+level)??'LEVEL '+level,19,29);
}
renderScene($('cover'),583201,1,'Fire');
async function api(path,body){
 const response=await fetch('/api/'+path,{cache:'no-store',...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
 const result=await response.json();
 if(!response.ok)throw Error(result.error||'The arena could not respond.');
 return result;
}
const announce=text=>{$('notice').textContent=text;};
let lastScene,lastLevel;
function draw(){
 $('intro').hidden=Boolean(mode);$('game').hidden=!mode;
 if(!mode)return;
 $('level').textContent='Level '+state.level+' / 100';
 $('mode').textContent=mode==='practice'?'Free practice':'Daily run · '+state.credited+' tokens credited';
 $('hp').textContent=state.hp+' / '+state.max+(state.playerShield?' · Ward '+state.playerShield:'');
 $('enemy').textContent=state.enemy+' / '+state.enemyMax+(state.enemyShield?' · Ward '+state.enemyShield:'');
 $('life').max=state.max;$('life').value=state.hp;
 $('foe').max=state.enemyMax;$('foe').value=state.enemy;
 $('events').textContent=state.log+(state.earned&&mode==='daily'?' · '+state.earned+' tokens earned.':'');
 $('hand').textContent=state.ended?(state.cleared===100?'All levels cleared':'Run ended'):
  state.cards.length+' in hand · '+state.deckLeft+' in draw pile';
 $('actions').hidden=state.ended;
 $('back').disabled=busy;
 updateSelection();
 if(lastScene!==state.scene||lastLevel!==state.level){renderScene($('arena'),state.scene,state.level,Object.keys(hue)[state.scene%5]);lastScene=state.scene;lastLevel=state.level;}
 $('cards').replaceChildren(...state.cards.map((spell,index)=>{
  const b=document.createElement('button'),title=document.createElement('strong'),caption=document.createElement('small');
  b.type='button';b.className='card';b.disabled=busy;b.setAttribute('aria-pressed',String(selected===index));b.style.setProperty('--spell',hue[spell.element]);
  title.textContent=symbols[spell.element]+' '+spell.name;caption.textContent=icons[spell.kind]+' '+spell.kind+' · '+spell.power;
  b.append(title,caption);b.onclick=()=>{selected=index;updateSelection();};return b;
 }));
}
function updateSelection(){
 const allowed=!busy&&selected!==null;
 $('discard').disabled=!allowed;$('cast').disabled=!allowed;
 Array.from($('cards').children).forEach((button,index)=>button.setAttribute('aria-pressed',String(index===selected)));
}
async function choose(action){
 if(busy||!mode||state.ended||selected===null)return;
 const choice=selected;
 busy=true;
 for(const button of $('cards').children)button.disabled=true;
 $('back').disabled=true;
 updateSelection();announce('');
 try{
  let next;
  if(mode==='practice'){
   act(practice,choice,action);
   next=view(practice);
  }else next=(await api('cast',{seq:state.seq,choice,action})).run;
  try{
   if(next.effects?.length){
    if(!fx){
     const {makeSpellEffects}=await import('./spell-fx.js?v=3');
     fx=makeSpellEffects($('vfx'));
    }
    for(const effect of next.effects)await fx.play(effect);
   }
  }finally{state=next;}
 }catch(error){
  announce(error.message);
  if(mode==='daily')try{state=(await api('run')).run??state;}catch{}
 }finally{busy=false;selected=null;draw();}
}
async function refresh(){
 try{
  const response=await api('session');account=response.username;
  $('account').textContent=account?'Signed in as '+account:'';
  $('signin').hidden=Boolean(account);$('daily').hidden=!account;
  if(account){
   const {run}=await api('run');
   $('daily').textContent=run?(run.ended?'View today’s result':'Resume daily run'):'Start daily run · 15 tokens';
  }
 }catch(error){$('account').textContent=error.message;$('signin').hidden=false;}
}
$('practice').onclick=()=>{practice=begin(crypto.getRandomValues(new Uint32Array(1))[0]);mode='practice';selected=null;state=view(practice);announce('');draw();};
$('daily').onclick=async()=>{
 if(busy)return;busy=true;$('daily').disabled=true;announce('');
 try{
  const saved=(await api('run')).run;
  if(!saved&&!window.confirm(window.balaganText?.('Spend 15 Balagan tokens on today’s run?')??'Spend 15 Balagan tokens on today’s run?'))return;
  state=saved??(await api('start',{})).run;selected=null;mode='daily';
 }catch(error){announce(error.message);}
 finally{busy=false;$('daily').disabled=false;draw();}
};
$('back').onclick=()=>{if(busy)return;mode='';draw();void refresh();};
$('discard').onclick=()=>void choose('discard');
$('cast').onclick=()=>void choose('cast');
void refresh();

// Canvas captions need a redraw when language changes.
document.addEventListener('balagan-language',()=>{lastScene=null;draw();});
