import {motion} from './character-motion.mjs';
import {tasteMap,mountTasteMap} from './taste-map.mjs';
import {tasteCard,mountTasteCard} from './taste-card.mjs';
import {makeSurvey,makePlayer,tastePoles,typeNames,tasteLabel,tasteTitle,reviewAnswers} from './data.mjs';
import {roleFor,loadSprites} from './arena-motion.mjs';
import {mountBracket,bracketName,stage} from './bracket.mjs';
import {mountTournament} from './tournament-view.mjs';
import {combatProfile,duel,tournament} from './battle.mjs';
import {makeVirtualPlayers,firstRoundPlayers,normalizeVirtualRoundNames} from './virtual.mjs';
import {packRounds,readRounds} from './round-store.mjs';
import {expandBracket} from './result-parts.mjs';
import {demoSizes,makeDemoRoster,demoCode,autoChoices} from './group-demo.mjs';
import {mountShow} from './show.mjs';


const app=document.querySelector('#app'), notice=document.querySelector('#notice');
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const b=(label,action,cls='',extra='')=>'<button class="btn '+cls+'" data-action="'+action+'" '+extra+'>'+escape(label)+'</button>';
const attr=(k,v)=>'data-'+k+'="'+escape(v)+'"';
const name=p=>p?.name||p?.alias||'참가자';
const title=(h,p='')=>'<h1>'+escape(h)+'</h1>'+(p?'<p class="lead">'+escape(p)+'</p>':'');
const stack=s=>'<section class="narrow stack">'+s+'</section>';
const saved=k=>{try{return JSON.parse(localStorage.getItem('haru.mobile.v1.'+k)||'null')}catch{return null}};
const save=(k,v)=>{try{localStorage.setItem('haru.mobile.v1.'+k,JSON.stringify(v))}catch{flash('이 브라우저에서는 진행 상태를 보관할 수 없어요.')}};
let view='home', group=null, state=null, qs=[], choices=[], player=null, players=[], rounds=[], stopViewer=null, waitingTimer=null, groupMode=false, busy=false;
let flashTimer;
// Group demo state (GitHub Pages presentation version, browser only).
const DEMO_NOTE='다른 참가자의 취향은 자동으로 만든 예시예요.';
let demo=null,demoMode=false,demoTimer=0,stopShow=null,showSpeed=2,showAuto=true;
const demoTag='<span class="demo-tag">데모</span>';
let hostVirtual='0',soloVirtual='14',nameDraft='';
function flash(msg){notice.textContent=msg;clearTimeout(flashTimer);flashTimer=setTimeout(()=>notice.textContent='',4200)}
function goto(v){clearTimeout(waitingTimer);view=v;render();window.scrollTo(0,0);app.focus({preventScroll:true});if(v==='waiting')poll()}
// GitHub Pages copy: there is no group server, so group requests are never sent.
async function api(){throw Error('그룹 기능은 원본 서버가 필요해 이 페이지에서는 사용할 수 없어요.')}
function keepGroup(){save('room.'+group.code,group);save('last',group.code)}
function shareUrl(){const u=new URL(location.href);u.hash='';u.search='';u.searchParams.set('room',group.code);return u.href}
function loadState(data){state=data;if(data.player)player=data.player;if(data.revealed){players=data.players;rounds=data.bracket?expandBracket(players,data.bracket):data.rounds;}}
async function refresh(){const code=group.code;const data=await api('/'+code);if(group?.code!==code||view!=='waiting')return;const prior=state;loadState(data);if(!data.revealed&&prior?.count===data.count&&prior?.player?.id===data.player?.id)return;if(view==='waiting'){if(data.revealed)beginResults();else {
  const card=app.querySelector('.badge');
  if(!card)render();
  else {
    const next=document.createElement('template');
    next.innerHTML=waiting();
    const fresh=next.content.querySelector('.badge');
    if(fresh){
      let sibling=card.nextElementSibling;
      while(sibling){const after=sibling.nextElementSibling;sibling.remove();sibling=after}
      while(fresh.nextElementSibling)card.parentNode.append(fresh.nextElementSibling);
      updateVirtualControls();
    }else render();
  }
}}}
function poll(){waitingTimer=setTimeout(async()=>{if(view!=='waiting')return;try{await refresh()}catch{if(view==='waiting')flash('참여 현황을 불러오지 못했어요. 다시 확인할게요.')}if(view==='waiting')poll()},state?.capacity>32&&!group?.hostToken?9000+Math.random()*5000:6000)}
async function openRoom(code){code=String(code||'').trim().toUpperCase();if(!/^[A-Z0-9]{4,16}$/.test(code))throw Error('초대받은 참여코드를 확인해 주세요.');group=saved('room.'+code)||{code};hostVirtual='0';nameDraft='';groupMode=true;player=null;loadState(await api('/'+code));keepGroup();if(state.revealed)beginResults();else goto('waiting')}
async function startGroupSurvey(){const r=await api('/'+group.code+'/join','POST',group.memberToken?{memberToken:group.memberToken}:{});group.memberToken=r.memberToken;qs=r.survey;choices=(group.choices||[]).slice(0,qs.length);keepGroup();goto(choices.length===qs.length?'name':'survey')}
const scenes = [
  ['snow-lobby','첫눈이 내리는 출근길 로비'], ['lunch-office','점심시간의 빈 사무실'],
  ['sunlit-bridge','햇살이 드는 사옥 연결통로'], ['rainy-pantry','비 오는 휴게실'],
  ['cherry-court','벚꽃이 핀 사내 중정'], ['sunset-meeting-room','노을 회의실'],
  ['night-copy-room','야근 끝 복사실'], ['last-shuttle','마지막 셔틀 정류장']
];
const art = '<div class="scene-deck" tabindex="0" role="region" aria-label="사옥 풍경 모음"><div class="scene-back" aria-hidden="true"></div><div class="scene-front" role="img"></div><button type="button" class="scene-pause"></button></div>';
let stopDeck;
function mountDeck(deck) {
  const front=deck.querySelector('.scene-front'), back=deck.querySelector('.scene-back');
  const button=deck.querySelector('button');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let index=0, timer, start, paused=motion.matches;
  function schedule() {
    clearTimeout(timer);
    if(!paused && !document.hidden && !start) timer=setTimeout(()=>move(1),4000);
  }
  function paint(){
    front.style.backgroundImage='var(--scene-'+scenes[index][0]+')';
    front.setAttribute('aria-label',scenes[index][1]);
    back.style.backgroundImage='var(--scene-'+scenes[(index+1)%scenes.length][0]+')';
    button.textContent=paused?'▶':'Ⅱ';
    button.setAttribute('aria-label',paused?'풍경 자동 넘김 시작':'풍경 자동 넘김 일시 정지');
    schedule();
  }
  function move(delta){
    index=(index+delta+scenes.length)%scenes.length;
    paint();
    if(!motion.matches) front.animate([{transform:'translateX('+ (delta*5) +'%) rotate(2deg)',opacity:0.35},{transform:'translateX(0) rotate(-2deg)',opacity:1}],{duration:350,easing:'ease-out'});
  }
  button.onclick=()=>{paused=!paused;paint()};
  deck.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
  };
  deck.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||button.contains(e.target))return;
    start={x:e.clientX,y:e.clientY,id:e.pointerId};
    deck.setPointerCapture(e.pointerId);
    clearTimeout(timer);
  };
  deck.onpointerup=e=>{
    if(!start||e.pointerId!==start.id)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    start=null;
    if(Math.abs(dx)>=32 && Math.abs(dx)>Math.abs(dy)*1.2)move(dx<0?1:-1);
    else schedule();
  };
  deck.onpointercancel=()=>{start=null;schedule()};
  document.addEventListener('visibilitychange',schedule);
  paint();
  return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',schedule)};
}
function home(){const resume=saved('solo');return '<section class="hero"><div><h1>오늘 하루<br><em>우리의 취향은</em></h1><p class="lead">열한 번의 선택으로 나만의 카드를 만들고,<br>함께한 사람들의 취향을 만나보세요.</p></div>'+art+'</section><section class="choices-home"><button class="entry main" data-action="group"><span><b>그룹으로 참여하기</b><small>그룹을 만들거나 참여코드로 들어가요</small></span></button><button class="entry" data-action="solo"><span><b>혼자 체험하기</b><small>원하는 수의 가상 동료와 함께해요</small></span></button></section><div class="home-foot">'+(saved('demo')?.code?'<button class="text-btn" data-action="resumeDemo">데모 그룹 이어보기</button> ':'')+(resume?.player?'<button class="text-btn" data-action="resumeSolo">내 체험 이어보기</button> ':'')+'</div>'}
function groupEntry(){
  const last=saved('demo');
  return stack(title('그룹으로 참여하기','발표용 데모예요. 그룹을 만들면 다른 참가자가 자동으로 들어오고 토너먼트까지 이 브라우저 안에서 진행돼요.')+
    b('새 데모 그룹 만들기','host')+
    (last?.code?b('최근 데모 그룹 다시 열기 · '+last.code,'resumeDemo','secondary'):'')+
    '<form id="joinForm" class="panel"><label class="field"><span>참여코드 '+demoTag+'</span><input name="code" required maxlength="8" autocapitalize="characters" autocomplete="off" placeholder="DEMO로 시작하는 8자리 코드"></label><button class="btn secondary">데모 그룹 들어가기</button><p class="hint">데모 참여코드는 그룹을 만든 이 브라우저에서만 열려요. 다른 기기에서는 들어올 수 없어요.</p></form>');
}
function hostForm(){
  return stack(b('← 그룹 참여로','group','secondary return-link')+title('데모 그룹 만들기','인원을 고르면 나를 뺀 나머지 참가자는 자동으로 채워져요.')+
    '<form id="hostForm" class="panel"><label class="field">그룹 이름<input name="title" required maxlength="50" placeholder="예: 우리 팀의 하루" value="GPT 페스티벌"></label>'+
    '<fieldset class="field demo-size"><legend>전체 인원 (나 포함)</legend>'+demoSizes.map(n=>'<label><input type="radio" name="capacity" value="'+n+'"'+(n===16?' checked':'')+'><span>'+n+'명<small>'+n+'강부터</small></span></label>').join('')+'</fieldset>'+
    '<button class="btn">데모 그룹 만들고 내 카드 만들기</button></form>');
}
function survey(){let n=choices.length,q=qs[n];return stack('<div class="qnum"><strong>'+(n<9?'취향 질문':'상상 질문')+'</strong><span>'+(n+1)+' / '+qs.length+'</span></div><div class="progress"><i style="width:'+((n+1)/qs.length*100)+'%"></i></div><div class="qcard"><h1>'+escape(q.question)+'</h1></div><div>'+q.options.map((o,i)=>'<button class="option" data-action="choose" data-index="'+i+'"><i>'+('AB'[i])+'</i><span>'+escape(o.text)+'</span></button>').join('')+'</div>'+(demoMode?b('남은 질문 자동으로 고르기','autoPick','secondary demo-auto'):'')+(n?b('이전 질문','prev','secondary'):'') )}
function naming(){return stack(title('이 카드에 어떤 이름을 적을까요?','함께하는 사람들에게 보여줄 이름이나 별명을 적어주세요.')+'<form class="panel" id="nameForm"><label class="field">이름 또는 별명<input name="name" required maxlength="24" autocomplete="nickname" placeholder="홍길동" value="'+escape(nameDraft)+'"></label><button class="btn">'+(groupMode?'제출하고 내 취향 카드 보기':demoMode?'내 취향 카드 만들고 대기실로':'내 취향 카드 보기')+'</button></form>'+b('마지막 질문으로','prev','secondary'))}
function front(p){
  const record=groupMode?group:demoMode?demo:saved('solo');
  return tasteCard(p,record?.reviewId===p.id?record.review:null);
}
function countInput(raw){
  const number=Number(raw);
  return String(raw).trim()!==''&&Number.isInteger(number)?number:NaN;
}
function virtualControl(mode){
  const solo=mode==='solo',real=solo?1:state.count,raw=solo?soloVirtual:hostVirtual,max=Math.min(511,512-real);
  return '<div class="virtual-count-box" data-virtual-control="'+mode+'"><label class="field">가상 '+(solo?'동료':'참가자')+' 수<input data-virtual-input type="number" inputmode="numeric" step="1" min="'+(solo?1:0)+'" max="'+max+'" value="'+escape(raw)+'" required></label><p class="hint virtual-count-summary" data-virtual-total aria-live="polite"></p>'+
    b(solo?'전체 결과 보기':'전체 결과 공개하기',solo?'soloReveal':'reveal','virtual-confirm')+'</div>';
}
function updateVirtualControls(){
  const box=app.querySelector('[data-virtual-control]');if(!box)return;
  const input=box.querySelector('[data-virtual-input]'),solo=box.dataset.virtualControl==='solo',real=solo?1:state.count;
  const number=countInput(input.value),minimum=solo?1:0,max=Math.min(511,512-real);
  const valid=Number.isInteger(number)&&number>=minimum&&number<=max;
  const enough=real>=1&&real+number>=2;
  const summary=box.querySelector('[data-virtual-total]');
  summary.textContent=!valid?'가상 인원을 '+minimum+'~'+max+'명 사이로 입력해 주세요.':real===0?'실제 설문 제출자가 1명 이상 필요해요.':!enough?'실제·가상 참가자가 총 2명 이상이어야 해요.':'실제 '+real+'명 + 가상 '+number+'명 = 전체 '+(real+number)+'명';
  box.querySelector('.virtual-confirm').disabled=!valid||!enough;
}
document.addEventListener('input',event=>{
  if(event.target.matches('#nameForm input[name="name"]')){nameDraft=event.target.value;return}
  if(!event.target.matches('[data-virtual-input]'))return;
  if(event.target.closest('[data-virtual-control]').dataset.virtualControl==='solo')soloVirtual=event.target.value;
  else hostVirtual=event.target.value;
  updateVirtualControls();
});
function waiting(){
  const host=!!group.hostToken;
  return stack(title(state.title||'그룹 대기실')+(player?badge(player):'')+
    '<div class="panel stack"><div class="button-row"><div><span class="label">설문 제출 완료</span><div class="count">'+state.count+' / '+state.capacity+'명</div></div>'+b('새로 확인','refresh','secondary')+'</div>'+
    (player?'<p class="hint">내 카드가 저장됐어요. 나중에 같은 초대 링크에서 결과를 확인할 수 있어요.</p>':(state.count===state.capacity?'<p class="hint">설문이 마감됐어요.</p>':b(group.choices?.length?'내 설문 이어하기':'내 설문 시작하기','joinSurvey')))+
    '<p class="hint">'+(host?'참여코드나 초대 링크를 공유하세요. 실제 제출자 1명 이상, 실제·가상 합계 2명 이상이면 결과를 공개할 수 있어요.':'진행자가 공개하면 설문 제출이 마감되고 자동으로 다음 화면으로 넘어가요.')+'</p>'+
    (host&&state.names?.length?'<div class="roster">'+state.names.map(n=>'<span class="pill">'+escape(n)+'</span>').join('')+'</div>':'')+'</div>'+
    (host?'<div class="panel stack"><p><b>참여코드 '+escape(group.code)+'</b></p><div class="actions">'+b('코드 복사','copyCode','secondary')+b('초대 링크 복사','copy','secondary')+'</div>'+
      virtualControl('group')+'<p class="hint">가상 참가자는 선택 사항이에요. 공개하면 실제 설문 제출은 마감돼요.</p></div>':''));
}
function self(){return players.find(p=>p.id===player?.id)||player}
function resultOf(id){if(!id)return '';for(let i=0;i<rounds.length;i++){for(const m of rounds[i]){if((m.a?.id===id||m.b?.id===id)&&m.winner.id!==id){return i===rounds.length-1?'준우승':(i===0?'1회전':roundName(i))+' 탈락'}}}return '우승'}
function roundName(i){return stage(rounds,i)}
let session, match, query='', finalSeen=false, bracketY=0, revealProgress={through:-1,finalSeen:false};
let freeMatch=null, freeQuery='';
const returnHub=()=>b('← 결과 홈','results','secondary return-link');
function showResult(page,replace=false){
  const entry={session,page,match,...(page==='freeWatch'?{freeMatch}:{})};
  history[replace?'replaceState':'pushState'](entry,'');
  goto(page);
  if(page==='tournament')window.scrollTo(0,bracketY);
}
function beginResults(){
  session=crypto.randomUUID();
  match=null;query='';freeMatch=null;freeQuery='';bracketY=0;finalSeen=false;revealProgress={through:Math.max(0,rounds.length-4)-1,finalSeen:false};
  showResult('results',true);
}
window.addEventListener('popstate',event=>{
  const entry=event.state;
  if(session && entry?.session===session){
    match=entry.match;freeMatch=entry.freeMatch??null;
    goto(entry.page);
    if(view==='tournament')window.scrollTo(0,bracketY);
  }else if(session){session=null;goto('home')}
});
function portrait(p){
  const role=roleFor(p);
  return '<canvas class="portrait" role="img" aria-label="'+escape(role.name)+'" width="104" height="102"></canvas>';
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function playPortrait(canvas,role,celebrate=false){
  let raf,stopped=false;
  const g=canvas.getContext('2d');
  const ctx=celebrate?app.querySelector('.gold-dots').getContext('2d'):null;
  loadSprites([role]).then(()=>{
    const start=performance.now();
    let last=-1;
    function paint(now){
      if(stopped||!canvas.isConnected)return;
      const t=reduced.matches?(celebrate?4.8:0):(now-start)/1000;
      if(last!==Math.floor(t*25)){
        last=Math.floor(t*25);
        g.clearRect(0,0,104,102);
        g.drawImage(motion(role,celebrate?1:0,t),0,0);
        if(ctx)confetti(ctx,Math.min(t,4.8));
      }
      if(!reduced.matches && (!celebrate||t<4.8))raf=requestAnimationFrame(paint);
    }
    paint(start);
  }).catch(()=>{if(!stopped)canvas.hidden=true});
  return ()=>{stopped=true;cancelAnimationFrame(raf)};
}
const bits=Array.from({length:95},(_,i)=>[i*73%200,i*43%160,i%4,22+i%25,i*.87])

function confetti(ctx,t){
 ctx.clearRect(0,0,200,160)
 for(let [x,y,k,v,w] of bits){
 x=Math.round(x+7*Math.sin(t*2+w));y=Math.floor((y+t*v)%160)
 if(Math.abs(x-100)<(y<49?45:53))continue
 ctx.fillStyle=['#cc8820','#ffce59','#eab039','#f4bd60'][k]
 if(k===0){ctx.fillRect(x-2,y,5,1);ctx.fillRect(x,y-2,1,5)}
 else ctx.fillRect(x,y,Math.round(2+Math.sin(t*6+w)),k===2?4:2)
 }
}
function championPage(){
  const player=rounds.at(-1)[0].winner;
  return '<section class="champion"><article><div class="champion-stage"><canvas class="gold-dots" aria-hidden="true" width="200" height="160"></canvas>'+
    '<svg class="crown" viewBox="0 0 18 12" shape-rendering="crispEdges"><path fill="#a96809" d="M1 3h3v2h2V3h2V1h2v2h2v2h2V3h3v4h-1v4H2V7H1Z"/><path fill="#ffc642" d="M1 2h2v2h2v2h2V4h1V1h2v3h1v2h2V4h2V2h2v4h-2v2H3V6H1ZM3 9h12v1H3Z"/><path fill="#fff7ce" d="M8 5h2v2H8z"/></svg><h1>오늘의 우승자</h1>'+portrait(player)+'</div>'+
    '<h2>'+escape(bracketName(player,!groupMode))+'</h2><p class="role">'+escape(roleFor(player).name)+'</p>'+
    '<p class="type">'+escape(typeNames[player.taste.join(' · ')] || player.typeName)+'</p><p class="poles">'+escape(tasteTitle(player.taste))+'</p></article>'+
    b('전체 결과 보기','results')+b('결승전 다시 보기','replayFinal','secondary')+'</section>';
}
function results(){
  const me=self();
  const item=(action,label,detail)=>'<button class="destination" data-action="'+action+'"><span><strong>'+label+'</strong><small>'+detail+'</small></span><span aria-hidden="true">→</span></button>';
  return '<section class="narrow stack result-hub'+(finalSeen?' is-finished':'')+'">'+title('우리의 하루',demoMode?demo.title+' · 데모 그룹 '+players.length+'명':(groupMode?state.title:'혼자 체험')+' · '+(groupMode?(state.virtualCount?'실제 '+state.count+'명 + 가상 '+state.virtualCount+'명':state.count+'명'):'실제 1명 + 가상 '+(players.length-1)+'명'))+
    '<div class="destinations">'+(me?item('back','내 카드 보기',escape(roleFor(me).name)+' · 취향과 능력치'):'')+
    item('tasteMap','참석자 취향 지도','유형별로 보고 이름을 눌러 궁합 보기')+
    (demoMode?item('show','자동 토너먼트 시작',players.length+'강부터 우승자 발표까지 자동으로 진행해요'):'')+
    item('tournament',"<svg class=\"game-wordmark\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 428.08 48\" role=\"img\" aria-label=\"LET THE GAMES BEGIN!\"><defs><mask id=\"game-grit\"><rect width=\"100%\" height=\"100%\" fill=\"white\"/><path d=\"M272.63 21.16 l3.17 -0.39\" stroke=\"black\" stroke-width=\"0.67\"/><path d=\"M161.50 27.07 l1.51 -0.78\" stroke=\"black\" stroke-width=\"0.41\"/><path d=\"M142.41 30.98 l2.42 -1.65\" stroke=\"black\" stroke-width=\"0.60\"/><path d=\"M97.80 27.22 l2.58 -0.50\" stroke=\"black\" stroke-width=\"0.57\"/><path d=\"M8.91 19.36 l2.61 -1.26\" stroke=\"black\" stroke-width=\"0.83\"/><path d=\"M262.21 7.81 l2.43 -0.65\" stroke=\"black\" stroke-width=\"0.70\"/><path d=\"M379.39 9.86 l3.31 -0.71\" stroke=\"black\" stroke-width=\"0.36\"/><path d=\"M194.52 20.82 l1.86 -0.67\" stroke=\"black\" stroke-width=\"0.51\"/><path d=\"M293.63 12.41 l2.12 -0.63\" stroke=\"black\" stroke-width=\"0.69\"/><path d=\"M108.20 31.41 l1.09 -1.50\" stroke=\"black\" stroke-width=\"0.51\"/><path d=\"M396.42 33.27 l3.53 -0.34\" stroke=\"black\" stroke-width=\"0.70\"/><path d=\"M224.70 36.25 l2.70 -0.79\" stroke=\"black\" stroke-width=\"0.79\"/><path d=\"M421.87 14.29 l1.44 -0.92\" stroke=\"black\" stroke-width=\"0.64\"/><path d=\"M71.81 26.33 l2.63 -1.42\" stroke=\"black\" stroke-width=\"0.34\"/><path d=\"M63.02 24.11 l3.26 -1.12\" stroke=\"black\" stroke-width=\"0.70\"/><path d=\"M114.78 8.08 l3.07 -1.21\" stroke=\"black\" stroke-width=\"0.27\"/><path d=\"M40.07 30.05 l3.00 -0.59\" stroke=\"black\" stroke-width=\"0.41\"/><path d=\"M179.72 7.68 l1.90 -0.64\" stroke=\"black\" stroke-width=\"0.28\"/><path d=\"M224.40 38.06 l1.23 -1.27\" stroke=\"black\" stroke-width=\"0.62\"/><path d=\"M123.82 28.23 l3.32 -0.66\" stroke=\"black\" stroke-width=\"0.50\"/><path d=\"M267.43 21.53 l1.56 -0.86\" stroke=\"black\" stroke-width=\"0.68\"/><path d=\"M250.07 17.69 l1.84 -0.54\" stroke=\"black\" stroke-width=\"0.65\"/><path d=\"M331.13 15.00 l2.86 -0.40\" stroke=\"black\" stroke-width=\"0.36\"/><path d=\"M253.04 19.11 l2.28 -0.38\" stroke=\"black\" stroke-width=\"0.55\"/><path d=\"M202.89 14.56 l2.88 -0.61\" stroke=\"black\" stroke-width=\"0.46\"/><path d=\"M48.82 35.58 l2.67 -1.56\" stroke=\"black\" stroke-width=\"0.46\"/><path d=\"M329.97 29.04 l1.14 -1.59\" stroke=\"black\" stroke-width=\"0.55\"/><path d=\"M141.79 19.27 l1.83 -1.37\" stroke=\"black\" stroke-width=\"0.51\"/><path d=\"M179.35 21.63 l3.06 -1.12\" stroke=\"black\" stroke-width=\"0.39\"/><path d=\"M247.22 38.93 l2.09 -1.50\" stroke=\"black\" stroke-width=\"0.75\"/><path d=\"M196.41 39.17 l1.75 -0.62\" stroke=\"black\" stroke-width=\"0.49\"/><path d=\"M52.98 9.51 l2.05 -0.98\" stroke=\"black\" stroke-width=\"0.61\"/><path d=\"M372.46 25.68 l2.59 -0.30\" stroke=\"black\" stroke-width=\"0.25\"/><path d=\"M216.60 15.69 l3.99 -1.46\" stroke=\"black\" stroke-width=\"0.34\"/><path d=\"M22.00 34.32 l3.91 -1.33\" stroke=\"black\" stroke-width=\"0.29\"/><path d=\"M381.73 29.68 l3.66 -1.22\" stroke=\"black\" stroke-width=\"0.66\"/><path d=\"M380.24 20.70 l1.53 -0.54\" stroke=\"black\" stroke-width=\"0.47\"/><path d=\"M341.73 34.68 l2.26 -0.60\" stroke=\"black\" stroke-width=\"0.32\"/><path d=\"M127.46 35.23 l1.17 -1.18\" stroke=\"black\" stroke-width=\"0.82\"/><path d=\"M230.18 30.63 l1.11 -0.94\" stroke=\"black\" stroke-width=\"0.67\"/><path d=\"M63.77 16.23 l2.48 -1.47\" stroke=\"black\" stroke-width=\"0.60\"/><path d=\"M264.46 24.40 l1.80 -1.64\" stroke=\"black\" stroke-width=\"0.70\"/><path d=\"M26.31 39.75 l3.33 -0.42\" stroke=\"black\" stroke-width=\"0.71\"/><path d=\"M414.13 19.57 l2.83 -0.47\" stroke=\"black\" stroke-width=\"0.43\"/><path d=\"M88.86 13.06 l1.86 -0.64\" stroke=\"black\" stroke-width=\"0.60\"/><path d=\"M293.00 39.75 l3.98 -0.33\" stroke=\"black\" stroke-width=\"0.76\"/><path d=\"M122.12 19.76 l3.87 -0.53\" stroke=\"black\" stroke-width=\"0.81\"/><path d=\"M125.86 38.76 l1.92 -1.02\" stroke=\"black\" stroke-width=\"0.27\"/><path d=\"M344.31 33.35 l1.83 -1.37\" stroke=\"black\" stroke-width=\"0.74\"/><path d=\"M329.11 10.39 l3.82 -0.78\" stroke=\"black\" stroke-width=\"0.34\"/><path d=\"M27.79 37.68 l2.09 -0.50\" stroke=\"black\" stroke-width=\"0.78\"/><path d=\"M67.74 13.75 l2.77 -0.49\" stroke=\"black\" stroke-width=\"0.80\"/><path d=\"M23.19 23.52 l1.08 -1.08\" stroke=\"black\" stroke-width=\"0.76\"/><path d=\"M22.54 35.00 l3.52 -1.50\" stroke=\"black\" stroke-width=\"0.53\"/><path d=\"M360.11 14.86 l3.52 -0.93\" stroke=\"black\" stroke-width=\"0.85\"/><path d=\"M51.78 38.96 l3.30 -0.50\" stroke=\"black\" stroke-width=\"0.65\"/><path d=\"M146.16 7.60 l2.61 -1.59\" stroke=\"black\" stroke-width=\"0.27\"/><path d=\"M293.79 7.49 l3.99 -1.17\" stroke=\"black\" stroke-width=\"0.84\"/><path d=\"M137.06 35.11 l2.42 -1.49\" stroke=\"black\" stroke-width=\"0.66\"/><path d=\"M210.06 37.41 l1.69 -0.88\" stroke=\"black\" stroke-width=\"0.59\"/><path d=\"M328.32 30.40 l1.74 -1.02\" stroke=\"black\" stroke-width=\"0.70\"/><path d=\"M402.80 23.82 l2.56 -0.36\" stroke=\"black\" stroke-width=\"0.45\"/><path d=\"M336.36 21.66 l1.17 -1.54\" stroke=\"black\" stroke-width=\"0.33\"/><path d=\"M79.69 38.23 l3.47 -0.81\" stroke=\"black\" stroke-width=\"0.27\"/><path d=\"M147.31 16.82 l2.01 -1.31\" stroke=\"black\" stroke-width=\"0.68\"/><path d=\"M174.69 7.13 l3.18 -1.33\" stroke=\"black\" stroke-width=\"0.71\"/><path d=\"M115.76 37.73 l1.26 -0.97\" stroke=\"black\" stroke-width=\"0.42\"/><path d=\"M143.71 13.65 l2.55 -1.59\" stroke=\"black\" stroke-width=\"0.85\"/><path d=\"M416.50 36.13 l2.11 -1.52\" stroke=\"black\" stroke-width=\"0.63\"/><path d=\"M394.73 39.15 l1.42 -0.57\" stroke=\"black\" stroke-width=\"0.35\"/><path d=\"M360.26 10.31 l1.34 -0.72\" stroke=\"black\" stroke-width=\"0.79\"/><path d=\"M90.00 19.47 l1.69 -1.40\" stroke=\"black\" stroke-width=\"0.65\"/><path d=\"M365.68 30.58 l3.47 -0.86\" stroke=\"black\" stroke-width=\"0.80\"/><path d=\"M23.05 7.45 l3.92 -1.35\" stroke=\"black\" stroke-width=\"0.27\"/><path d=\"M295.31 20.40 l1.28 -0.79\" stroke=\"black\" stroke-width=\"0.73\"/><path d=\"M157.50 29.37 l1.53 -1.34\" stroke=\"black\" stroke-width=\"0.80\"/><path d=\"M187.87 35.55 l3.53 -1.06\" stroke=\"black\" stroke-width=\"0.74\"/><path d=\"M172.40 24.15 l2.53 -1.46\" stroke=\"black\" stroke-width=\"0.36\"/><path d=\"M281.86 31.39 l2.11 -0.81\" stroke=\"black\" stroke-width=\"0.38\"/><path d=\"M313.50 8.28 l3.00 -0.84\" stroke=\"black\" stroke-width=\"0.40\"/><path d=\"M212.05 7.58 l3.01 -0.91\" stroke=\"black\" stroke-width=\"0.70\"/><path d=\"M55.08 34.96 l3.51 -1.52\" stroke=\"black\" stroke-width=\"0.67\"/><path d=\"M166.73 22.17 l2.81 -1.41\" stroke=\"black\" stroke-width=\"0.81\"/><path d=\"M271.49 15.17 l2.51 -1.25\" stroke=\"black\" stroke-width=\"0.27\"/><path d=\"M350.04 13.24 l1.94 -1.04\" stroke=\"black\" stroke-width=\"0.43\"/><path d=\"M70.23 21.05 l2.66 -1.14\" stroke=\"black\" stroke-width=\"0.58\"/><path d=\"M206.17 24.05 l1.58 -1.68\" stroke=\"black\" stroke-width=\"0.55\"/><path d=\"M276.41 16.47 l1.58 -1.43\" stroke=\"black\" stroke-width=\"0.30\"/><path d=\"M221.87 24.50 l3.64 -1.53\" stroke=\"black\" stroke-width=\"0.48\"/><path d=\"M284.22 25.78 l2.19 -0.85\" stroke=\"black\" stroke-width=\"0.71\"/><path d=\"M158.36 34.78 l1.06 -1.02\" stroke=\"black\" stroke-width=\"0.75\"/><path d=\"M413.56 32.74 l3.27 -1.51\" stroke=\"black\" stroke-width=\"0.46\"/><path d=\"M402.67 31.64 l2.76 -1.52\" stroke=\"black\" stroke-width=\"0.27\"/><path d=\"M25.18 8.03 l1.90 -1.58\" stroke=\"black\" stroke-width=\"0.82\"/><path d=\"M215.73 32.29 l1.13 -0.37\" stroke=\"black\" stroke-width=\"0.33\"/><path d=\"M391.60 37.01 l3.27 -1.15\" stroke=\"black\" stroke-width=\"0.63\"/><path d=\"M86.06 28.44 l2.25 -0.82\" stroke=\"black\" stroke-width=\"0.27\"/><path d=\"M423.87 20.22 l1.93 -0.46\" stroke=\"black\" stroke-width=\"0.43\"/><path d=\"M18.04 19.20 l1.39 -0.87\" stroke=\"black\" stroke-width=\"0.38\"/><path d=\"M76.71 15.24 l3.29 -0.56\" stroke=\"black\" stroke-width=\"0.83\"/><path d=\"M95.20 31.40 l1.27 -0.46\" stroke=\"black\" stroke-width=\"0.43\"/><path d=\"M342.45 29.74 l1.06 -1.58\" stroke=\"black\" stroke-width=\"0.44\"/><path d=\"M420.38 17.42 l3.90 -0.64\" stroke=\"black\" stroke-width=\"0.65\"/><path d=\"M123.21 30.99 l3.19 -0.86\" stroke=\"black\" stroke-width=\"0.50\"/><path d=\"M350.53 31.89 l3.58 -1.68\" stroke=\"black\" stroke-width=\"0.37\"/><path d=\"M283.88 32.58 l3.86 -1.52\" stroke=\"black\" stroke-width=\"0.36\"/><path d=\"M131.06 7.12 l3.77 -1.64\" stroke=\"black\" stroke-width=\"0.51\"/><path d=\"M211.07 18.15 l1.21 -1.07\" stroke=\"black\" stroke-width=\"0.51\"/><path d=\"M287.42 21.72 l2.38 -0.96\" stroke=\"black\" stroke-width=\"0.73\"/><path d=\"M49.67 15.28 l2.64 -0.51\" stroke=\"black\" stroke-width=\"0.29\"/><path d=\"M19.22 35.35 l3.90 -0.66\" stroke=\"black\" stroke-width=\"0.54\"/><path d=\"M102.83 38.45 l1.40 -1.40\" stroke=\"black\" stroke-width=\"0.75\"/><path d=\"M244.00 30.38 l3.33 -0.44\" stroke=\"black\" stroke-width=\"0.71\"/><path d=\"M38.39 9.27 l1.05 -0.59\" stroke=\"black\" stroke-width=\"0.76\"/><path d=\"M410.10 29.76 l1.47 -1.29\" stroke=\"black\" stroke-width=\"0.65\"/><path d=\"M345.87 10.26 l3.91 -1.16\" stroke=\"black\" stroke-width=\"0.51\"/><path d=\"M181.11 11.72 l3.85 -1.60\" stroke=\"black\" stroke-width=\"0.56\"/><path d=\"M76.26 30.83 l3.13 -1.58\" stroke=\"black\" stroke-width=\"0.80\"/><path d=\"M345.33 29.46 l3.65 -0.84\" stroke=\"black\" stroke-width=\"0.26\"/><path d=\"M131.67 34.63 l3.62 -1.26\" stroke=\"black\" stroke-width=\"0.68\"/><path d=\"M27.86 10.73 l2.87 -1.55\" stroke=\"black\" stroke-width=\"0.55\"/><path d=\"M266.58 28.15 l2.14 -1.30\" stroke=\"black\" stroke-width=\"0.46\"/><path d=\"M365.61 31.70 l3.40 -1.43\" stroke=\"black\" stroke-width=\"0.76\"/><path d=\"M317.25 22.62 l2.26 -0.64\" stroke=\"black\" stroke-width=\"0.70\"/><path d=\"M268.65 31.18 l4.00 -1.47\" stroke=\"black\" stroke-width=\"0.64\"/><path d=\"M138.56 33.46 l2.21 -1.25\" stroke=\"black\" stroke-width=\"0.31\"/><path d=\"M10.33 27.01 l1.92 -1.34\" stroke=\"black\" stroke-width=\"0.73\"/><path d=\"M361.13 7.82 l3.06 -0.88\" stroke=\"black\" stroke-width=\"0.39\"/><path d=\"M309.23 25.00 l1.88 -1.37\" stroke=\"black\" stroke-width=\"0.42\"/><path d=\"M231.80 17.84 l2.38 -0.62\" stroke=\"black\" stroke-width=\"0.78\"/><path d=\"M294.86 19.29 l1.16 -1.50\" stroke=\"black\" stroke-width=\"0.58\"/><path d=\"M388.94 9.40 l2.20 -1.33\" stroke=\"black\" stroke-width=\"0.63\"/><path d=\"M415.99 25.01 l2.65 -1.37\" stroke=\"black\" stroke-width=\"0.53\"/><path d=\"M389.89 18.83 l1.80 -0.89\" stroke=\"black\" stroke-width=\"0.69\"/><path d=\"M418.06 25.76 l2.39 -0.73\" stroke=\"black\" stroke-width=\"0.79\"/><path d=\"M18.60 35.37 l2.82 -1.27\" stroke=\"black\" stroke-width=\"0.77\"/><path d=\"M177.23 17.51 l2.52 -0.88\" stroke=\"black\" stroke-width=\"0.62\"/><path d=\"M232.46 25.13 l2.96 -0.57\" stroke=\"black\" stroke-width=\"0.66\"/><path d=\"M87.14 15.83 l3.07 -1.52\" stroke=\"black\" stroke-width=\"0.66\"/><path d=\"M387.16 35.66 l1.37 -1.66\" stroke=\"black\" stroke-width=\"0.70\"/><path d=\"M422.84 35.83 l3.51 -0.81\" stroke=\"black\" stroke-width=\"0.55\"/><path d=\"M88.51 14.39 l2.49 -1.36\" stroke=\"black\" stroke-width=\"0.53\"/><path d=\"M190.00 21.65 l3.67 -1.70\" stroke=\"black\" stroke-width=\"0.54\"/><path d=\"M330.52 23.40 l2.05 -0.99\" stroke=\"black\" stroke-width=\"0.54\"/><path d=\"M346.80 13.26 l1.54 -1.45\" stroke=\"black\" stroke-width=\"0.58\"/><path d=\"M173.14 24.06 l3.78 -0.94\" stroke=\"black\" stroke-width=\"0.28\"/><path d=\"M204.92 25.55 l1.89 -0.99\" stroke=\"black\" stroke-width=\"0.61\"/><path d=\"M402.10 36.59 l3.81 -0.77\" stroke=\"black\" stroke-width=\"0.40\"/><path d=\"M37.48 35.00 l3.30 -1.64\" stroke=\"black\" stroke-width=\"0.79\"/><path d=\"M382.23 37.47 l3.75 -0.53\" stroke=\"black\" stroke-width=\"0.42\"/></mask><linearGradient id=\"game-fire\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#7f210a\"/><stop offset=\".28\" stop-color=\"#c1360b\"/><stop class=\"game-heat\" offset=\".56\" stop-color=\"#ed731c\"/><stop offset=\".78\" stop-color=\"#da460b\"/><stop offset=\"1\" stop-color=\"#a6220d\"/></linearGradient><linearGradient id=\"game-flame-fire\" x1=\"0\" y1=\"1\" x2=\"0\" y2=\"0\"><stop offset=\"0\" stop-color=\"#cb320b\"/><stop offset=\".5\" stop-color=\"#e75a12\"/><stop offset=\"1\" stop-color=\"#ffb24b\"/></linearGradient></defs><g fill=\"url(#game-flame-fire)\" aria-hidden=\"true\"><path class=\"game-flame\" d=\"M11 12 Q9 6 14 1 Q19 -2 17 -5 Q24 -3 21 5 Q24 9 11 12Z\"/><path class=\"game-flame\" d=\"M63 12 Q61 6 66 1 Q65 -2 67 -9 Q76 -3 73 5 Q76 9 63 12Z\"/><path class=\"game-flame\" d=\"M126 12 Q124 6 129 1 Q134 -2 132 -4 Q139 -3 136 5 Q139 9 126 12Z\"/><path class=\"game-flame\" d=\"M185 12 Q183 6 188 1 Q187 -2 189 -8 Q198 -3 195 5 Q198 9 185 12Z\"/><path class=\"game-flame\" d=\"M241 12 Q239 6 244 1 Q249 -2 247 -4 Q254 -3 251 5 Q254 9 241 12Z\"/><path class=\"game-flame\" d=\"M303 12 Q301 6 306 1 Q305 -2 307 -7 Q316 -3 313 5 Q316 9 303 12Z\"/><path class=\"game-flame\" d=\"M361 12 Q359 6 364 1 Q369 -2 367 -6 Q374 -3 371 5 Q374 9 361 12Z\"/><path class=\"game-flame\" d=\"M409 12 Q407 6 412 1 Q411 -2 413 -3 Q422 -3 419 5 Q422 9 409 12Z\"/></g><g aria-hidden=\"true\"><circle class=\"game-ember\" cx=\"25\" cy=\"2\" r=\"1.4\" fill=\"#b83a0d\"/><circle class=\"game-ember\" cx=\"84\" cy=\"3\" r=\"1.8\" fill=\"#f28c24\"/><circle class=\"game-ember\" cx=\"146\" cy=\"1\" r=\"1.3\" fill=\"#d9470d\"/><circle class=\"game-ember\" cx=\"213\" cy=\"3\" r=\"1.8\" fill=\"#ed7918\"/><circle class=\"game-ember\" cx=\"274\" cy=\"2\" r=\"1.2\" fill=\"#bf340a\"/><circle class=\"game-ember\" cx=\"335\" cy=\"4\" r=\"1.6\" fill=\"#f09022\"/><circle class=\"game-ember\" cx=\"392\" cy=\"2\" r=\"1.4\" fill=\"#c63c10\"/></g><g mask=\"url(#game-grit)\"><path class=\"game-burning-ink\" fill=\"url(#game-fire)\" stroke=\"#7b250c\" stroke-width=\"13\" paint-order=\"stroke fill\" transform=\"translate(4 43) scale(0.050666666666666665 -0.050666666666666665)\" d=\"M-5 0 146 714H313L193 146H357L326 0ZM382 0 533 714H853L822 570H669L642 441H785L753 297H612L580 146H734L702 0ZM864 0 983 567H871L903 714H1295L1264 567H1150L1031 0ZM1441 0 1560 567H1448L1480 714H1872L1841 567H1727L1608 0ZM1780 0 1931 714H2098L2041 444H2159L2217 714H2384L2232 0H2065L2128 298H2010L1947 0ZM2327 0 2478 714H2798L2767 570H2614L2587 441H2730L2698 297H2557L2525 146H2679L2647 0ZM3150 -10Q3039 -10 2986.5 51.0Q2934 112 2934 221Q2934 288 2947.5 359.0Q2961 430 2989.5 495.0Q3018 560 3061.5 612.0Q3105 664 3164.5 694.0Q3224 724 3300 724Q3345 724 3392.0 708.5Q3439 693 3464 671L3400 540Q3374 557 3346.0 567.5Q3318 578 3283 578Q3244 578 3212.0 545.5Q3180 513 3157.0 461.0Q3134 409 3121.5 350.5Q3109 292 3109 239Q3109 137 3164 137Q3184 137 3205 143L3232 276H3165L3195 418H3427L3346 35Q3289 13 3237.0 1.5Q3185 -10 3150 -10ZM3372 0 3677 717H3890L3898 0H3720L3725 139H3606L3555 0ZM3662 284H3735L3744 469Q3745 493 3745.5 516.5Q3746 540 3750 568H3747Q3743 542 3736.5 519.5Q3730 497 3722 472ZM3942 0 4093 714H4310L4317 302H4320L4490 714H4721L4569 0H4407L4474 323Q4479 343 4484.0 362.0Q4489 381 4494 400H4491L4321 0H4185L4179 394H4177Q4173 364 4168.5 337.0Q4164 310 4159 286L4099 0ZM4665 0 4816 714H5136L5105 570H4952L4925 441H5068L5036 297H4895L4863 146H5017L4985 0ZM5226 -10Q5120 -10 5058 37L5095 207Q5120 185 5156.5 166.0Q5193 147 5227 147Q5241 147 5257.0 152.0Q5273 157 5284.0 171.0Q5295 185 5295 213Q5295 236 5284.5 254.5Q5274 273 5240 305Q5197 346 5176.0 386.5Q5155 427 5155 490Q5155 554 5181.0 607.0Q5207 660 5259.5 692.0Q5312 724 5392 724Q5438 724 5483.5 708.0Q5529 692 5558 670L5488 525Q5463 545 5435.5 557.5Q5408 570 5387 570Q5366 570 5348.5 555.5Q5331 541 5331 507Q5331 488 5343.0 469.0Q5355 450 5392 415Q5432 378 5452.0 335.5Q5472 293 5472 235Q5472 173 5445.5 117.0Q5419 61 5364.5 25.5Q5310 -10 5226 -10ZM5652 0 5803 714H5996Q6044 714 6086.5 700.0Q6129 686 6155.5 652.5Q6182 619 6182 561Q6182 498 6151.5 447.5Q6121 397 6057 374L6056 370Q6088 356 6106.5 322.0Q6125 288 6125 241Q6125 180 6097.0 125.0Q6069 70 6014.5 35.0Q5960 0 5878 0ZM5937 436Q5968 436 5986.5 466.5Q6005 497 6005 532Q6005 576 5963 576H5940L5911 436ZM5878 141Q5916 141 5934.5 174.0Q5953 207 5953 250Q5953 303 5912 303H5883L5850 141ZM6154 0 6305 714H6625L6594 570H6441L6414 441H6557L6525 297H6384L6352 146H6506L6474 0ZM6816 -10Q6705 -10 6652.5 51.0Q6600 112 6600 221Q6600 288 6613.5 359.0Q6627 430 6655.5 495.0Q6684 560 6727.5 612.0Q6771 664 6830.5 694.0Q6890 724 6966 724Q7011 724 7058.0 708.5Q7105 693 7130 671L7066 540Q7040 557 7012.0 567.5Q6984 578 6949 578Q6910 578 6878.0 545.5Q6846 513 6823.0 461.0Q6800 409 6787.5 350.5Q6775 292 6775 239Q6775 137 6830 137Q6850 137 6871 143L6898 276H6831L6861 418H7093L7012 35Q6955 13 6903.0 1.5Q6851 -10 6816 -10ZM7059 0 7077 86 7167 126 7264 588 7192 628 7210 714H7541L7523 628L7431 588L7334 126L7409 86L7390 0ZM7451 0 7602 714H7787L7857 306H7860Q7866 346 7872.5 383.5Q7879 421 7884 447L7940 714H8096L7945 0H7760L7690 421H7688Q7681 375 7675.0 336.0Q7669 297 7664 271L7607 0ZM8099 252 8175 714H8357L8238 252ZM8116 -12Q8038 -12 8038 56Q8038 103 8067.5 139.0Q8097 175 8153 175Q8186 175 8205.0 157.5Q8224 140 8224 108Q8224 53 8191.0 20.5Q8158 -12 8116 -12Z\"/></g></svg>",'한 라운드씩 결과를 열고 경기를 관전해요')+
    (finalSeen?item('champion','우승자 보기','오늘의 우승자와 취향 유형')+(me&&players.some(p=>p.id!==me.id)?item('freeDuel','자유 대전','원하는 상대와 한판 승부'):''):'')+'</div>'+(demoMode?'<p class="hint demo-note">'+demoTag+' '+DEMO_NOTE+'</p>':'')+'</section>';
}
function tournamentPage(){
  const me=self();
  return '<section class="stack">'+returnHub()+title('토너먼트 대진표','한 라운드씩 결과를 공개해 보세요.')+
    (me && finalSeen?'<p class="hint">내 결과 · '+escape(resultOf(me.id))+'</p>':'')+
    '<div id="bracket"></div></section>';
}
function watch(r,i){
  if(!rounds[r]?.[i]?.b||r>revealProgress.through)return;
  bracketY=window.scrollY;
  match=[r,i];
  showResult('watch');
}
function watchPage(){
  return '<section class="narrow"><div class="button-row">'+b('← 대진표로','tournament','secondary return-link')+returnHub()+'</div><div id="draw"></div></section>';
}
function metOpponents(me){
  const met=new Set();
  for(const round of rounds)for(const m of round){
    if(!m.b)continue;
    if(m.a.id===me.id)met.add(m.b.id);
    else if(m.b.id===me.id)met.add(m.a.id);
  }
  return met;
}
function duelAvatar(p){return '<canvas class="duel-avatar" aria-hidden="true" data-player="'+escape(p.id)+'" width="104" height="102"></canvas>'}
function freeDuelPage(){
  const me=self();
  if(!finalSeen||!me)return stack(returnHub()+title('자유 대전','결승전 관전 후 열려요.'));
  const met=metOpponents(me);
  const opponents=players.filter(p=>p.id!==me.id).sort((a,b)=>Number(met.has(a.id))-Number(met.has(b.id))||bracketName(a,!groupMode).localeCompare(bracketName(b,!groupMode),'ko'));
  return '<section class="narrow stack free-duel">'+returnHub()+title('자유 대전','대결할 상대를 선택해 주세요.')+
    '<div class="duel-self">'+duelAvatar(me)+'<div><span class="label">나의 캐릭터</span><div class="duel-self-name">'+escape(bracketName(me,!groupMode))+'</div><div class="duel-self-role">'+escape(roleFor(me).name)+'</div></div></div>'+
    '<input class="duel-search" type="search" placeholder="상대 이름 검색" aria-label="상대 이름 검색" autocomplete="off">'+
    '<div class="duel-roster">'+opponents.map(p=>'<button type="button" class="duel-opponent" data-action="startFreeDuel" '+attr('opponent',p.id)+'>'+duelAvatar(p)+'<span class="duel-person"><strong>'+escape(bracketName(p,!groupMode))+'</strong><small>'+escape(roleFor(p).name)+'</small></span></button>').join('')+'</div><p class="duel-empty" hidden role="status">검색 결과가 없어요.</p></section>';
}
function mountFreeDuel(){
  const host=app.querySelector('.free-duel');if(!host)return;
  const input=host.querySelector('.duel-search'),rows=[...host.querySelectorAll('.duel-opponent')];
  function filter(){
    freeQuery=input.value;const text=freeQuery.trim().toLocaleLowerCase('ko');
    rows.forEach(row=>row.hidden=!row.querySelector('strong').textContent.toLocaleLowerCase('ko').includes(text));
    host.querySelector('.duel-empty').hidden=rows.some(row=>!row.hidden);
  }
  input.value=freeQuery;input.addEventListener('input',filter);filter();
  const roster=new Map(players.map(p=>[String(p.id),p]));
  const images=[...host.querySelectorAll('.duel-avatar')].map(canvas=>[canvas,roster.get(canvas.dataset.player)]).filter(([,p])=>p);
  const cast=images.map(([,p])=>roleFor(p));
  loadSprites(cast).then(()=>{if(!host.isConnected)return;images.forEach(([canvas],i)=>canvas.getContext('2d').drawImage(motion(cast[i],0,0),0,0))}).catch(()=>{});
}
function freeWatchPage(){
  if(!finalSeen||!freeMatch)return stack(returnHub()+title('자유 대전','상대를 선택해 주세요.'));
  return '<section class="narrow"><div class="button-row">'+b('← 다른 상대 선택','freeDuel','secondary return-link')+returnHub()+'</div><div id="draw"></div></section>';
}
function startFreeDuel(id){
  const me=self(),opponent=players.find(p=>String(p.id)===String(id));
  if(!finalSeen||!me||!opponent||me.id===opponent.id)return;
  const card=p=>({...p,name:bracketName(p,!groupMode)});
  freeMatch=duel(card(me),card(opponent));
  showResult('freeWatch');
}
function badgeReverse(p) {
  const legacy = p.stats && !p.axes && !rounds.some(round => round.some(m => m.rulesVersion === 2));
  const profile = combatProfile(p);
  const rows = legacy ? ['공격','방어','체력','민첩'].map((label,i) => [label,p.stats[i]]) : [
    ['체력',profile.health], ['한 방 피해',profile.low === profile.high ? profile.low : profile.low+'~'+profile.high],
    ['공격 간격',(profile.intervalMs/1000)+'초']
  ];
  const guard = p.taste[2] === '자세히' ? '집중 방어 · 강한 한 방의 피해를 더 많이 줄여요.' : '고른 방어 · 잦은 공격의 피해를 조금씩 줄여요.';
  const stats = rows.map(([label,value]) => '<div class="stat"><span class="label">'+label+'</span><strong>'+escape(value)+'</strong></div>').join('');
  return '<div class="badge-photo">'+portrait(p)+'</div><div class="badge-bio"><p>'+escape(name(p))+'의 캐릭터</p><h2>'+escape(roleFor(p).name)+'</h2>'+escape(tasteTitle(p.taste))+'</div>'+
    '<div class="badge-stats">'+stats+'</div><div class="badge-info">'+
    (legacy?'':'<p><b>방어</b><span>'+guard+'</span></p>')+'<p><b>필살기</b><span>'+escape(p.timing)+' '+escape(p.effect)+'</span></p></div>';
}
function badge(p){
  return '<div class="badge"><div class="badge-stage"><div class="badge-inner">'+front(p)+
    '<article class="badge-reverse" inert>'+badgeReverse(p)+'</article></div></div>'+
    '<button type="button" class="btn secondary badge-flip">뒤집어 내 캐릭터 보기</button></div>';
}
function back(){return stack(returnHub()+badge(self()))}
function mountBadge(el,p){
  const face=el.querySelector('.taste-sheet'),reverse=el.querySelector('.badge-reverse');
  const inner=el.querySelector('.badge-inner'),btn=el.querySelector('.badge-flip');
  let shown=p;
  function updatePortrait(){
    stopViewer?.();stopViewer=null;
    if(inner.classList.contains('flipped'))stopViewer=playPortrait(reverse.querySelector('.portrait'),roleFor(shown));
  }
  function preview(){
    const axes=Array.from(face.querySelectorAll('.axis'),row=>2*Number(row.querySelectorAll('small')[1].textContent)-3);
    if(axes.length!==3)return;
    const taste=axes.map((v,i)=>tastePoles[i][Number(v>0)]);
    const tmp={...p,axes,taste,typeName:typeNames[taste.join(' · ')]};
    reverse.innerHTML=badgeReverse(tmp);
    shown=tmp;updatePortrait();
  }
  face.addEventListener('change',preview);
  face.querySelector('.trial button').addEventListener('click',preview);
  function flip(){
    const flipped=inner.classList.toggle('flipped');
    face.querySelectorAll('details').forEach(d=>d.open=false);
    updatePortrait();
    face.inert=flipped;reverse.inert=!flipped;
    btn.textContent=flipped?'뒤집어 내 취향 보기':'뒤집어 내 캐릭터 보기';
    if(el.getBoundingClientRect().top<0)el.scrollIntoView({block:'start'});
  }
  btn.onclick=flip;
  let start=null,ignore=0;
  inner.onpointerdown=e=>{start=e.isPrimary&&!e.target.closest('details,button,input,label')?[e.clientX,e.clientY]:null};
  inner.onpointercancel=()=>start=null;
  inner.onpointerup=e=>{
    if(!start)return;
    const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3){ignore=Date.now()+400;flip()}
  };
  inner.onclick=e=>{if(Date.now()>ignore&&!e.target.closest('details,button,input,label'))flip()};
  updatePortrait();
}
// Load only the selected match, sharing a request when a visitor navigates
// back and forth. Keep completed timelines for the current result session only.
const replayPending=new WeakMap();
function loadReplay(m,r,i){
  if(Array.isArray(m.log))return Promise.resolve();
  if(replayPending.has(m))return replayPending.get(m);
  const promise=api('/'+group.code+'/match/'+r+'/'+i).then(data=>{
    if(data.aId!==m.a.id||data.bId!==m.b.id||data.winnerId!==m.winner.id||!Array.isArray(data.log))throw Error('경기 정보를 다시 확인해 주세요.');
    m.log=data.log;m.frames=data.frames;m.rulesVersion=data.rulesVersion;
  }).finally(()=>replayPending.delete(m));
  replayPending.set(m,promise);return promise;
}
function mountWatch(){
  const host=app.querySelector('#draw'),[r,i]=match,m=rounds[r]?.[i];
  if(!host||!m?.b)return;
  let cancelled=false;
  const mount=()=>{
    if(cancelled||!host.isConnected)return;
    stopViewer=mountTournament(host,rounds,!groupMode,r,i,()=>{finalSeen=true;revealProgress.finalSeen=true});
  };
  if(Array.isArray(m.log)){mount();return;}
  host.innerHTML='<p class="hint" role="status">경기를 불러오는 중…</p>';
  stopViewer=()=>{cancelled=true};
  loadReplay(m,r,i).then(mount).catch(err=>{
    if(cancelled||!host.isConnected)return;
    host.innerHTML='<p class="hint" role="status">'+escape(err.message)+'</p>'+b('다시 불러오기','retryReplay','secondary');
  });
}
function demoPills(){
  const joined=demo.others.slice(0,demo.joined);
  return '<span class="pill is-me">'+escape(name(player))+' (나)</span>'+joined.map(p=>'<span class="pill">'+escape(p.name)+'</span>').join('');
}
function demoCount(){return (1+demo.joined)+' / '+demo.capacity+'명'}
function demoWait(){
  const full=demo.joined>=demo.others.length;
  return '<section class="narrow stack demo-wait"><div class="demo-head"><p class="demo-kicker">'+demoTag+' 그룹 대기실</p>'+title(demo.title)+'</div>'+badge(player)+
    '<div class="panel stack demo-room"><div class="button-row"><div><span class="label">참여 완료</span><div class="count" data-demo-count>'+demoCount()+'</div></div>'+
    b('바로 모두 채우기','fillNow','secondary',full?'hidden':'')+'</div>'+
    '<div class="progress"><i data-demo-bar style="width:'+((1+demo.joined)/demo.capacity*100)+'%"></i></div>'+
    '<div class="roster" data-demo-roster aria-live="polite">'+demoPills()+'</div>'+
    '<p class="hint">'+DEMO_NOTE+' 실제로 설문에 답한 사람은 나뿐이에요.</p>'+
    b('결과 공개하고 토너먼트 준비','demoReveal','demo-reveal',full?'':'disabled')+'</div>'+
    '<div class="panel stack demo-code"><p><b>참여코드 '+escape(demo.code)+'</b> '+demoTag+'</p><p class="hint">발표용 데모 코드예요. 다른 기기에서는 들어올 수 없고 이 브라우저에서만 이 그룹을 다시 열 수 있어요.</p></div></section>';
}
function mountDemoWait(){
  const step=()=>{
    if(view!=='demoWait'||!demo)return;
    if(demo.joined<demo.others.length){demo.joined++;saveDemo()}
    const full=demo.joined>=demo.others.length;
    app.querySelector('[data-demo-count]').textContent=demoCount();
    app.querySelector('[data-demo-bar]').style.width=((1+demo.joined)/demo.capacity*100)+'%';
    const roster=app.querySelector('[data-demo-roster]');roster.innerHTML=demoPills();roster.scrollTop=roster.scrollHeight;
    if(full){clearInterval(demoTimer);demoTimer=0;app.querySelector('[data-action=fillNow]').hidden=true;app.querySelector('[data-action=demoReveal]').disabled=false}
  };
  if(demo.joined<demo.others.length)demoTimer=setInterval(step,Math.max(220,Math.round(9000/demo.others.length)));
}
function saveDemo(){save('demo',demo)}
function demoChampionPage(){
  const p=rounds.at(-1)[0].winner;
  return '<section class="demo-champion"><div class="champion"><article><div class="champion-stage"><canvas class="gold-dots" aria-hidden="true" width="200" height="160"></canvas>'+
    '<svg class="crown" viewBox="0 0 18 12" shape-rendering="crispEdges"><path fill="#a96809" d="M1 3h3v2h2V3h2V1h2v2h2v2h2V3h3v4h-1v4H2V7H1Z"/><path fill="#ffc642" d="M1 2h2v2h2v2h2V4h1V1h2v3h1v2h2V4h2V2h2v4h-2v2H3V6H1ZM3 9h12v1H3Z"/><path fill="#fff7ce" d="M8 5h2v2H8z"/></svg><h1>오늘의 우승자</h1>'+portrait(p)+'</div>'+
    '<h2>'+escape(bracketName(p,true))+'</h2><p class="role">'+escape(roleFor(p).name)+'</p>'+
    '<p class="type">'+escape(typeNames[p.taste.join(' · ')] || p.typeName)+'</p><p class="poles">'+escape(tasteTitle(p.taste))+'</p></article>'+
    '<div class="demo-champion-actions">'+b('토너먼트 다시 하기','demoRematch')+b('결과 홈','demoResults','secondary')+b('처음부터 다시','home','secondary')+'</div></div>'+
    '<div class="demo-champion-side">'+tasteCard(p,p.id===demo.reviewId?demo.review:null)+
    (p.id===player?.id?'':'<p class="hint">'+demoTag+' '+DEMO_NOTE+'</p>')+'</div></section>';
}
function createDemo(v){
  const capacity=Number(v.capacity);
  if(!demoSizes.includes(capacity))throw Error('인원을 골라 주세요.');
  groupMode=false;group=null;demoMode=true;nameDraft='';player=null;session=null;
  qs=makeSurvey();choices=[];
  demo={code:demoCode(),title:String(v.title||'').trim()||'GPT 페스티벌',capacity,qs,choices:[]};
  saveDemo();goto('survey');
}
function finishDemoCard(n){
  player=makePlayer(n,choices.map((v,i)=>qs[i].options[v]));
  Object.assign(demo,{player,reviewId:player.id,review:reviewAnswers(qs,choices),others:makeDemoRoster(demo.capacity-1,n),joined:0});
  delete demo.choices;delete demo.qs;delete demo.rounds;
  saveDemo();goto('demoWait');
}
function startDemoResults(){
  players=[player,...demo.others];
  rounds=demo.rounds;
  beginResults();
}
function resumeDemo(code){
  const d=saved('demo');
  if(!d?.code||(code&&d.code!==String(code).trim().toUpperCase()))throw Error('이 브라우저에서 만든 데모 그룹이 아니에요. 데모 참여코드는 그룹을 만든 브라우저에서만 열려요.');
  demo=d;demoMode=true;groupMode=false;group=null;session=null;nameDraft='';
  if(d.rounds){player=d.player;startDemoResults();return}
  if(d.player){player=d.player;goto('demoWait');return}
  qs=d.qs||makeSurvey();choices=(d.choices||[]).slice(0,qs.length);player=null;d.qs=qs;d.choices=choices;saveDemo();
  goto(choices.length===qs.length?'name':'survey');
}
function showPage(){return '<section class="show" id="show"></section>'}
function render(){
  stopDeck?.();stopDeck=null;stopViewer?.();stopViewer=null;stopShow?.();stopShow=null;clearInterval(demoTimer);demoTimer=0;
  const screens={home,host:hostForm,group:groupEntry,survey,name:naming,
    card:()=>stack(badge(player)+'<div class="panel">'+virtualControl('solo')+'</div>'),
    waiting,results,back,tournament:tournamentPage,watch:watchPage,champion:()=>demoMode?demoChampionPage():championPage(),demoWait,show:showPage,freeDuel:freeDuelPage,freeWatch:freeWatchPage,
    tasteMap:()=>'<section class="stack">'+returnHub()+tasteMap(players,!groupMode,player?.id)+'</section>',
    error:()=>stack(title('그룹을 열 수 없어요','초대 링크나 참여코드를 확인해 주세요.')+b('참여코드 입력','group','secondary'))};
  app.innerHTML=screens[view]();
  updateVirtualControls();
  if(view==='tasteMap')mountTasteMap(app.querySelector('.taste-map form'),players,!groupMode,player?.id);
  mountTasteCard(app.querySelector('.taste-sheet'));
  if(view==='home')stopDeck=mountDeck(app.querySelector('.scene-deck'));
  const idCard=app.querySelector('.badge');
  if(idCard)mountBadge(idCard,view==='back'?self():player);
  if(view==='tournament'){
    const host=app.querySelector('#bracket');
    if(!finalSeen)host.setAttribute('data-hidden-result','');
    mountBracket(host,rounds,!groupMode,watch,revealProgress);
    const input=host.shadowRoot.querySelector('input');
    input.value=query;input.oninput();
    input.addEventListener('input',()=>query=input.value);
  }
  if(view==='demoWait')mountDemoWait();
  if(view==='show')stopShow=mountShow(app.querySelector('#show'),{rounds,meId:player?.id,speed:showSpeed,auto:showAuto,onSpeed:v=>showSpeed=v,onAuto:v=>showAuto=v,onChampion:()=>{finalSeen=true;revealProgress={through:rounds.length-1,finalSeen:true};showResult('champion')}});
  if(view==='champion')stopViewer=playPortrait(app.querySelector('.portrait'),roleFor(rounds.at(-1)[0].winner),true);
  if(view==='watch')mountWatch();
  if(view==='freeDuel')mountFreeDuel();
  if(view==='freeWatch'&&finalSeen&&freeMatch)stopViewer=mountTournament(app.querySelector('#draw'),[[freeMatch]],!groupMode,0,0,()=>{},'free');
}
async function action(act,e){
if(act==='retryReplay'&&view==='watch'){render();return}
if(['home','host','group'].includes(act)){
  if(act==='home'){demoMode=false;session=null;history.replaceState(null,'',location.pathname);group=null;state=null}
  goto(act);return
}
if(act==='champion' && finalSeen){
  const fromWatch=view==='watch';
  showResult('champion');
  history.replaceState({...history.state,fromWatch},'');
  return;
}
if(act==='replayFinal' && view==='champion'){
  if(history.state.fromWatch){history.back();return}
  bracketY=0;
  history.replaceState({session,page:'tournament',match:null},'');
  match=[rounds.length-1,0];showResult('watch');return;
}
if(act==='freeDuel'&&finalSeen&&self()){
  if(view==='freeWatch'){history.back();return}
  freeQuery='';showResult('freeDuel');return;
}
if(act==='startFreeDuel'){startFreeDuel(e.dataset.opponent);return}
if(act==='results'){
  if(view==='champion'){history.go(history.state.fromWatch?-3:-1);return}
  if(view==='watch'||view==='freeWatch')history.go(-2);
  else history.back();
  return;
}
if(act==='tournament' && view==='watch'){history.back();return}
if(['back','tournament','tasteMap'].includes(act)){
  if(act==='tournament')bracketY=0;
  showResult(act);return;
}
if(act==='myGame'){
  for(const [r,games] of rounds.entries()){
    const i=games.findIndex(m=>m.b && [m.a.id,m.b.id].includes(self().id));
    if(i!==-1){watch(r,i);return}
  }
  return;
}
if(act==='last'){await openRoom(saved('last'));return}
if(act==='resumeDemo'){resumeDemo();return}
if(act==='autoPick'){const rest=autoChoices(qs.slice(choices.length));choices.push(...rest);demo.choices=choices;saveDemo();goto('name');return}
if(act==='fillNow'){demo.joined=demo.others.length;saveDemo();render();return}
if(act==='demoReveal'){if(demo.joined<demo.others.length)return;demo.rounds=tournament([player,...demo.others]);saveDemo();startDemoResults();return}
if(act==='show'){showResult('show');return}
if(act==='demoRematch'){demo.rounds=tournament(players);rounds=demo.rounds;saveDemo();finalSeen=false;revealProgress={through:Math.max(0,rounds.length-4)-1,finalSeen:false};showResult('show');return}
if(act==='demoResults'){showResult('results');return}
if(act==='resumeSolo'){demoMode=false;
  const previous=saved('solo');if(!previous?.player)throw Error('저장된 카드가 없어요.');
  groupMode=false;group=null;player=previous.player;soloVirtual=String(previous.virtualCount??14);
  rounds=normalizeVirtualRoundNames(previous.roundsPacked?await readRounds(previous.roundsPacked):previous.rounds||[]);
  // Keep the names of older solo matches readable, then reconstruct the exact saved roster.
  for(const round of rounds)for(const m of round)for(const side of [m.a,m.b,m.winner].filter(Boolean)){
    const alias=bracketName(side,true);if(alias!==side.name){const old=side.name;side.name=alias;m.log=m.log.map(line=>line.replaceAll(old,alias))}
  }
  players=rounds.length?firstRoundPlayers(rounds):[player];
  if(rounds.length)beginResults();else goto('card');return;
}
if(act==='solo'){demoMode=false;groupMode=false;group=null;soloVirtual='14';nameDraft='';qs=makeSurvey();choices=[];player=null;goto('survey');return}
if(act==='joinSurvey'){await startGroupSurvey();return}
if(act==='choose'){choices.push(Number(e.dataset.index));if(groupMode){group.choices=choices;keepGroup()}if(demoMode){demo.choices=choices;saveDemo()}goto(choices.length===qs.length?'name':'survey');return}
if(act==='prev'){choices.pop();if(groupMode){group.choices=choices;keepGroup()}if(demoMode){demo.choices=choices;saveDemo()}goto('survey');return}
if(act==='copyCode'||act==='copy'){
  const codeOnly=act==='copyCode';
  const value=codeOnly?group.code:shareUrl();
  const label=codeOnly?'참여코드':'초대 링크';
  try{await navigator.clipboard.writeText(value);flash(label+'를 복사했어요.')}
  catch{window.prompt(label+'를 복사하세요.',value)}
  return
}
if(act==='refresh'){await refresh();return}
if(act==='reveal'){
  const count=countInput(hostVirtual);
  if(state.count<1||!Number.isInteger(count)||count<0||count>511||state.count+count<2||state.count+count>512)return;
  const message='지금 결과를 공개할까요? 공개 시점까지 설문을 완료한 실제 참가자'+(count?'와 가상 참가자 '+count+'명으로':'만으로')+' 토너먼트를 진행하며, 이후 제출은 마감됩니다.';
  if((state.count<state.capacity||count>0)&&!window.confirm(message))return;
  const code=group.code;
  try{
    const data=await api('/'+code+'/reveal','POST',{hostToken:group.hostToken,virtualCount:count});
    if(group?.code===code&&view==='waiting'){loadState(data);beginResults()}
  }catch(err){if(err.status===409&&group?.code===code&&view==='waiting')await refresh();throw err}
  return;
}
if(act==='soloReveal'){
  const count=countInput(soloVirtual);
  if(!Number.isInteger(count)||count<1||count>511)return;
  players=[player,...makeVirtualPlayers(count)];
  rounds=tournament(players);
  const packed=await packRounds(rounds);
  // Compression keeps the largest solo result within browser storage budgets.
  const previous=saved('solo')||{},record={player,reviewId:previous.reviewId,review:previous.review,virtualCount:count};
  if(packed.startsWith('gz1:'))record.roundsPacked=packed;else record.rounds=rounds;
  save('solo',record);beginResults();return;
}
}
async function guarded(fn){if(busy)return;busy=true;try{await fn()}catch(err){flash(err.message||'잠시 뒤 다시 시도해 주세요.')}finally{busy=false}}
document.addEventListener('click',e=>{const target=e.target.closest('button[data-action]');if(target&&!target.disabled)guarded(()=>action(target.dataset.action,target))});
document.addEventListener('submit',e=>{e.preventDefault();const form=e.target;const v=Object.fromEntries(new FormData(form));guarded(async()=>{if(form.id==='hostForm'){createDemo(v);return}if(form.id==='joinForm'){resumeDemo(v.code);return}if(form.id==='nameForm'){let n=v.name.trim();if(!n)throw Error('이름이나 별명을 적어주세요.');if(groupMode){let r;try{r=await api('/'+group.code+'/submit','POST',{memberToken:group.memberToken,name:n,choices})}catch(err){
  if(err.status===409){const latest=await api('/'+group.code);loadState(latest);
    if(latest.revealed){beginResults();flash('설문이 마감되어 이번 토너먼트에는 포함되지 않았어요.');return}
    if(latest.count>=latest.capacity){goto('waiting');flash('최대 참가 인원에 도달했어요.');return}
  }throw err
}player=r.player;if(r.review){group.review=r.review;group.reviewId=player.id}delete group.choices;keepGroup();loadState(await api('/'+group.code));if(state.revealed)beginResults();else goto('waiting')}else if(demoMode){finishDemoCard(n)}else{player=makePlayer(n,choices.map((v,i)=>qs[i].options[v]));save('solo',{player,reviewId:player.id,review:reviewAnswers(qs,choices)});goto('card')}}})});
const invite=new URL(location.href).searchParams.get('room');if(invite){history.replaceState(null,'',location.pathname);try{resumeDemo(invite)}catch(err){goto('group');flash(err.message)}}else render();
