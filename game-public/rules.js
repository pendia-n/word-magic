export const elements=['Water','Fire','Earth','Metal','Wood'];
export const kinds=['Heal','Defend','Attack'];
export const milestones={20:5,60:15,80:30,100:80};
export function rewardForLevel(level){
 return milestones[((level-1)%100)+1]??0;
}
export function rewardMilestones(cleared){
 const levels=Object.keys(milestones).map(Number).filter(level=>level<=cleared);
 for(let base=100;base<cleared;base+=100)for(const step of [20,60,80,100])if(base+step<=cleared)levels.push(base+step);
 return levels;
}
export function totalEarned(cleared){
 return rewardMilestones(cleared).reduce((total,level)=>total+rewardForLevel(level),0);
}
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
export const cardsForLevel=level=>level>700?20:level>500?25:level>150?35:level>25?40:50;
function deck(s,count=cardsForLevel(s.level)){
 const cards=Array.from({length:count},()=>{
  const pick=roll(s,100);
  const kind=pick<43?'Defend':pick<75?'Heal':'Attack';
  return card(elements[roll(s,5)],kind,1+roll(s,kind==='Attack'?34:33),roll(s,2));
 });
 for(let i=0;i<count;i+=5){
  if(!cards.slice(i,i+5).some(c=>c.kind==='Attack'))cards[i]=card(elements[roll(s,5)],'Attack',1+roll(s,34),roll(s,2));
 }
 return cards;
}
export const maxHealth=level=>300+level*16;
export const enemyHealthRatio=level=>level>=90?1.2+Math.floor((level-90)/10)*.02:1+Math.floor(level/10)*.02;
export const deckSize=50;
export const handSize=5;
function open(s,level,carriedHp=null){
 s.level=level;
 s.max=maxHealth(level);
 s.enemyMax=Math.round(s.max*enemyHealthRatio(level));
 s.hp=carriedHp===null?s.max:Math.max(1,Math.min(s.max,Math.round(carriedHp)));
 s.enemy=s.enemyMax;
 s.playerShield=0;
 s.enemyShield=0;
 s.refreshes=0;
 s.cards=deck(s);
 s.foe=deck(s,50);
 s.scene=roll(s,0x7fffffff);
 deal(s,0);
 return s;
}

function deal(s,offset){
 s.handCards=s.cards.slice(offset,offset+handSize);
 s.foeHand=s.foe.slice(offset,offset+handSize);
 s.cursor=Math.min(s.cards.length,offset+handSize);
 s.foeCursor=s.cursor;
}

export function begin(seed){
 return open({rng:seed>>>0||1,cleared:0,ended:false,log:'Select a spell to cast or discard.',effects:[]},1);
}

// Paid runs from the previous rules retain their stats and skip the hands already used.
export function upgrade(s){
 if(s.handCards){
  const limit=cardsForLevel(s.level);if(s.cards.length>limit)s.cards=s.cards.slice(0,Math.max(s.cursor,limit));
  s.enemyShield=Math.min(s.enemyShield??0,Math.floor(s.max*(difficultyProfile(s.level).cap)));
  return;
 }
 deal(s,Math.min(deckSize,(s.hand??0)*handSize));
 delete s.hand;
 s.effects=[];
 if(!s.ended)checkDeck(s);
}

const tactics = [
 { name:'Striker', attack:1.13, heal:.86, ward:.86, recovery:.28 },
 { name:'Mender', attack:.92, heal:1.16, ward:.91, recovery:.43 },
 { name:'Sentinel', attack:1.02, heal:.91, ward:1.19, recovery:.31 },
];
export function difficultyProfile(level){
 const cycle=((level-1)%100)+1;
 const stage=cycle<=40?{attack:1,heal:1,ward:1,cap:.44}:cycle<=80?{attack:1.28,heal:1.35,ward:.72,cap:.32}:cycle<=90?{attack:1.48,heal:.72,ward:1.65,cap:.60}:{attack:1.62,heal:1.8,ward:1.05,cap:.44};
 const easy=cycle%9===6||cycle%13===8;
 return {...stage,cycle,easy,relief:easy?.88:1};
}
const rivalStyle = s => {
 const style=tactics[s.scene%tactics.length]??tactics[0],p=difficultyProfile(s.level);
 return {...style,attack:style.attack*p.attack*p.relief,heal:style.heal*p.heal*p.relief,ward:style.ward*p.ward*p.relief};
};

export function view(s){
 upgrade(s);
 const {level,max,enemyMax,hp,enemy,playerShield,enemyShield,scene,cleared,ended,log,effects}=s;
 return {level,max,enemyMax,hp,enemy,playerShield,enemyShield,scene,cleared,ended,log,effects,
  refreshes:s.refreshes??0,deckTotal:cardsForLevel(s.level),rivalStyle:rivalStyle(s).name,deckLeft:s.cards.length-s.cursor,
  cards:ended?[]:s.handCards,
  earned:totalEarned(cleared)};
}

const scaledPower=(s,c)=>Math.round(c.power*s.max/470);
const attackPower=(s,c,enemy=false)=>Math.round(scaledPower(s,c)*(enemy ? (1.2+difficultyProfile(s.level).cycle*.004)*rivalStyle(s).attack : 1.92));

