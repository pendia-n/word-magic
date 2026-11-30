import {
 WebGLRenderer,Scene,OrthographicCamera,Group,Mesh,MeshBasicMaterial,AdditiveBlending,
 TorusGeometry,IcosahedronGeometry,OctahedronGeometry,BoxGeometry,ConeGeometry,SphereGeometry
} from 'three';

const styles={
 Fire:{color:0xff7139,bright:0xffd18a,geometry:new ConeGeometry(.34,.95,5)},
 Water:{color:0x34c8ff,bright:0xc2f6ff,geometry:new SphereGeometry(.42,9,6)},
 Earth:{color:0xd8944f,bright:0xffe0a5,geometry:new IcosahedronGeometry(.51,0)},
 Metal:{color:0xadbfff,bright:0xf5f6ff,geometry:new BoxGeometry(.2,.82,.18)},
 Wood:{color:0x54d778,bright:0xd1ffa7,geometry:new OctahedronGeometry(.56)}
};
const ringGeometry=new TorusGeometry(1,.065,8,60);
const wardGeometry=new IcosahedronGeometry(1.22,1);
const healGeometry=new OctahedronGeometry(.54);
const radii={Attack:1.8,Defend:1.6,Heal:1.45};
const clamp=n=>Math.max(0,Math.min(1,n));
const poses={player:[0,-2.35],rival:[0,.1]};
const affectedBy=effect=>effect.kind==='Attack'?(effect.side==='player'?'rival':'player'):effect.side;
const cssColor=value=>'#'+value.toString(16).padStart(6,'0');

const material=(color,opacity)=>new MeshBasicMaterial({
 color,opacity,transparent:true,depthWrite:false,blending:AdditiveBlending
});

function makeThree(host){
 const renderer=new WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setClearColor(0,0);
 renderer.domElement.dataset.renderer='three';
 renderer.domElement.setAttribute('aria-hidden','true');
 host.prepend(renderer.domElement);
 const camera=new OrthographicCamera(-8.2,8.2,3.9,-3.9,.1,40);
 camera.position.z=20;
 const scene=new Scene();
 const main=material(0xffffff,.94),light=material(0xffffff,.9),shell=material(0xffffff,.58);
 shell.wireframe=true;
 let current=null;
 function resize(){
  const rect=host.getBoundingClientRect();
  if(rect.width===0||rect.height===0)return;
  renderer.setPixelRatio(Math.min(1.5,devicePixelRatio||1));
  renderer.setSize(rect.width,rect.height,false);
 }
 new ResizeObserver(resize).observe(host);
 const mesh=(geometry,paint,parent)=>{
  const object=new Mesh(geometry,paint);
  parent.add(object);
  return object;
 };
 function prepare(effect){
  reset();
  resize();
  const style=styles[effect.element], group=new Group();
  scene.add(group);
  main.color.set(style.color);light.color.set(style.bright);shell.color.set(style.color);
  const particles=Array.from({length:25},(_,i)=>mesh(style.geometry,i%3?main:light,group));
  const rings=Array.from({length:3},()=>mesh(ringGeometry,light,group));
  const core=mesh(effect.kind==='Heal'?healGeometry:effect.kind==='Defend'?wardGeometry:style.geometry,effect.kind==='Defend'?shell:light,group);
  current={group,main,light,shell,particles,rings,core};
 }
 function frame(effect,p){
  const {main,light,shell,particles,rings,core}=current;
  const [sx,sy]=poses[effect.side],[tx,ty]=poses[affectedBy(effect)];
  const attack=effect.kind==='Attack', ward=effect.kind==='Defend';
  const travel=attack?clamp(p/.42):1;
  const impact=attack?clamp((p-.36)/.64):p;
  const speed=Math.sin(Math.PI*clamp(p+.05));
  const centerX=sx+(tx-sx)*travel+(attack?Math.sin(Math.PI*travel)*(effect.side==='player'?1.12:-1.12):0);
  const centerY=sy+(ty-sy)*travel;
  const radius=radii[effect.kind];
  main.opacity=.95*speed;
  light.opacity=.97*speed;
  shell.opacity=.85*speed;
  for(const [i,object] of particles.entries()){
   const a=i*2.39996+p*(effect.element==='Water'?7:2.6);
   const wave=(i%5+1)/5;
   const spread=attack?Math.max(.24,impact*radius*wave):radius*(.36+impact*.47)*wave;
   let x=centerX+Math.cos(a)*spread,y=centerY+Math.sin(a)*spread*.67;
   if(ward){y=centerY+Math.sin(a)*1.1*wave;x=centerX+Math.cos(a)*1.40*wave;}
   if(effect.element==='Water')y+=Math.sin(a*2-p*10)*.39;
   if(effect.element==='Fire')y+=p*.85*wave;
   if(effect.element==='Earth')y+=Math.sin(Math.PI*impact)*.81*wave;
   if(effect.element==='Metal')x+=Math.sin(a*2)*impact*.65;
   if(effect.element==='Wood')y+=p*1.1*wave;
   if(!attack&&!ward)y+=p*.61;
   object.position.set(x,y,i%4*.11);
   object.rotation.set(a+p*2,a*.32,p*4+a);
   object.scale.setScalar(Math.max(.08,(.22+wave*.42)*speed*(ward ? .72 : 1)));
  }
  for(const [i,ring] of rings.entries()){
   ring.visible=!attack||impact>i*.09;
   ring.position.set(attack?tx:centerX,attack?ty:centerY,.3+i*.08);
   ring.rotation.set(ward ? .36+i*.42 : impact*.22,ward ? .24+i*.2 : 0,impact*2+i);
   const span=ward ? .74+i*.29 : (.28+impact*1.98)*(1-i*.18);
   ring.scale.set(span,span*(ward?1:.64),span);
  }
  core.position.set(centerX,centerY+.14,.5);
  core.rotation.set(p*3.7,p*5.4,0);
  core.scale.setScalar(ward?Math.max(.18,speed*1.23):Math.max(.07,speed*(attack?1.25:.78)));
  renderer.render(scene,camera);
 }
 function reset(){
  if(!current)return;
  scene.remove(current.group);
  current=null;
  renderer.render(scene,camera);
 }
 return {prepare,frame,reset};
}

