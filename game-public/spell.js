import {begin,act,view,pass} from './rules.js?v=9';
const $=id=>document.getElementById(id);
const hue={Water:'#8bd5ed',Fire:'#ffa681',Earth:'#e5c286',Metal:'#d5d4ef',Wood:'#99d5a5'};
const symbols={Water:'💧',Fire:'🔥',Earth:'◈',Metal:'⛓',Wood:'🌿'};
const icons={Heal:'♨',Defend:'⛨',Attack:'⚔'};
let mode='',practice,state,busy=false,account=null,selected=null,fx;
function renderScene(canvas,seed,level=1,element='Fire',attack=0){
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
 c.save();c.translate(x,y+Math.sin(attack*Math.PI)*18);c.scale(1+Math.sin(attack*Math.PI)*.24,1+Math.sin(attack*Math.PI)*.24);c.shadowColor=accent;c.shadowBlur=18;
 const dark='hsl('+palette+' 28% 22%)', light='hsl('+ridge+' 30% 46%)';
 const scale=.86+size/240;
 c.scale(scale,scale);
 const oval=(x,y,w,h,fill,angle=0)=>{
  c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fillStyle=fill;c.fill();
 };
 const facets=(x,y,w,h,n,fill)=>{
  polygon(Array.from({length:n},(_,i)=>{const a=i*Math.PI*2/n;return [x+Math.cos(a)*w,y+Math.sin(a)*h];}),fill);
 };
 const lineRoot=side=>{
  c.lineWidth=5;c.strokeStyle=accent;c.beginPath();c.moveTo(side*13,-49);
  c.quadraticCurveTo(side*26,-7,side*52,11);c.stroke();
 };
 const family=(level-1)%12;
 if(family===0){
  for(const side of [-1,1]){
   polygon([[0,-69],[side*86,-133],[side*69,-79],[side*102,-53],[side*55,-49],[side*23,-21]],dark);
   polygon([[side*18,-62],[side*86,-133],[side*54,-67],[side*95,-54]],light);
  }
  facets(0,-54,28,44,5,accent);facets(0,-60,20,34,5,dark);oval(0,-66,10,4,accent);
 }else if(family===1){
  for(const side of [-1,1]){
   oval(side*25,-11,15,34,dark,.24*side);facets(side*46,-48,23,37,6,light);
   facets(side*29,-86,29,25,5,accent);facets(side*29,-87,23,20,5,dark);
  }
  facets(0,-49,36,47,6,dark);facets(0,-102,23,27,6,light);oval(0,-101,12,4,accent);
 }else if(family===2){
  c.lineWidth=7;c.strokeStyle=light;
  for(let i=0;i<7;i++){
   c.beginPath();c.moveTo(0,-64);
   const ex=(i-3)*22;c.bezierCurveTo(ex,-57,ex*.65,0,ex*1.1,13);c.stroke();
   oval(ex*1.1,13,3,7,accent);
  }
  oval(0,-84,48,29,light);oval(0,-71,40,20,dark);oval(0,-81,14,9,accent);
 }else if(family===3){
  for(let i=0;i<9;i++){
   const angle=i*Math.PI*2/9;
   const ex=Math.cos(angle)*62,ey=-60+Math.sin(angle)*63;
   facets(ex,ey,9+random()*11,11+random()*10,i%2?3:5,i%2?accent:light);
  }
  facets(0,-59,32,49,6,light);facets(0,-59,20,39,5,dark);facets(0,-59,9,15,4,accent);
 }else if(family===4){
  // A many-eyed guardian: a ring of distinct lenses around a plated core.
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,ex=Math.cos(a)*57,ey=-67+Math.sin(a)*48;
   oval(ex,ey,13,9,i%2?light:dark,a);oval(ex,ey,5,5,accent,a);
  }
  facets(0,-62,39,48,8,light);facets(0,-64,27,36,7,dark);facets(0,-67,12,16,5,accent);
 }else if(family===5){
  facets(0,-57,29,53,6,dark);
  for(const side of [-1,1]){
   const limb=side*48;
   polygon([[0,-73],[limb,-110],[side*74,-53],[limb,-18],[side*12,-45]],light);
   facets(side*57,-67,12,17,5,accent);
   lineRoot(side);
  }
  oval(0,-78,9,13,accent);
 }else if(family===6){
  const mantle=c.createLinearGradient(-57,-40,57,-115);
  mantle.addColorStop(0,dark);mantle.addColorStop(.7,light);mantle.addColorStop(1,accent);
  polygon([[-55,-40],[-38,-115],[0,-137],[38,-115],[55,-40],[0,-15]],mantle);
  for(const side of [-1,1]){
   polygon([[side*5,-93],[side*39,-105],[side*45,-76],[side*10,-68]],dark);
   oval(side*22,-89,7,3,accent);
  }
 }else if(family===7){
  for(const side of [-1,1]){
   oval(side*55,-65,38,12,light,.53*side);
   oval(side*72,-103,15,34,accent,.65*side);
   facets(side*28,-46,17,28,6,dark);
  }
  facets(0,-76,40,44,6,dark);oval(0,-74,19,21,light);oval(0,-74,8,13,accent);
 }else if(family===8){
  // Antlered stone beast with a broad, unmistakable profile.
  for(const side of [-1,1]){
   polygon([[side*20,-87],[side*49,-135],[side*44,-86],[side*77,-119],[side*62,-67],[side*22,-52]],accent);
   oval(side*25,-19,16,26,dark,.24*side);
  }
  facets(0,-68,48,43,7,light);facets(0,-69,35,32,6,dark);oval(-13,-75,6,4,accent);oval(13,-75,6,4,accent);
 }else if(family===9){
  // Floating lantern spirit, framed by orbiting shards.
  for(let i=0;i<6;i++){const a=i*Math.PI/3;facets(Math.cos(a)*65,-74+Math.sin(a)*48,9,20,4,i%2?accent:light);}
  const glow=c.createRadialGradient(0,-77,8,0,-77,54);glow.addColorStop(0,accent);glow.addColorStop(.55,light);glow.addColorStop(1,dark);
  oval(0,-77,39,54,glow);facets(0,-76,22,36,6,dark);oval(0,-83,9,5,accent);
 }else if(family===10){
  // Coiled serpent body, head, and bright fangs.
  c.lineWidth=21;c.lineCap='round';c.strokeStyle=light;c.beginPath();c.moveTo(-52,-20);c.bezierCurveTo(-74,-108,72,-126,46,-46);c.bezierCurveTo(35,-7,-13,-4,-27,-38);c.stroke();
  c.lineWidth=9;c.strokeStyle=dark;c.beginPath();c.moveTo(-52,-20);c.bezierCurveTo(-74,-108,72,-126,46,-46);c.bezierCurveTo(35,-7,-13,-4,-27,-38);c.stroke();
  facets(45,-51,28,21,6,accent);oval(51,-55,5,3,'#fff0d4');oval(51,-55,2,2,dark);
 }else if(family===11){
  // Tall crowned mage with layered robe and floating hands.
  facets(0,-55,37,56,6,dark);facets(0,-99,32,25,5,accent);
  polygon([[-37,-110],[-23,-142],[0,-126],[24,-146],[39,-110],[22,-103],[0,-116],[-22,-101]],light);
  for(const side of [-1,1]){oval(side*54,-62,15,20,accent);lineRoot(side);facets(side*45,-83,13,13,5,light);}
  oval(0,-102,11,5,'#fff0d4');
 }else{
  c.lineWidth=10;c.strokeStyle=light;c.beginPath();c.moveTo(-49,-14);
  c.bezierCurveTo(45,34,66,-61,-8,-57);c.bezierCurveTo(-66,-51,-47,-118,20,-109);c.stroke();
  facets(26,-110,28,14,5,dark);
  polygon([[4,-112],[10,-141],[16,-112],[27,-111],[35,-138],[39,-109]],accent);
  oval(33,-112,7,3,accent);
 }
 c.restore();
 c.font='700 15px system-ui';c.fillStyle='#fff0d4';c.fillText(window.balaganText?.('Level {count}',{count:level})??'LEVEL '+level,19,29);
}
renderScene($('cover'),583201,1,'Fire');
async function api(path,body){
 const response=await fetch('/api/'+path,{cache:'no-store',...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
 const result=await response.json();
 if(!response.ok)throw Error(result.error||'The arena could not respond.');
 return result;
}
const announce=text=>{$('notice').textContent=text;};
let lastScene,lastLevel,adGeneration=0,adTimer;
const backdropAds=Array.from({length:2},(_,i)=>{const a=document.createElement('a');a.hidden=true;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label','Sponsored');a.style.cssText='position:absolute;'+(i?'right':'left')+':3%;top:32%;width:17%;height:43%;z-index:1;border:3px solid #6b5260;background:#e8ddcb;box-shadow:0 3px 12px #0008';$('stage').append(a);return a;});
async function roundAd(){
 const generation=++adGeneration;clearTimeout(adTimer);backdropAds.forEach(a=>{a.hidden=true;a.replaceChildren();});
 if(Math.random()>.35)return;
 const expires=performance.now()+15000;
 try{const response=await fetch('https://balagan.live/api/sponsors/feed?scope=game');const {rows=[]}=await response.json();const pool=rows.filter(row=>row.count&&/^https:\/\//i.test(row.link)&&(!row.ends||row.ends*1000>Date.now()));if(generation!==adGeneration||performance.now()>=expires)return;
 const count=Math.min(pool.length,Math.random()<.5?1:2);
 for(let i=0;i<count;i++){const row=pool.splice(Math.floor(Math.random()*pool.length),1)[0],a=backdropAds[i],img=document.createElement('img');img.src='https://balagan.live/api/sponsors/media?id='+encodeURIComponent(row.id)+'&n=0';img.alt='Sponsored';img.style.cssText='width:100%;height:100%;object-fit:contain';a.href=row.link;a.append(img);a.hidden=false;}
 adTimer=setTimeout(()=>backdropAds.forEach(a=>a.hidden=true),Math.max(0,expires-performance.now()));}catch{}
}
async function playEffects(next){
 if(!next.effects?.length)return;
 if(!fx){const {makeSpellEffects}=await import('./spell-fx.js?v=3');fx=makeSpellEffects($('vfx'));}
 for(const effect of next.effects){
  if(effect.side==='rival'&&effect.kind==='Attack'){
   const scene=lastScene??state.scene,level=lastLevel??state.level,element=Object.keys(hue)[scene%5];
   await Promise.all([fx.play(effect),new Promise(resolve=>{let start;function lunge(t){start??=t;const p=Math.min(1,(t-start)/900);renderScene($('arena'),scene,level,element,p);if(p<1)requestAnimationFrame(lunge);else resolve();}requestAnimationFrame(lunge);})]);
  }else await fx.play(effect);
 }
}

function draw(){
 $('intro').hidden=Boolean(mode);$('game').hidden=!mode;
 if(!mode){++adGeneration;backdropAds.forEach(a=>a.hidden=true);return;}
 $('level').textContent=(window.balaganText?.('Level {count}',{count:state.level})??'Level '+state.level);
 $('mode').textContent=mode==='practice'?'Free practice':'Paid run · '+state.credited+' tokens credited';
 $('hp').textContent=state.hp+' / '+state.max+(state.playerShield?' · Ward '+state.playerShield:'');
 $('enemy').textContent=state.enemy+' / '+state.enemyMax+(state.enemyShield?' · Ward '+state.enemyShield:'');
 $('life').max=state.max;$('life').value=state.hp;
 $('foe').max=state.enemyMax;$('foe').value=state.enemy;
 $('life').style.width=(100*state.max/state.enemyMax)+'%';
 $('events').textContent=state.log+(state.earned&&mode==='daily'?' · '+state.earned+' tokens earned.':'');
 $('hand').textContent=state.ended?'Run ended':
  state.cards.length+' in hand · '+state.deckLeft+' in draw pile';
 $('actions').hidden=state.ended;
 $('restart').hidden=!state.ended;
 $('restart').textContent=mode==='practice'?'Restart practice':'Restart · 15 tokens';
 $('back').disabled=busy||defeatGate;
 $('restart').disabled=defeatGate;
 $('refresh-deck').hidden=mode!=='daily'||state.ended;
 $('refresh-deck').disabled=busy||(state.refreshes??0)>=3;
 $('refresh-deck').textContent='Refresh remaining deck · 3 tokens · '+(3-(state.refreshes??0))+' left';
 if(state.ended)void defeatAd();
 $('rival-style').textContent=state.rivalStyle??'';
 updateSelection();
 if(lastScene!==state.scene||lastLevel!==state.level){void roundAd();renderScene($('arena'),state.scene,state.level,Object.keys(hue)[state.scene%5]);lastScene=state.scene;lastLevel=state.level;}
 $('cards').replaceChildren(...state.cards.map((spell,index)=>{
  const b=document.createElement('button'),title=document.createElement('strong'),caption=document.createElement('small');
  b.type='button';b.className='card';b.disabled=busy;b.setAttribute('aria-pressed',String(selected===index));b.style.setProperty('--spell',hue[spell.element]);
  title.textContent=symbols[spell.element]+' '+spell.name.replace(/ \d+$/,'');
  caption.textContent=icons[spell.kind]+' '+spell.kind+' · Base '+spell.power;
  b.title='Rank '+spell.rank;
  b.append(title,caption);b.onclick=()=>{selected=index;updateSelection();};return b;
 }));
}
function updateSelection(){
 const allowed=!busy&&selected!==null;
 $('discard').disabled=!allowed;$('cast').disabled=!allowed;
 Array.from($('cards').children).forEach((button,index)=>button.setAttribute('aria-pressed',String(index===selected)));
}
let deadline=0,defeatGate=false;
const defeatSeen=new Set(),defeatDialog=document.createElement('dialog');
defeatDialog.style.cssText='max-width:min(460px,90vw);border:1px solid #b39a88;border-radius:12px;background:#242239;color:#faf0da;padding:18px';
defeatDialog.innerHTML='<p>Sponsored</p><a target="_blank" rel="noopener noreferrer"><img alt="Sponsored" style="display:block;max-width:100%;max-height:55vh;object-fit:contain"></a><p role="status"></p>';
defeatDialog.addEventListener('cancel',e=>{if(defeatGate)e.preventDefault();});document.body.append(defeatDialog);
async function defeatAd(){
 const key=mode+':'+state.scene+':'+state.level;if(defeatSeen.has(key))return;defeatSeen.add(key);defeatGate=true;$('back').disabled=$('restart').disabled=true;
 try{const response=await fetch('https://balagan.live/api/sponsors/feed?scope=game',{signal:AbortSignal.timeout(3500)});const {rows=[]}=await response.json();const active=rows.filter(r=>r.count&&/^https:\/\//i.test(r.link)&&(!r.ends||r.ends*1000>Date.now()));if(!active.length)return;
 const row=active[Math.floor(Math.random()*active.length)],img=defeatDialog.querySelector('img');defeatDialog.querySelector('a').href=row.link;img.src='https://balagan.live/api/sponsors/media?id='+encodeURIComponent(row.id)+'&n=0';await Promise.race([img.decode(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Image timeout')),3500))]);defeatDialog.showModal();const label=defeatDialog.querySelector('[role="status"]');for(let seconds=5;seconds>0;seconds--){label.textContent='Continue in '+seconds+' seconds';await new Promise(r=>setTimeout(r,1000));}
 }catch{}finally{defeatGate=false;if(defeatDialog.open)defeatDialog.close();$('back').disabled=$('restart').disabled=false;}
}
$('refresh-deck').onclick=async()=>{
 if(busy||defeatGate||mode!=='daily'||state.ended)return;
 if(!confirm('Spend 3 tokens to replace all remaining cards, including your hand?'))return;
 busy=true;$('refresh-deck').disabled=true;
 try{const next=(await api('refresh',{seq:state.seq})).run;state=next;deadline=performance.now()+next.remaining;selected=null;announce('Remaining deck refreshed for 3 tokens.');}catch(error){announce(error.message);try{state=(await api('run')).run??state;deadline=performance.now()+state.remaining;}catch{}}
 finally{busy=false;draw();}
};

async function choose(action){
 if(busy||!mode||state.ended||(action!=='pass'&&selected===null))return;
 if(performance.now()>=deadline)action='pass';
 const choice=selected;
 busy=true;
 for(const button of $('cards').children)button.disabled=true;
 $('back').disabled=true;
 updateSelection();announce('');
 try{
  let next;
  if(mode==='practice'){
   if(action==='pass')pass(practice);
   else act(practice,choice,action);
   if(action!=='discard')deadline=performance.now()+7000;
   next=view(practice);
  }else{
   next=(await api('cast',{seq:state.seq,choice,action})).run;
   deadline=performance.now()+next.remaining;
  }
  try{await playEffects(next);
  }finally{state=next;}
 }catch(error){
  announce(error.message);
  if(mode==='daily')try{const recovered=(await api('run')).run??state;if(recovered.seq!==state.seq)await playEffects(recovered);state=recovered;deadline=performance.now()+state.remaining;}catch{}
 }finally{busy=false;selected=null;draw();}
}
let attemptedBackgroundSignIn=false;
function checkHubSession(){
 if(attemptedBackgroundSignIn)return;
 attemptedBackgroundSignIn=true;
 const frame=document.createElement('iframe');
 frame.hidden=true;
 frame.title='Balagan session check';
 frame.setAttribute('sandbox','allow-same-origin');
 const finish=()=>{
  clearTimeout(timeout);
  frame.remove();
  void refresh();
 };
 frame.addEventListener('load',finish,{once:true});
 const timeout=setTimeout(finish,8000);
 frame.src='/auth/start?background=1';
 document.body.append(frame);
}
async function refresh(){
 try{
  const response=await api('session');account=response.username;
  $('account').textContent=account?'Signed in as '+account:'';
  $('signin').hidden=Boolean(account);$('daily').hidden=!account;
  if(!account)checkHubSession();
  if(account){
   const {run}=await api('run');
   $('daily').textContent=run?(run.ended?'Start new run · 15 tokens':'Resume run'):'Start run · 15 tokens';
  }
 }catch(error){$('account').textContent=error.message;$('signin').hidden=false;}
}
$('practice').onclick=()=>{practice=begin(crypto.getRandomValues(new Uint32Array(1))[0]);mode='practice';deadline=performance.now()+7000;selected=null;state=view(practice);announce('');draw();};
$('daily').onclick=async()=>{
 if(busy)return;busy=true;$('daily').disabled=true;announce('');
 try{
  const saved=(await api('run')).run;
  if((!saved||saved.ended)&&!window.confirm(window.balaganText?.('Spend 15 Balagan tokens on today’s run?')??'Spend 15 Balagan tokens on today’s run?'))return;
  state=saved&&!saved.ended?saved:(await api('start',{})).run;selected=null;mode='daily';deadline=performance.now()+state.remaining;
 }catch(error){announce(error.message);}
 finally{busy=false;$('daily').disabled=false;draw();}
};
$('back').onclick=()=>{if(busy)return;mode='';draw();void refresh();};
$('restart').onclick=()=>mode==='practice'?$('practice').click():$('daily').click();
$('discard').onclick=()=>void choose('discard');
$('cast').onclick=()=>void choose('cast');
void refresh();

// Canvas captions need a redraw when language changes.
document.addEventListener('balagan-language',()=>{lastScene=null;draw();});

const matchGuide=document.querySelector('#match-guide');
for(const entry of document.querySelector('#spell-guide').children)matchGuide.append(entry.cloneNode(true));

setInterval(()=>{
 if(!mode||!state||state.ended){
  $('decision-clock').textContent='';
  return;
 }
 const remaining=Math.max(0,deadline-performance.now());
 $('decision-clock').textContent=Math.ceil(remaining/1000)+' s';
 if(!remaining&&!busy)void choose('pass');
},150);