function cast(s,c,enemy){
 const hp=enemy?'enemy':'hp',max=enemy?'enemyMax':'max',own=enemy?'enemyShield':'playerShield';
 const opponent=enemy?'hp':'enemy',guard=enemy?'playerShield':'enemyShield';
 const scaled=scaledPower(s,c), effect={kind:c.kind,element:c.element,name:c.name,side:enemy?'rival':'player'};
 if(c.kind==='Heal'){
  effect.amount=Math.min(s[max]-s[hp],Math.round(scaled*(enemy?(.78+difficultyProfile(s.level).cycle*.002)*rivalStyle(s).heal:1.92)));
  s[hp]+=effect.amount;
 }else if(c.kind==='Defend'){
  const prior=s[own];
  s[own]=Math.min(Math.floor(s.max*(enemy ? difficultyProfile(s.level).cap : .75)),Math.floor(prior+scaled*(enemy ? (.69+difficultyProfile(s.level).cycle*.002)*rivalStyle(s).ward : 1.55)));
  effect.amount=s[own]-prior;
 }else{
  const damage=attackPower(s,c,enemy);
  effect.blocked=Math.min(damage,s[guard]);
  const dealt=damage-effect.blocked;
  effect.amount=Math.min(dealt,s[opponent]);
  s[guard]-=effect.blocked;
  s[opponent]-=effect.amount;
 }
 s.effects.push(effect);
 return effect;
}

function describe(effect){
 const what=effect.kind==='Heal'?'restores '+effect.amount+' HP':
  effect.kind==='Defend'?'adds '+effect.amount+' Ward':
  'deals '+effect.amount+' HP damage'+(effect.blocked?' · '+effect.blocked+' absorbed by Ward':'');
 return effect.name+' '+what+'.';
}

function defeat(s,reason){
 s.ended=true;
 s.log+=(s.log?' ':'')+reason+' Your run ended at level '+s.level+'.';
}

function checkDeck(s){
 const remaining=s.handCards.concat(s.cards.slice(s.cursor)).filter(c=>c.kind==='Attack');
 if(!remaining.length){
  defeat(s,'You have no attack cards left.');
  return;
 }
 // Even with no future healing or wards, these attacks cannot beat the rival.
 const damage=remaining.reduce((total,c)=>total+attackPower(s,c),0);
 if(damage<s.enemy+s.enemyShield)defeat(s,'Your remaining attacks cannot break through the rival’s health and Ward.');
}

function victory(s){
 s.cleared=s.level;
 const carry=s.level>=80?s.hp:null;
 const message=s.log+' Level '+s.level+' cleared.';
 open(s,s.level+1,carry);
 s.log=message;
}

function removeCard(s,enemy,index){
 const hand=enemy?s.foeHand:s.handCards;
 const deck=enemy?s.foe:s.cards,cursor=enemy?'foeCursor':'cursor';
 if(s[cursor]<deck.length)hand[index]=deck[s[cursor]++];
 else hand.splice(index,1);
 if(!enemy&&s.cursor<deck.length&&hand.every(card=>card.kind!=='Attack')){
  const nextAttack=deck.findIndex((card,i)=>i>=s.cursor&&card.kind==='Attack');
  if(nextAttack!==-1){
   [hand[index],deck[nextAttack]]=[deck[nextAttack],hand[index]];
  }
 }
}

function rivalTurn(s,forceAttack=false){
 if(forceAttack&&!s.foeHand.some(c=>c.kind==='Attack')){s.foeHand.push(card(elements[roll(s,5)],'Attack',1+roll(s,34),roll(s,2)));}
 if(s.foeHand.length){
  const style=rivalStyle(s);
  const preference=forceAttack?['Attack','Defend','Heal']:s.enemy/s.enemyMax<style.recovery?['Heal','Attack','Defend']:
   style.name==='Sentinel'&&s.enemyShield<s.enemyMax*.13&&s.effects.some(effect=>effect.kind==='Attack'&&effect.amount>0)
    ?['Defend','Attack','Heal']:['Attack','Defend','Heal'];
  const index=s.foeHand.reduce((best,c,i)=>{
   const incumbent=s.foeHand[best];
   const order=preference.indexOf(c.kind)-preference.indexOf(incumbent.kind);
   return order<0||(order===0&&c.power>incumbent.power)?i:best;
  },0);
  const foe=s.foeHand[index];
  removeCard(s,true,index);
  s.log+=' Rival: '+describe(cast(s,foe,true));
 }
 if(s.hp===0)defeat(s,'The rival defeated you.');
 else checkDeck(s);
}

export function refreshDeck(s){
 if(s.ended||(s.refreshes??0)>=3)return false;
 const remaining=s.handCards.length+s.cards.length-s.cursor;
 if(remaining<1)return false;
 s.cards=deck(s,remaining);s.handCards=s.cards.slice(0,Math.min(handSize,remaining));s.cursor=s.handCards.length;
 s.refreshes=(s.refreshes??0)+1;s.effects=[];s.log='Refreshed all '+remaining+' remaining cards, including your hand. '+s.refreshes+'/3 refreshes used.';
 return true;
}

export function pass(s){
 upgrade(s);
 if(s.ended)return false;
 s.effects=[];
 s.log='Time expired. The rival attacks.';
 rivalTurn(s,true);
 return true;
}

export function act(s,index,action='cast'){
 upgrade(s);
 if(s.ended||!Number.isInteger(index)||index<0||index>=s.handCards.length||!['cast','discard'].includes(action))return false;
 const own=s.handCards[index];
 const willDraw=s.cursor<s.cards.length;
 s.effects=[];
 removeCard(s,false,index);
 if(action==='discard'){
  s.log='Discarded '+own.name+(willDraw?' and drew one replacement.':'. The draw pile is empty.');
  checkDeck(s);
  return true;
 }
 s.log=describe(cast(s,own,false));
 if(s.enemy===0){victory(s);return true;}
 rivalTurn(s);
 return true;
}