// The same cue remains visible when hardware WebGL is unavailable.
function makeCanvas(host){
 const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
 canvas.width=820;canvas.height=390;canvas.dataset.renderer='canvas';
 canvas.setAttribute('aria-hidden','true');host.prepend(canvas);
 const reset=()=>ctx.clearRect(0,0,820,390);
 function frame(effect,p){
  reset();
  const target=affectedBy(effect), y=target==='rival'?188:315;
  const attack=effect.kind==='Attack', travel=attack?clamp(p/.43):1;
  const origin=effect.side==='player'?315:188;
  const cy=origin+(y-origin)*travel;
  const cx=410+(attack?Math.sin(Math.PI*travel)*53:0);
  const style=styles[effect.element], span=attack?50+p*130:64+p*52;
  ctx.globalAlpha=Math.sin(Math.PI*clamp(p+.06))*.93;
  ctx.shadowBlur=18;ctx.shadowColor=cssColor(style.color);
  ctx.strokeStyle=cssColor(style.bright);ctx.fillStyle=cssColor(style.color);
  ctx.lineWidth=4;
  for(let i=0;i<3;i++){
   ctx.beginPath();ctx.ellipse(cx,cy,span*(1-i*.24),span*(effect.kind==='Defend' ? .70 : .38),p*.5,0,Math.PI*2);ctx.stroke();
  }
  for(let i=0;i<24;i++){
   const a=i*2.39996+p*4;
   const px=cx+Math.cos(a)*span*(i%4+1)/4,py=cy+Math.sin(a)*span*.52-p*(i%3)*15;
   ctx.beginPath();
   if(effect.element==='Water')ctx.arc(px,py,4+i%4,0,Math.PI*2);
   else if(effect.element==='Metal')ctx.rect(px,py,3,12);
   else{
    ctx.moveTo(px,py-9);ctx.lineTo(px+6,py+5);ctx.lineTo(px-6,py+5);ctx.closePath();
   }
   ctx.fill();
  }
 }
 return {prepare:reset,frame,reset};
}

export function makeSpellEffects(host){
 let engine;
 try{engine=makeThree(host);}catch{engine=makeCanvas(host);}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const cue=host.querySelector('.spell-cue');
 async function play(effect){
  cue.hidden=false;
  const text=effect.kind==='Heal'?'+'+effect.amount+' HP':effect.kind==='Defend'?'+'+effect.amount+' Ward':
   (effect.amount?'−'+effect.amount+' HP':'Blocked')+(effect.blocked&&effect.amount?' · '+effect.blocked+' blocked':'');
  cue.firstElementChild.textContent=(effect.side==='rival'?'Rival · ':'')+effect.element+' '+effect.kind;
  cue.lastElementChild.textContent=text;
  cue.style.setProperty('--effect',cssColor(styles[effect.element].bright));
  host.dataset.spell=effect.element.toLowerCase()+'-'+effect.kind.toLowerCase();
  engine.prepare(effect);
  engine.frame(effect,reduced.matches ? .53 : .22);
  await new Promise(resolve=>{
   const duration=reduced.matches?240:effect.kind==='Attack'?630:520;
   let start;
   function update(now){
    start??=now;
    const p=clamp((now-start)/duration);
    if(p===1){resolve();return;}
    engine.frame(effect,reduced.matches ? .53 : .22+.78*p);
    requestAnimationFrame(update);
   }
   requestAnimationFrame(update);
  });
  engine.reset();
  cue.hidden=true;
  delete host.dataset.spell;
 }
 return {play};
}
