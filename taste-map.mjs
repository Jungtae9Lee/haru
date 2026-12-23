import {typeNames,tasteLabel,tastePoles} from './data.mjs';
import {bracketName} from './bracket.mjs';
import {roleFor} from './arena-motion.mjs';

const escapeName = value => String(value).replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const axes = [
  ['선택','어떤 길을 걷고 싶나요?','늘 걷던 길','처음 가 보는 골목'],
  ['기억','불꽃놀이를 보면 뭐가 더 기억에 남나요?','불꽃이 팡 터지는 순간','끝나고도 남는 여운'],
  ['시선','사진에서 뭐가 먼저 눈에 띄나요?','한 사람 한 사람의 표정','사진에 담긴 전체 풍경']
];
const code = taste => taste.map((v,i)=>tastePoles[i].indexOf(v)).join('');

export function tasteMap(players, solo, myId) {
  const me = myId == null ? null : players.find(p=>p.id===myId);
  const groups = new Map(Object.keys(typeNames).map(key => [key, []]));
  for (const p of players) groups.get(p.taste.join(' · ')).push(p);

  const controls = axes.map(([name,question,...examples],i)=>{
    const counts=tastePoles[i].map(v=>players.filter(p=>p.taste[i]===v).length);
    const pair=tastePoles[i].map((v,j)=>`<label class="pole"><input type="radio" name="axis${i}" value="${j}">
      <span><strong>${tasteLabel(v)}</strong>${me?.taste[i]===v?'<em>나</em>':''}<b>${counts[j]}명</b></span>
      <small>${examples[j]}</small></label>`).join('');
    return `<fieldset class="tone${i}"><legend>${name}</legend>
      <div class="axis-head"><h2><b>0${i+1}</b>${name}</h2><label class="any"><input type="radio" name="axis${i}" value="*" checked>전체</label></div>
      <p>${question}</p><div class="map-pair">${pair}</div>
      <div class="distribution" aria-hidden="true" style="grid-template-columns:${counts[0]}fr ${counts[1]}fr;gap:${counts.includes(0)?0:3}px"><i></i><i></i></div></fieldset>`;
  }).join('');

  function card([key,members]) {
    const taste=key.split(' · ');
    const {atlas,row}=roleFor({taste});
    const tags=taste.map((v,i)=>`<span class="tone${i}">${tasteLabel(v)}</span>`).join('');
    const ordered=members.includes(me)?[me,...members.filter(p=>p!==me)]:members;
    const names=ordered.map((p,i)=>{
      const name=escapeName(bracketName(p,solo));
      return `<li${i>1?' hidden':''}><button class="pair-link${p===me?' self':''}" type="button" data-peer="${players.indexOf(p)}" aria-label="${name} · ${p===me?'내 취향':'취향 궁합'}"><span>${name}</span></button></li>`;
    }).join('');
    const more=members.length>2?`<li><button type="button" class="more" aria-haspopup="dialog">외 ${members.length-2}명</button></li>`:'';
    return `<article class="${members.includes(me)?'my-type':''}" data-poles="${code(taste)}" data-count="${members.length}">
      <span class="count-tag">${members.length}명</span>
      <div class="map-art" aria-hidden="true"><i style="width:${atlas.width}px;height:${atlas.height}px;background-image:url('${atlas.src}');background-position:0 -${row*atlas.height}px"></i></div>
      <h3>${typeNames[key]}</h3><div class="map-tags">${tags}</div>
      <ul>${names+more||'<li class="vacant">해당자 없음</li>'}</ul></article>`;
  }
  const cards=[...groups].sort((a,b)=>Number(b[1].includes(me))-Number(a[1].includes(me))).map(card).join('');
  return `<div class="taste-map"><h1>참석자 취향 지도</h1><p class="hint">세 가지 기준으로 ${players.length}명의 취향을 나눴어요.<br>${players.length<2?'성향을 골라 유형을 찾아보세요.':me?'동료 이름을 눌러 나와의 취향 궁합을 확인해 보세요.':'이름을 누르고 함께 비교할 사람을 골라 보세요.'}</p>
    <form autocomplete="off"><details><summary>세 가지 성향으로 좁혀 보기</summary><div class="map-axes">${controls}</div></details>
    <label class="finder"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15L21 21"/></svg><input aria-label="이름으로 찾기" type="search" placeholder="이름으로 찾기"></label>
    <div class="map-summary"><h2>참석자 <output aria-live="polite">${players.length}명 · ${groups.size}개 유형</output></h2><button type="reset">↺ 전체 보기</button></div>
    <div class="map-cards">${cards}</div><p class="map-empty" hidden>조건에 맞는 사람이 없어요. 이름이나 성향을 바꿔 보세요.</p></form><dialog class="pair-sheet" aria-labelledby="pair-title"></dialog><dialog class="pair-sheet map-roster" aria-labelledby="roster-title"></dialog></div>`;
}

