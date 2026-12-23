// Presenter view for the group demo: the bracket fills round by round while a
// featured match of each round plays with the original pixel battle.
import {mountTournament} from './tournament-view.mjs';
import {bracketName,stage} from './bracket.mjs';
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const speeds=[1,2,4];
const label=(rounds,r)=>{const s=stage(rounds,r);return s==='준결승'?'4강':s};

// The match to show big: mine while I am still in, otherwise the closest finish.
function featured(round,meId){
  const mine=round.findIndex(m=>m.b&&(m.a.id===meId||m.b.id===meId));
  if(mine>=0)return mine;
  let best=0,margin=Infinity;
  round.forEach((m,i)=>{
    if(!m.b)return;
    const hp=m.frames?.at(-1)?.hp||[0,0];
    const left=hp[m.winner.id===m.a.id?0:1];
    if(left<margin){margin=left;best=i}
  });
  return best;
}

export function mountShow(host,{rounds,meId,speed=2,auto=true,onSpeed,onAuto,onChampion}){
  const last=rounds.length-1;
  let r=0,watching=0,phase='battle',revealed=-1,timer=0,stopViewer=null,ended=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  host.innerHTML=`<div class="show-bar">
      <div class="show-heading"><span class="show-kicker">자동 토너먼트</span><h1 class="show-title"></h1><p class="show-status" role="status"></p></div>
      <div class="show-controls">
        <button type="button" class="show-auto" aria-pressed="true"></button>
        <button type="button" class="show-speed"></button>
        <button type="button" class="show-next btn"></button>
      </div>
    </div>
    <div class="show-body"><div class="show-stage"></div><div class="show-bracket" aria-label="대진표"></div></div>`;
  const $=s=>host.querySelector(s);
  const autoBtn=$('.show-auto'),speedBtn=$('.show-speed'),nextBtn=$('.show-next');
  const stageHost=$('.show-stage'),bracket=$('.show-bracket');

  function paintControls(){
    autoBtn.textContent=auto?'자동 진행 켜짐':'자동 진행 꺼짐';
    autoBtn.setAttribute('aria-pressed',String(auto));
    speedBtn.textContent=speed+'배속';
    speedBtn.setAttribute('aria-label','전투 속도 '+speed+'배속, 눌러서 바꾸기');
    nextBtn.textContent=phase==='battle'?'경기 결과 바로 보기':r<last?label(rounds,r+1)+' 진행하기 →':'우승자 발표 →';
    $('.show-title').textContent=label(rounds,r)+(r===last?'':' · '+rounds[r].length+'경기');
    $('.show-status').textContent=phase==='battle'
      ?(watching===featured(rounds[r],meId)?'대표 경기를 관전하고 있어요. 대진표의 다른 경기를 눌러도 볼 수 있어요.':'선택한 경기를 관전하고 있어요.')
      :r<last?label(rounds,r)+' 결과가 나왔어요.'+(auto?' 곧 다음 라운드로 넘어가요.':''):'우승자가 정해졌어요!'+(auto?' 곧 우승자를 발표해요.':'');
  }
  function paintBracket(){
    bracket.style.setProperty('--rounds',rounds.length);
    bracket.innerHTML=rounds.map((round,ri)=>{
      const known=ri<=revealed+1;
      return `<section class="show-round${ri===r?' is-current':''}"><h3>${escape(label(rounds,ri))}</h3><div class="show-slots">${round.map((m,mi)=>{
        const done=ri<=revealed;
        const side=p=>{
          if(!known||!p)return '<span class="show-name is-empty">—</span>';
          const won=done&&m.winner.id===p.id;
          return `<span class="show-name${won?' is-won':''}${done&&!won?' is-out':''}${p.id===meId?' is-me':''}">${escape(bracketName(p,true))}</span>`;
        };
        const live=ri===r&&mi===watching&&phase==='battle';
        const delay=reduced.matches||ri!==revealed?'':` style="animation-delay:${(mi*0.08).toFixed(2)}s"`;
        return `<div class="show-slot"><button type="button" class="show-match${live?' is-live':''}${done&&ri===revealed?' is-new':''}" data-r="${ri}" data-m="${mi}"${known&&m.b?'':' disabled'}${delay} aria-label="${escape(label(rounds,ri))} ${mi+1}번째 경기${known&&m.b?' 관전':''}">${side(m.a)}${side(m.b)}</button></div>`;
      }).join('')}</div></section>`;
    }).join('');
  }
  function clear(){clearTimeout(timer);timer=0}
  function play(mi){
    clear();stopViewer?.();
    watching=mi;phase='battle';
    stopViewer=mountTournament(stageHost,rounds,true,r,mi,()=>{},'show',{speed:()=>speed,onEnd:m=>{
      if(m===rounds[r][watching]&&phase==='battle')reveal();
    }});
    paintControls();paintBracket();
  }
  function reveal(){
    clear();phase='reveal';revealed=Math.max(revealed,r);
    paintControls();paintBracket();
    if(auto)timer=setTimeout(next,(r<last?3200:2600)/Math.min(speed,2));
  }
  function next(){
    clear();
    if(phase==='battle'){stopViewer?.();stopViewer=null;reveal();return}
    if(r<last){r++;play(featured(rounds[r],meId));return}
    if(!ended){ended=true;onChampion()}
  }
  autoBtn.onclick=()=>{auto=!auto;onAuto?.(auto);if(!auto)clear();else if(phase==='reveal')timer=setTimeout(next,1200);paintControls()};
  speedBtn.onclick=()=>{speed=speeds[(speeds.indexOf(speed)+1)%speeds.length];onSpeed?.(speed);paintControls()};
  nextBtn.onclick=next;
  bracket.onclick=e=>{
    const btn=e.target.closest('.show-match');if(!btn||btn.disabled)return;
    const ri=Number(btn.dataset.r),mi=Number(btn.dataset.m);
    if(ri===r&&phase==='battle'){if(mi!==watching)play(mi);return}
    // Replays of earlier or finished matches pause the automatic progress.
    auto=false;clear();
    stopViewer?.();watching=mi;
    stopViewer=mountTournament(stageHost,rounds,true,ri,mi,()=>{},'show',{speed:()=>speed,onEnd:m=>{if(ri===r&&m===rounds[r][mi]&&phase==='battle')reveal()}});
    if(ri===r&&phase!=='battle'){/* finished round: just a replay */}
    paintControls();paintBracket();
  };
  play(featured(rounds[0],meId));
  return ()=>{clear();stopViewer?.()};
}
