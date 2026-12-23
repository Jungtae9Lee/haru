import {roleFor,loadSprites,motionHit,paintArena,drawMotion} from './arena-motion.mjs';
import {bracketName,stage} from './bracket.mjs';
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Older saved matches carry turn logs only. Recover their display frames without rerolling.
function recordedFrames(match) {
  if (match.frames?.length === match.log.length) return match.frames;
  const names = [match.a.name, match.b.name];
  const first = match.log[0];
  const hp = names.map((n,i) => Number(i ? first.match(/([0-9.]+)$/)?.[1] : parseFloat(first.slice(n.length + 4))));
  const frames = [{kind:'start',hp:[...hp]}];
  for(const line of match.log.slice(1)) {
    const attack = line.match(/^\d+턴 · /);
    const actor = names.findIndex(n => attack ? line.slice(attack[0].length).startsWith(n+'의 공격! ') : line.startsWith(n+' · '));
    const frame = {kind:attack?'attack':'skill',actor};
    if(actor>=0) {
      const card = actor ? match.b : match.a;
      const remaining=line.match(/남은 체력 ([0-9.]+)$/);
      if(remaining) hp[attack?1-actor:actor]=Number(remaining[1]);
      if(attack) frame.amount=Number(line.match(/공격! ([0-9.]+) 피해/)?.[1]);
      else frame.effect=card.effect;
    }
    frames.push({...frame,hp:[...hp]});
  }
  return frames;
}
const skillTitles={강화:'힘을 모아',보호:'수호의 빛',회복:'차오르는 숨',가속:'잔상의 발걸음'};