export function mountTasteMap(form,players,solo,myId) {
  const sheet=form.nextElementSibling;
  const me=players.findIndex(p=>p.id===myId);
  const roster=sheet.nextElementSibling;
  form.onsubmit=e=>e.preventDefault();
  function select(event){
    const button=event.target.closest('button');
    if(!button)return;
    if(button.matches('.more')){
      const card=button.closest('article');
      const names=[...card.querySelectorAll('[data-peer]')];
      roster.innerHTML=`<div class="pair-bar"><h2 id="roster-title">${card.querySelector('h3').textContent}</h2>${closeButton}</div>
        <p>참석자 ${names.length}명 · 이름을 눌러 ${me>=0?'궁합을 확인해 보세요.':'비교할 사람을 골라 보세요.'}</p><div class="roster-grid"></div>`;
      roster.querySelector('.roster-grid').append(...names.map(btn=>btn.cloneNode(true)));
      roster.showModal();
      roster.scrollTop=0;
      return;
    }
    if(!button.hasAttribute('data-peer'))return;
    const peer=Number(button.dataset.peer);
    if(peer===me){
      const p=players[me];
      const art=form.querySelector('.my-type .map-art').outerHTML;
      sheet.innerHTML=`<div class="pair-bar"><h2 id="pair-title">${escapeName(bracketName(p,solo))} · 내 취향</h2>${closeButton}</div>
        ${art}<div class="pair-story"><h3>${typeNames[p.taste.join(' · ')]}</h3><p>${p.taste.map(tasteLabel).join(' · ')}</p></div>
        <div class="pair-talk">동료 이름을 누르면 나와의 궁합을 볼 수 있어요.</div>`;
      sheet.showModal();
      return;
    }
    if(me>=0)showPair(me,peer);
    else {
      sheet.innerHTML=`<div class="pair-bar"><h2 id="pair-title">누구와 비교할까요?</h2>${closeButton}</div>
        <p class="pair-pick">${escapeName(bracketName(players[peer],solo))} 님과 취향 궁합을 볼 사람을 골라 주세요.</p>
        <div class="pair-list">${players.map((p,i)=>i===peer?'':`<button class="pair-link" data-second="${i}" type="button">${escapeName(bracketName(p,solo))}</button>`).join('')}</div>`;
      sheet.querySelectorAll('[data-second]').forEach(btn=>btn.onclick=()=>showPair(peer,Number(btn.dataset.second)));
      sheet.showModal();
    }
  }
  form.addEventListener('click',select);
  roster.addEventListener('click',select);
  function showPair(i,j){
    sheet.innerHTML=pairCard(players[i],players[j],solo);
    if(roster.open)sheet.querySelector('.pair-back').textContent='명단으로 돌아가기';
    if(!sheet.open)sheet.showModal();
    sheet.scrollTop=0;
    sheet.querySelector('[data-close]').focus({preventScroll:true});
  }
  for(const panel of [sheet,roster]){
    panel.onclick=e=>{
      if(e.target.closest('[data-close]'))panel.close();
      if(e.target===panel){
        const r=panel.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
      }
    };
  }
  const cards=[...form.querySelectorAll('article')];
  const normalize=s=>s.normalize('NFC').toLowerCase().replace(/\s+/g,'');
  const finder=form.querySelector('.finder input');
  function update(){
    const q=normalize(finder.value);
    const selected=axes.map((_,i)=>form.elements['axis'+i].value);
    let count=0,types=0;
    for(const card of cards){
      let hits=0;
      for(const btn of card.querySelectorAll('[data-peer]')){
        const found=normalize(btn.textContent).includes(q);
        btn.parentElement.hidden=!found||hits>=2;
        if(found)hits++;
      }
      const more=card.querySelector('.more');
      if(more){
        more.parentElement.hidden=hits<=2;
        more.textContent='외 '+Math.max(0,hits-2)+'명';
      }
      card.hidden=!!(q&&!hits)||!selected.every((v,i)=>v==='*'||v===card.dataset.poles[i]);
      card.classList.toggle('found',!!q&&hits>0);
      if(!card.hidden){count+=hits;types++}
    }
    form.querySelector('output').textContent=count+'명 · '+types+'개 유형';
    form.querySelector('.map-empty').hidden=types>0;
  }
  form.oninput=update;
  form.onreset=()=>requestAnimationFrame(update);
  update();
}

