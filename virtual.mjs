import {makeSurvey,makePlayer} from './data.mjs';

// Keep natural three-syllable aliases, but label every synthetic participant
// explicitly and assign each a unique identity.
const familiar=['김서준','이하린','박도윤','최유진','정시우','강나연','윤태현','장수빈','임지호','한예원','오민재','서지안','신다은','권우찬'];
const surnames=['김','이','박','최','정','강','윤','장','임','한','오','서','신','권','송','배','조','문'];
const given=['지민','서연','도현','하윤','정우','수아','지훈','예린','민준','채원','은우','현서','성민','유나','재현','나은','지우','준호','예서','하준','윤서','민서','세진','지원','건우','예진','지율','현우','서진','유빈','시현','태윤'];
const aliases=[...new Set([...familiar,...given.flatMap(g=>surnames.map(s=>s+g))])];
export function makeVirtualPlayers(count){
  if(!Number.isInteger(count)||count<0||count>511)throw Error('가상 참가자 수를 0~511명 사이로 입력해 주세요.');
  return Array.from({length:count},(_,i)=>{
    const survey=makeSurvey();
    const name='(가) '+aliases[i];
    const player=makePlayer(name,survey.map(q=>q.options[Math.floor(Math.random()*q.options.length)]));
    return {...player,virtual:true,virtualIndex:i};
  });
}
export function firstRoundPlayers(rounds){
  return [...new Map((rounds[0]||[]).flatMap(m=>[m.a,m.b]).filter(Boolean).map(p=>[p.id,p])).values()];
}

// Read-side compatibility for v54 results. Change only names and the matching
// display-log fields; never reroll the saved match or change a real member.
export function normalizeVirtualRoundNames(rounds){
  const label=p=>p?.virtual===true&&p.name?.startsWith('가상·')?'(가) '+p.name.slice('가상·'.length):p?.name;
  const renamed=p=>p&&label(p)!==p.name?{...p,name:label(p)}:p;
  const replace=(line,before,after,last=false)=>{
    if(before===after)return line;
    const i=last?line.lastIndexOf(before):line.indexOf(before);
    return i<0?line:line.slice(0,i)+after+line.slice(i+before.length);
  };
  return rounds.map(round=>round.map(match=>{
    const sides=[match.a,match.b],names=sides.map(p=>p?.name),labels=sides.map(label);
    if(names.every((name,i)=>name===labels[i]))return match;
    const log=match.log.map((line,i)=>{
      const frame=match.frames?.[i];
      if(frame?.kind==='start'){
        line=replace(line,names[0]+' 체력 ',labels[0]+' 체력 ');
        return replace(line,' · '+names[1]+' 체력 ',' · '+labels[1]+' 체력 ',true);
      }
      if(frame?.kind==='attack'){
        const a=frame.actor,b=1-a;
        line=replace(line,'턴 · '+names[a]+'의 공격! ','턴 · '+labels[a]+'의 공격! ');
        return replace(line,' 피해 · '+names[b]+' 남은 체력 ',' 피해 · '+labels[b]+' 남은 체력 ',true);
      }
      if(frame?.kind==='skill'){
        const a=frame.actor;
        return replace(line,names[a]+' · ',labels[a]+' · ');
      }
      return line;
    });
    return {...match,a:renamed(match.a),b:renamed(match.b),winner:renamed(match.winner),log};
  }));
}
