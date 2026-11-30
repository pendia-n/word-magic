export const elements=['Water','Fire','Earth','Metal','Wood'];
export const kinds=['Heal','Defend','Attack'];
export const milestones={20:5,60:15,80:30,100:80};
const orders={
 Heal:['Earth','Wood','Fire','Water','Metal'],
 Defend:['Metal','Wood','Earth','Fire','Water'],
 Attack:['Water','Fire','Wood','Metal','Earth']
};
const words={
 Heal:['Mend','Balm','Bloom','Return','Tend','Restore','Nourish','Renew','Revive','Rekindle','Replenish'],
 Defend:['Ward','Shield','Guard','Wall','Shell','Vault','Armor','Veil','Bastion','Barrier','Fortify'],
 Attack:['Strike','Lance','Arc','Slash','Volley','Pulse','Fang','Spear','Surge','Hammer','Rift']
};
function next(s){
 let n=s.rng>>>0;
 n^=n<<13;n^=n>>>17;n^=n<<5;
 s.rng=n>>>0;
 return s.rng/4294967296;
}
const roll=(s,limit)=>Math.floor(next(s)*limit);
export function card(element,kind,rank,variant){
 return {
  id:[element,kind,rank,variant].join('-'),element,kind,rank,
  name:(variant?'Greater ':'')+element+' '+words[kind][(rank-1)%11]+' '+rank,
  power:Math.round((82+(4-orders[kind].indexOf(element))*4+(rank-1)*.95)*(variant?1.09:1))
 };
}
function deck(s){
 const cards=Array.from({length:50},()=>{
  const pick=roll(s,100);
  const kind=pick<43?'Defend':pick<75?'Heal':'Attack';
  return card(elements[roll(s,5)],kind,1+roll(s,kind==='Attack'?34:33),roll(s,2));
 });
 for(let i=0;i<50;i+=5){
  if(!cards.slice(i,i+5).some(c=>c.kind==='Attack'))cards[i]=card(elements[roll(s,5)],'Attack',1+roll(s,34),roll(s,2));
 }
 return cards;
}
export const maxHealth=level=>300+level*16;
function open(s,level,fraction=1){
 s.level=level;s.max=maxHealth(level);
 s.enemyMax=Math.round(s.max*(level>=90?1.2:1));
 s.hp=Math.max(1,Math.round(s.max*fraction));
 s.enemy=s.enemyMax;s.hand=0;s.playerShield=0;s.enemyShield=0;
 s.cards=deck(s);s.foe=deck(s);s.scene=roll(s,0x7fffffff);
 return s;
}
export function begin(seed){
 return open({rng:seed>>>0||1,cleared:0,ended:false,log:'Choose a spell.'},1);
}
export function view(s){
 const {level,max,enemyMax,hp,enemy,hand,playerShield,enemyShield,scene,cleared,ended,log}=s;
 return {level,max,enemyMax,hp,enemy,hand,playerShield,enemyShield,scene,cleared,ended,log,
  cards:ended?[]:s.cards.slice(hand*5,hand*5+5),
  earned:Object.entries(milestones).reduce((sum,[at,amount])=>sum+(cleared>=at?amount:0),0)};
}
function cast(s,c,enemy){
 const hp=enemy?'enemy':'hp',max=enemy?'enemyMax':'max',own=enemy?'enemyShield':'playerShield';
 const opponent=enemy?'hp':'enemy',guard=enemy?'playerShield':'enemyShield';
 const scaled=Math.round(c.power*s.max/470);
 if(c.kind==='Heal'){const restored=Math.min(s[max]-s[hp],Math.round(scaled*(enemy?1:1.92)));s[hp]+=restored;return 'healed '+restored;}
 if(c.kind==='Defend'){s[own]=Math.min(s.max*.75,(s[own]+scaled*(enemy?.8:1.55))|0);return 'raised a ward';}
 const damage=Math.round(scaled*(enemy ? .59+s.level*.0038 : 1.92));
 const blocked=Math.min(damage,s[guard]);s[guard]-=blocked;s[opponent]=Math.max(0,s[opponent]-damage+blocked);
 return 'dealt '+(damage-blocked);
}
function finish(s,won){
 if(!won){s.ended=true;s.log+=' You fell at level '+s.level+'.';return;}
 s.cleared=s.level;
 if(s.level===100){s.ended=true;s.log+=' All 100 levels cleared.';return;}
 const carry=s.level>=80?s.hp/s.max:1;
 const message=s.log+' Level '+s.level+' cleared.';
 open(s,s.level+1,carry);s.log=message;
}
export function act(s,choice){
 if(s.ended||!Number.isInteger(choice)||choice< -1||choice>4||(choice===-1&&s.hand===4))return false;
 const hand=s.hand*5;
 if(choice===-1){
  s.hand++;s.log='Hand discarded. A fresh hand is ready.';return true;
 }
 const own=s.cards[hand+choice], enemyCards=s.foe.slice(hand,hand+5);
 const preference=s.enemy/s.enemyMax<.4?['Heal','Attack','Defend']:['Attack','Defend','Heal'];
 const foe=enemyCards.slice().sort((a,b)=>preference.indexOf(a.kind)-preference.indexOf(b.kind)||b.power-a.power)[0];
 s.log=own.name+' '+cast(s,own,false)+'.';
 if(s.enemy<=0){finish(s,true);return true;}
 s.log+=' The opponent '+cast(s,foe,true)+' with '+foe.name+'.';
 if(s.hp<=0){finish(s,false);return true;}
 s.hand++;
 if(s.hand>=5)finish(s,s.hp/s.max>s.enemy/s.enemyMax);
 return true;
}
