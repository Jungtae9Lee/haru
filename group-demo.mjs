// GitHub Pages presentation demo for "그룹으로 참여하기".
// Everything runs in this browser: other participants are filled in automatically
// with randomly chosen answers. No server, no AI.
import {makeSurvey,makePlayer} from './data.mjs';

export const festivalNames=['강한솔','구민기','김지환','박하영','유은','이다영','이동성','이정태','이준희','정병옥','정재훈','조상균','조유영','조재훈','한대룡'];
export const demoSizes=[8,16,32];

const surnames=['김','이','박','최','정','강','윤','장','임','한','오','서','신','권','송','배','문'];
const given=['서준','하린','도윤','유진','시우','나연','태현','수빈','지호','예원','민재','지안','다은','우찬','지민','서연','도현','하윤','수아','예린','민준','채원','은우','현서','유나','나은','지우','예서','윤서','세진','건우','지율'];
const pick=list=>list[Math.floor(Math.random()*list.length)];
function shuffle(list){
  const out=[...list];
  for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}
  return out;
}
export const clean=name=>String(name||'').replace(/\s+/g,'');

// Random answers to a fresh survey, the same way the original builds virtual players.
export function autoChoices(survey){return survey.map(q=>Math.floor(Math.random()*q.options.length))}
function autoPlayer(name,extra){
  const survey=makeSurvey();
  return {...makePlayer(name,autoChoices(survey).map((v,i)=>survey[i].options[v])),...extra};
}

// Everyone except me: festival participants first (minus anyone with my name),
// then clearly labelled virtual names that never repeat a real name.
export function makeDemoRoster(count,myName){
  const mine=clean(myName);
  const real=shuffle(festivalNames.filter(n=>clean(n)!==mine)).slice(0,count);
  const taken=new Set([mine,...festivalNames.map(clean)]);
  const virtual=[];
  const pool=shuffle(surnames.flatMap(s=>given.map(g=>s+g)));
  for(const n of pool){
    if(real.length+virtual.length>=count)break;
    if(taken.has(n)||taken.has(clean('(가) '+n)))continue;
    taken.add(n);virtual.push(n);
  }
  return shuffle([
    ...real.map(n=>autoPlayer(n,{demo:'festival'})),
    ...virtual.map((n,i)=>autoPlayer('(가) '+n,{demo:'virtual',virtual:true,virtualIndex:i}))
  ]);
}

export function demoCode(){
  const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return 'DEMO'+Array.from({length:4},()=>pick(chars)).join('');
}