// Group demo (GitHub Pages): opts.speed scales the battle clock and opts.onEnd reports a finished match.
export function mountTournament(host,rounds,solo,rIndex,mIndex,onFinal,mode="tournament",opts={}){
  const exhibition=mode==="free",show=mode==="show";
  host.innerHTML=`<section id="viewer" aria-labelledby="match-title"><h2 id="match-title"></h2><section class="arena" aria-label="경기 재생"><div class="scorebars"></div><div class="field-stage"><canvas width="240" height="136" aria-hidden="true"></canvas><span class="battle-call" hidden></span><b class="battle-number" hidden></b></div></section><p class="match-winner" hidden role="status"></p><button class="btn show-champion" hidden data-action="champion">우승자 보기</button><div id="controls"><strong id="turn"></strong><button id="toggle">일시 정지</button></div><p id="event"></p></section>`;
  const get=selector=>host.querySelector(selector);
  const toggle=get('#toggle'),stageBox=get('.field-stage');
  const ctx=stageBox.querySelector('canvas').getContext('2d');
  const call=get('.battle-call'),number=get('.battle-number'),winner=get('.match-winner'),champion=get('.show-champion');
  let clock=0;
  const played=rounds.flat().filter(m=>m.b),final=played.at(-1);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let selected,frames,cast,index,elapsed,lastTime,raf=0,selection=0,ready=false,playing=false,ended=false,applied=false;
  let hpBars,hpLabels;
  const names=()=>[bracketName(selected.a,solo),bracketName(selected.b,solo)];

  function showHp(frame){
    frame.hp.forEach((hp,i)=>{
      const max=frames[0].hp[i];
      hpBars[i].style.width=Math.max(0,Math.min(100,100*hp/max))+'%';
      hpLabels[i].textContent='HP '+hp+' / '+max;
    });
  }
  function beginFrame(){
    elapsed=0;applied=false;call.hidden=true;number.hidden=true;
    const frame=frames[index];
    get('#turn').textContent=frame.kind==='start'?'경기 시작':'전투 진행 중';
    if(frame.kind==='skill'){
      call.textContent=frame.effect+' · '+(skillTitles[frame.effect]||'필살기');
      call.dataset.effect=frame.effect;
    }
    get('#event').textContent=index ? names()[frame.actor]+(frame.kind==='skill'?' · 필살기 준비':' · 공격 준비') : selected.log[0];
  }
  function finish(){
    playing=false;ended=true;raf=0;
    get('#turn').textContent='경기 종료';toggle.textContent='다시 보기';
    call.hidden=true;
    winner.textContent=bracketName(selected.winner,solo)+' 승리!';winner.hidden=false;
    if(!exhibition&&selected===final){onFinal();champion.hidden=show}
    opts.onEnd?.(selected);
    const won=selected.winner.id===selected.a.id?0:1;
    const start=performance.now();
    function result(now){
      const time=reduced.matches?4.8:(now-start)/1000;
      ctx.clearRect(0,0,240,136);
      cast.forEach((role,i)=>drawMotion(ctx,role,i,i?187:53,i===won?1:2,time));
      raf=time<4.8?requestAnimationFrame(result):0;
    }
    result(start);
  }
  function paint(){
    const frame=frames[index],hit=motionHit(frame,cast);
    // Use the same timeline for the contact pose, the HUD and the recorded log.
    const time=elapsed/660;
    const t=time-Math.min(.06,Math.max(0,time-hit));
    const reached=time>=hit;
    const visualTime=reduced.matches?(reached?hit+.04:0):t;
    const actorX=paintArena(ctx,cast,frame,visualTime,t,reduced.matches,reduced.matches?0:clock/1000);
    if(frame.kind==='skill'){
      call.style.left=(100*actorX/ctx.canvas.width)+'%';
      call.hidden=false;
    }
    if(!applied && reached){
      applied=true;showHp(frame);
      get('#event').textContent=selected.log[index];
      const damaged=frame.kind==='attack';
      const healed=frame.kind==='skill'&&frame.effect==='회복';
      if(damaged||healed){
        const side=damaged?1-frame.actor:frame.actor;
        const delta=damaged?frame.amount:Number((frame.hp[side]-frames[index-1].hp[side]).toFixed(1));
        number.textContent=(damaged?'−':'+')+delta;
        number.dataset.side=side;number.dataset.heal=String(healed);number.hidden=false;
      }
    }
    if(t>hit+.48)number.hidden=true;
  }
  function tick(now){
    if(!playing)return;
    const delta=Math.max(0,Math.min(now-lastTime,80))*(opts.speed?.()||1);elapsed+=delta;clock+=delta;lastTime=now;
    paint();
    if(elapsed>=(index===0?1000:1180)){
      if(index===frames.length-1){finish();return}
      index++;beginFrame();
    }
    raf=requestAnimationFrame(tick);
  }
  function play(){
    if(!ready||playing)return;
    playing=true;lastTime=performance.now();toggle.textContent='일시 정지';raf=requestAnimationFrame(tick);
  }
  function pause(){playing=false;cancelAnimationFrame(raf);raf=0}
  function rewind(){
    pause();clock=0;index=0;ended=false;winner.hidden=champion.hidden=true;
    beginFrame();showHp(frames[0]);paint();play();
  }
  async function select(r,i,scroll){
    const seq=++selection;
    pause();ready=false;toggle.disabled=true;
    selected=rounds[r][i];frames=recordedFrames(selected);cast=[roleFor(selected.a),roleFor(selected.b)];
    winner.hidden=true;call.hidden=true;number.hidden=true;
    ctx.clearRect(0,0,240,136);
    const label=exhibition?'자유 대전':stage(rounds,r);
    stageBox.dataset.round=label;
    get('#match-title').textContent=exhibition?label:(label==='결승'||label==='준결승'?label+'전':label)+' ('+(played.indexOf(selected)+1)+'번째 경기)';
    get('.scorebars').innerHTML=names().map((n,j)=>'<div><strong>'+escape(n)+'</strong><span class="battle-role">'+escape(cast[j].name)+'</span><span class="hp-track"><i></i></span><small></small></div>').join('');
    hpBars=host.querySelectorAll('.hp-track i');hpLabels=host.querySelectorAll('.scorebars small');
    showHp(frames[0]);get('#turn').textContent='경기 준비';get('#event').textContent='';
    if(scroll)get('#viewer').scrollIntoView({block:'start'});
    try{await loadSprites(cast)}catch{
      if(seq!==selection)return;
      get('#event').textContent='캐릭터를 불러오지 못했어요.';
      toggle.disabled=false;toggle.textContent='다시 불러오기';
      return;
    }
    if(seq!==selection)return;
    ready=true;toggle.disabled=false;rewind();
  }
  toggle.onclick=()=>{
    if(!ready){const r=rounds.findIndex(matches=>matches.includes(selected));select(r,rounds[r].indexOf(selected),false);return}
    if(ended){rewind();return}
    if(playing){pause();toggle.textContent='재생'}else play();
  };
  select(rIndex,mIndex,false);
  return ()=>{selection++;pause()};
}