// Keys are the two sorted map codes (binary choice, memory and gaze).
const stories = {
  "00": ["같은 길에서 같은 꽃을 발견하는 사이", "늘 걷는 길에 꽃 한 송이가 피면 둘 다 그 앞에 멈춰 서요.", "오늘 출근길에 어제와 달라진 게 있었나요?"],
  "01": ["같은 거리를 다르게 보는 둘", "익숙한 거리에 들어서면 한 사람은 새로 단 간판을, 한 사람은 거리 전체의 분위기를 먼저 봐요.", "우리 단골집에 들어서면 뭐부터 눈에 들어와요?"],
  "02": ["한 줄에서 만난 두 사람", "좋아하는 책을 다시 펼쳐요. 한 사람은 딱 그 문장에서 웃고, 다른 사람은 집에 가서도 그 대목을 떠올려요.", "몇 번을 봐도 웃긴 대사가 있나요?"],
  "03": ["창가 자리의 두 가지 즐거움", "늘 가는 카페에서 한 사람은 잔에 비친 햇살을 반기고, 다른 사람은 창밖 노을을 오래 기억해요.", "자주 가는 카페에서 제일 좋아하는 자리를 소개해 볼까요?"],
  "04": ["코끝으로 찾는 점심 메뉴", "한 사람은 단골집에서, 다른 사람은 낯선 식당 앞에서 맛있는 냄새를 놓치지 않아요.", "냄새에 이끌려 들어간 식당이 있나요?"],
  "05": ["작은 발견과 큰 풍경", "한 사람은 매일 지나던 길의 작은 변화에, 다른 사람은 낯선 길 끝에서 탁 트이는 풍경에 설레요.", "점심에 늘 걷던 길에서 골목 하나만 더 들어가 볼까요?"],
  "06": ["한 송이와 한 소절", "익숙한 길에서 막 피어난 꽃을 알아보는 눈과 처음 들은 노래에서 한 소절을 건져 내는 귀가 만났어요.", "오늘 아침 풍경에 어울리는 노래를 한 곡씩 골라 볼까요?"],
  "07": ["순간을 줍고 풍경을 남기는 둘", "한 사람은 늘 보던 화단의 새싹을 바로 알아보고, 다른 사람은 처음 가 본 여행지의 봄을 통째로 기억해요.", "올봄에 본 것 중 사진으로 남기고 싶은 장면은 뭔가요?"],
  "11": ["문만 열어도 반가운 곳", "둘 다 자주 가는 곳에 들어서는 순간, 익숙한 분위기가 한눈에 들어오면 기분이 좋아져요.", "들어서자마자 마음이 편해지는 곳이 있나요?"],
  "12": ["다시 찾는 이유가 다른 둘", "한 사람은 단골 극장의 불이 꺼지는 순간을, 다른 사람은 여러 번 본 영화의 한마디를 좋아해요.", "다시 보고 싶은 영화와 그 이유를 들려줄래요?"],
  "13": ["노을을 함께 보는 단골손님", "같은 창가에 앉아 한 사람은 하늘이 붉어지는 순간에 감탄하고, 다른 사람은 그 풍경을 집까지 가져가요.", "퇴근길에 노을이 가장 잘 보이는 곳은 어디예요?"],
  "14": ["단골 골목과 새 가게", "늘 걷는 골목에 들어선 게 반가운 사람과 새로 문을 연 빵집 냄새에 신이 난 사람이에요.", "자주 가는 동네에서 요즘 눈여겨본 가게가 있나요?"],
  "15": ["어디든 첫눈에 반하는 둘", "한 사람은 눈에 익은 거리가, 다른 사람은 처음 본 바다가 눈앞에 펼쳐지는 순간을 좋아해요.", "다음 나들이는 익숙한 곳과 처음 가는 곳 중 어디가 좋을까요?"],
  "16": ["익숙한 카페에 흐르는 새 노래", "한 사람은 단골 카페에 들어설 때가 좋고, 다른 사람은 거기서 처음 들은 노래를 며칠씩 흥얼거려요.", "우리 단골집에 어울릴 새 노래를 골라 볼까요?"],
  "17": ["동네 한 바퀴와 먼 여행", "한 사람은 집 앞 거리를 마주할 때 반갑고, 다른 사람은 처음 가 본 도시의 전경을 오래 떠올려요.", "멀리 여행 온 것처럼 느껴지는 동네 명소가 있나요?"],
  "22": ["같은 책에 꽂힌 두 책갈피", "둘 다 몇 번이고 돌아보는 이야기가 있어요. 그중에서도 꼭 한 구절이 오래 마음에 남아요.", "오래 간직한 문장이나 대사가 있나요?"],
  "23": ["한마디와 한 장면", "좋아하는 영화를 몇 번씩 다시 봐도 한 사람에겐 대사가, 다른 사람에겐 화면 가득 펼쳐진 풍경이 오래 남아요.", "같은 영화를 보고 서로 무엇을 기억하는지 맞혀 볼까요?"],
  "24": ["익숙한 문장과 낯선 향기", "한 사람은 좋아하는 책의 한 문장을 오래 곱씹고, 다른 사람은 처음 들어선 서점의 종이 냄새를 금방 알아채요.", "책을 펼치기 전에 먼저 살펴보는 게 있나요?"],
  "25": ["책갈피를 꽂고 길을 나서는 둘", "한 사람은 자주 읽던 여행기의 한 구절을 간직하고, 다른 사람은 처음 보는 풍경 앞에서 감탄해요.", "책이나 영화에 나온 곳 중 직접 가 보고 싶은 곳이 있나요?"],
  "26": ["밑줄 친 문장과 흥얼대는 후렴", "한 사람은 좋아하는 책에서, 다른 사람은 처음 듣는 노래에서 마음에 오래 남는 한 줄을 찾아요.", "요즘 자꾸 생각나는 문장이나 가사가 있나요?"],
  "27": ["한 줄로 남은 여행과 한눈에 담은 여행", "한 사람은 익숙한 글의 한 구절을, 다른 사람은 처음 가 본 곳의 풍경을 두고두고 떠올려요.", "지난 여행의 풍경을 한 문장으로 소개해 볼까요?"],
  "33": ["늘 그 자리에서 오래 남는 풍경", "둘 다 익숙한 장소에서 본 풍경을 한참 뒤에도 생생하게 떠올려요.", "가끔 생각나는 우리 동네의 옛 모습이 있나요?"],
  "34": ["단골집의 노을과 새 가게의 향기", "한 사람은 늘 앉던 창가의 저녁 풍경을 그리워하고, 다른 사람은 처음 맡아 본 향에 이끌려 발길을 멈춰요.", "단골집에서 밥 먹고 처음 보는 디저트 가게에 가 볼까요?"],
  "35": ["다시 보는 풍경과 처음 보는 풍경", "한 사람은 자주 가는 곳의 풍경을 오래 간직하고, 다른 사람은 낯선 풍경을 처음 마주하는 순간에 설레요.", "한 사람의 단골 명소를 다른 사람에게 처음 소개해 볼까요?"],
  "36": ["창밖 풍경에 음악을 더하는 둘", "한 사람에겐 익숙한 창밖 풍경이, 다른 사람에겐 우연히 들은 새 노래 한 소절이 오래 남아요.", "퇴근길 창밖을 보며 듣기 좋은 노래가 있나요?"],
  "37": ["서로 다른 풍경을 담은 앨범", "한 사람은 늘 가던 곳을, 다른 사람은 처음 간 곳을 떠올려요. 둘 다 그날의 하늘과 거리까지 선명하게 기억해요.", "사진첩에서 오래 기억하고 싶은 풍경을 한 장씩 골라 볼까요?"],
  "44": ["새 골목의 작은 발견들", "둘 다 처음 걷는 골목에서 작은 간판이나 빵 굽는 냄새를 금방 알아채요.", "요즘 우연히 발견한 가게가 있나요?"],
  "45": ["처음 보는 거리에서 동시에 멈춘 둘", "한 사람은 창가의 작은 소품에, 다른 사람은 거리 전체의 분위기에 한눈에 반해요.", "낯선 도시에서 첫 사진은 뭘 찍고 싶어요?"],
  "46": ["첫 향기와 오래 남는 한 소절", "둘 다 낯선 곳에서 작은 매력을 잘 찾아요. 한 사람은 향기에 바로 끌리고, 다른 사람은 노래 한 소절을 오래 기억해요.", "처음 가 본 곳을 떠올리게 하는 향이나 노래가 있나요?"],
  "47": ["여행의 첫 냄새와 마지막 풍경", "한 사람은 기차에서 내리자마자 낯선 바다 냄새를 알아채고, 다른 사람은 돌아와서도 해변 풍경을 떠올려요.", "여행지에 도착했다는 실감은 언제 나요?"],
  "55": ["모퉁이 너머가 궁금한 두 사람", "둘 다 처음 걷는 길 끝에서 뜻밖의 풍경이 한눈에 펼쳐지는 순간을 좋아해요.", "다음에 함께 가 보고 싶은 전망 좋은 곳이 있나요?"],
  "56": ["새 풍경에 어울리는 한 소절", "한 사람은 처음 보는 풍경에 탄성을 지르고, 다른 사람은 그때 처음 들은 노래 한 소절을 오래 간직해요.", "바다가 보이는 순간 어떤 노래를 틀고 싶어요?"],
  "57": ["첫눈에 반하고 오래 기억하는 사이", "둘 다 낯선 풍경을 한눈에 담아요. 한 사람은 처음 마주한 순간이 좋고, 다른 사람은 돌아와서도 그 풍경을 즐겨요.", "처음 봤을 때 감탄했던 풍경을 서로 보여 줄까요?"],
  "66": ["둘만의 앙코르", "처음 듣는 노래도 마음에 드는 한 소절이 있으면 둘 다 며칠씩 그 부분을 흥얼거려요.", "요즘 반복해서 듣는 노래를 한 곡씩 추천해 볼까요?"],
  "67": ["한 소절에 떠오르는 여행지", "처음 떠난 여행에서 한 사람은 거리에서 들은 멜로디를, 다른 사람은 거리 전체의 풍경을 오래 기억해요.", "여행 사진 한 장에 어울리는 배경 음악을 같이 골라 볼까요?"],
  "77": ["여행이 끝나도 남는 풍경", "둘 다 처음 가 본 곳의 풍경을 마음에 담아 왔다가 한참 뒤에도 꺼내 봐요.", "지금 눈을 감으면 가장 먼저 떠오르는 여행지는 어디예요?"]
};
const closeButton='<button type="button" data-close aria-label="닫기">×</button>';
export function pairCard(a,b,solo){
  const people=[a,b];
  const key=people.map(p=>parseInt(code(p.taste),2)).sort().join('');
  const [title,story,prompt]=stories[key];
  const names=people.map(p=>escapeName(bracketName(p,solo)));
  const full=people.every(p=>p.axes?.length===3 && p.axes.every(n=>[-3,-1,1,3].includes(n)));
  const portraits=people.map((p,i)=>{
    const {atlas,row,name}=roleFor(p);
    return `<div class="pair-person"><div class="map-art" aria-hidden="true"><i style="width:${atlas.width}px;height:${atlas.height}px;background-image:url('${atlas.src}');background-position:0 -${row*atlas.height}px"></i></div>
      <strong><i class="pin p${i}"></i>${names[i]}</strong><small>${name}</small></div>`;
  }).join('<span aria-hidden="true" class="pair-cross">×</span>');
  const lines=tastePoles.map((poles,i)=>{
    const [left,right]=poles.map(tasteLabel);
    const pos=people.map(p=>full?(p.axes[i]+3)/6:poles.indexOf(p.taste[i]));
    const label=people.map((p,j)=>names[j]+' '+tasteLabel(p.taste[i])+(full?' '+((3+Math.abs(p.axes[i]))/2)+'회':'')).join(', ');
    return `<div class="pair-axis" role="img" aria-label="${axes[i][0]} · ${label}">
      <span>${left}</span><div class="pair-track ${pos[0]===pos[1]?'together':''}">
        ${full?'<b></b><b></b>':''}
        ${pos.map((v,j)=>`<i class="pin p${j}" style="left:${100*v}%"></i>`).join('')}
      </div><span>${right}</span></div>`;
  }).join('');
  return `<div class="pair-bar"><h2 id="pair-title">취향 궁합</h2>${closeButton}</div>
    <div class="pair-people">${portraits}</div>
    <div class="pair-story"><h3>${title}</h3><p>${story}</p></div>
    <div class="pair-chart">${lines}<p>${full?'선 끝에 가까울수록 그쪽을 더 많이 골랐어요.':'선택 횟수 정보가 없어 두 사람이 선호하는 쪽만 표시했어요.'}</p></div>
    <div class="pair-talk"><strong>둘이 나눠 볼 이야기</strong><p>${prompt}</p></div>
    <button type="button" class="btn secondary pair-back" data-close>취향 지도로 돌아가기</button>`;
}
