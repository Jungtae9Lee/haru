const names = ['김서준','이하린','박도윤','최유진','정시우','강나연','윤태현','장수빈','임지호','한예원','오민재','서지안','신다은','권우찬'];
export function bracketName(p, solo) {
  const index = solo && /^npc-\d+$/.test(p?.id) ? Number(p.id.slice(4))-1 : -1;
  return names[index] || p?.name || p?.alias || '참가자';
}
export function stage(rounds, index) {
  const size = 2 ** (rounds.length-index);
  return size===2?'결승':size===4?'준결승':size+'강';
}
const style = `
:host{display:block;color:#191919;--gap:clamp(5px,2vw,26px);padding-bottom:18px}
*{box-sizing:border-box}input,button{font:inherit;color:inherit}button{cursor:pointer}button:focus-visible,input:focus-visible{outline:2px solid #515151;outline-offset:1px}
input{width:min(100%,360px);padding:8px 12px;background:#ffffff;border:1px solid #aeaeae;border-radius:9px;font-size:16px;margin-bottom:12px}
.tree{display:grid;grid-auto-columns:minmax(0,1fr);grid-auto-flow:column;gap:var(--gap)}
h3{font-size:clamp(13px,2.6vw,16px);margin:2px 0 7px}
.round{display:grid;grid-template-rows:auto 1fr;min-width:0}
.slots{display:grid;grid-auto-rows:1fr}
.slot{position:relative;display:grid;align-items:center;padding-block:clamp(6px,1vw,9px)}.card{display:block;position:relative;width:100%;padding:2px clamp(2px,.8vw,9px);background:#ffffff;border:1px solid #dcdcdc;border-radius:6px;text-align:left}
span{display:block}.line{font-size:clamp(12px,2.8vw,15px);line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.first{padding-right:1.25em;font-weight:700}.second{color:#616161;border-top:1px solid #e6e6e6}
.mark{position:absolute;top:2px;right:2px;font-size:11px;background:#e6e6e6;color:#191919;padding:0 2px;border-radius:3px}
.round:last-child .card{background:#f1f1f1;border-color:#777777}
.slot:before,.slot:after{position:absolute;pointer-events:none;border:0 solid #aeaeae}
.round:not(:first-child) .slot:before{content:'';right:100%;width:calc(var(--gap)/2);top:50%;border-top-width:1px}
.round:not(:last-child) .slot:after{content:'';left:100%;width:calc(var(--gap)/2);height:50%;border-right-width:1px}
.slot:nth-child(odd):after{top:50%;border-top-width:1px}.slot:nth-child(even):after{bottom:50%;border-bottom-width:1px}
.seed-row{display:flex;align-items:center;justify-content:space-between;gap:2px;color:#616161}
.seed-row + .seed-row{border-top:1px solid #e6e6e6}
.seed-row strong{font-weight:inherit;overflow:hidden;text-overflow:ellipsis}
.seed-row.won{font-weight:750;color:#191919}
.seed-row .mark{position:static;flex:none}
:host([data-hidden-result]) .round:last-child .won{font-weight:400;color:#616161}
:host([data-hidden-result]) .round:last-child .mark{display:none}
.round-controls{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:3px 0 12px}
.round-controls button{background:#fff;border:1px solid #dcdcdc;border-radius:9px;min-height:46px;padding:7px 2px;font-size:clamp(12px,2.6vw,15px);font-weight:700;line-height:1.3}
.round-controls button.next{background:#191919;border-color:#191919;color:white}
.round-controls button.done{background:#f1f1f1;color:#515151}
.round-controls button:disabled{cursor:default;color:#aaa;background:#f6f6f6;border-color:#e6e6e6}
.round-controls small{display:block;font-size:10px;font-weight:500;margin-top:3px}
.round-guide{font-size:14px;color:#616161;line-height:1.5;margin:0 0 14px}
.round .card.covered{background:#f1f1f1;border:1px dashed #dcdcdc;color:#9a9a9a;min-height:44px;display:grid;place-items:center;font-size:clamp(11px,2.2vw,13px);text-align:center;font-weight:500}
.round .card.pending .line{color:#616161;font-weight:400}
@media(max-width:480px){.round-controls{gap:4px}.round-controls button{font-size:12px}.round-controls small{font-size:10px}.round .card.covered{min-height:36px}}
.history{margin:8px 0 14px}.history:empty{display:none}.history p{margin:6px 0}.record{display:block;margin:4px 0;background:#ffffff;border:1px solid #dcdcdc;border-radius:6px;padding:6px 9px;text-align:left}.record:disabled{color:inherit}
`;
function element(tag, cls, value) {
  const node=document.createElement(tag);
  node.className=cls;
  if(value!==undefined) node.textContent=value;
  return node;
}
export function mountBracket(host, rounds, solo, replay, progress={through:rounds.length-1,finalSeen:!host.hasAttribute('data-hidden-result')}) {
  const root=host.attachShadow({mode:'open'});
  const input=element('input','');
  input.type='search';input.placeholder='참가자 이름 검색';input.setAttribute('aria-label',input.placeholder);
  const controls=element('div','round-controls'),guide=element('p','round-guide'),history=element('div','history'),tree=element('div','tree');
  history.setAttribute('aria-live','polite');guide.setAttribute('role','status');
  root.append(element('style','',style),controls,guide,input,history,tree);
  const entries=new Map(), start=Math.max(0,rounds.length-4), last=rounds.length-1;
  const name=p=>bracketName(p,solo), labelFor=r=>stage(rounds,r)==='준결승'?'4강':stage(rounds,r);
  if(progress.through<start-1)progress.through=start-1;
  function draw(){
    entries.clear();controls.replaceChildren();tree.replaceChildren();
    for(let r=start;r<=last;r++){
      const done=r<=progress.through, next=r===progress.through+1;
      const label=labelFor(r);
      const btn=element('button',done?'done':next?'next':'');btn.type='button';
      btn.append(document.createTextNode(label),element('small','',done?'공개 완료':next?'공개하기':'공개 대기'));
      btn.disabled=!done&&!next;btn.setAttribute('aria-label',label+' '+(done?'공개 완료':next?'공개하기':'공개 대기'));
      if(next)btn.onclick=()=>{progress.through=r;draw();controls.children[r-start+1]?.focus();};
      if(done)btn.onclick=()=>tree.children[r-start]?.scrollIntoView({block:'nearest',inline:'nearest'});
      controls.append(btn);
    }
    guide.textContent=progress.through<start?'첫 대진이 준비됐어요. '+labelFor(start)+' 버튼으로 결과를 열어 보세요.':progress.through<last?'다음 라운드를 열어 보세요. 공개된 경기의 이름을 누르면 관전할 수 있어요.':progress.finalSeen?'모든 결과가 공개되었어요. 경기를 다시 관전해 보세요.':'결승 대진 공개! 두 선수의 경기를 관전하고 오늘의 우승자를 만나 보세요.';
    rounds.forEach((matches,r)=>{
      if(r<start){
        // Preserve search and replays for earlier rounds in larger groups, without spoiling the staged reveal.
        if(progress.through>=start)matches.forEach((m,i)=>{
          for(const p of [m.a,m.b]){
            if(!p)continue;
            if(!entries.has(p.id))entries.set(p.id,{p,games:[]});
            const other=p.id===m.a.id?m.b:m.a;
            entries.get(p.id).games.push({r,i,label:labelFor(r),other,playable:!!m.b,result:!other?'부전승':m.winner.id===p.id?'승':'패'});
          }
        });
        return;
      }
      const slots=element('div','slots'),section=element('section','round');
      section.append(element('h3','',labelFor(r)),slots);tree.append(section);
      const visible=r===start||r<=progress.through, revealed=r<=progress.through&&(r!==last||progress.finalSeen);
      matches.forEach((m,i)=>{
        const slot=element('div','slot');
        if(!visible){const cover=element('div','card covered','미공개');cover.setAttribute('aria-label',labelFor(r)+' 미공개 경기');slot.append(cover);slots.append(slot);return;}
        const playable=!!m.b&&r<=progress.through;
        const card=element(playable?'button':'div','card'+(revealed?'':' pending'));
        for(const p of [m.a,m.b]){
          const row=element('span','line seed-row');row.append(element('strong','',p?name(p):'부전승'));
          if(revealed&&p?.id===m.winner.id){row.classList.add('won');if(m.b)row.append(element('span','mark','승'));}
          card.append(row);
          if(!p)continue;
          if(!entries.has(p.id))entries.set(p.id,{p,games:[]});
          const other=p.id===m.a.id?m.b:m.a;
          entries.get(p.id).games.push({r,i,label:labelFor(r),other,playable,result:!revealed?'결과 미공개':!other?'부전승':m.winner.id===p.id?'승':'패'});
        }
        if(playable){card.type='button';card.onclick=()=>replay(r,i);}
        slot.append(card);slots.append(slot);
      });
    });
    input.oninput();
  }
  input.oninput=()=>{
    history.replaceChildren();const query=input.value.trim();if(!query)return;
    for(const {p,games} of entries.values()){
      if(!name(p).includes(query))continue;
      history.append(element('h3','',name(p)));
      for(const game of games){
        const record=element(game.playable?'button':'p','record',game.label+' · '+(game.other?name(game.other)+'전 · ':'')+game.result);
        if(game.playable)record.onclick=()=>replay(game.r,game.i);
        history.append(record);
      }
    }
    if(!history.childElementCount)history.append(element('p','','일치하는 공개 참가자가 없어요.'));
  };
  draw();
}
