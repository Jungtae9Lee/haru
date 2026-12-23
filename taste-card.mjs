import {tastePoles,tasteTitle,tasteLabel,typeNames,typeIntros} from './data.mjs';

const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const captions=['무언가를 고를 때','마음에 남는 순간','시선이 머무는 곳'];
const valid=n=>[-3,-1,1,3].includes(n);

function answers(rows,i) {
  return rows.map((q,j)=>'<fieldset><legend>'+esc(q.question)+'</legend>'+
    q.options.map((o,k)=>'<label><input type="radio" name="axis-'+i+'-'+j+'" value="'+tastePoles[i].indexOf(o.pole)+'" '+(q.selected===k?'checked':'')+'><span>'+esc(o.text)+' <em>'+esc(tasteLabel(o.pole))+'</em></span></label>').join('')+
    '</fieldset>').join('');
}
function axis(p,i,review) {
  const score=p.axes[i], right=(score+3)/2;
  const [a,b]=tastePoles[i].map(tasteLabel);
  const rows=review?.filter(q=>q.axis===i)??[];
  const full=rows.length===3;
  return `<section class="axis">
    <div class="poles"><span class="${right<2?'bold':''}">${a} <small>${3-right}</small></span><span class="${right>1?'bold':''}"><small>${right}</small> ${b}</span></div>
    <div class="scale" aria-hidden="true" style="--x:${right/3*100}%"><i></i><i></i><i></i><i></i><b></b></div>
    <details><summary><span>${captions[i]}</span><span class="toggle">${full?'답변 3개':'대표 답변'}</span></summary>
    ${full?'<p class="trial-help">다른 답을 골라 결과를 미리 볼 수 있어요. 제출한 답은 그대로예요.</p>'+answers(rows,i):'<p class="example">'+esc(p.scenes[i])+'</p>'}
    </details></section>`;
}
export function tasteCard(p,review) {
  const hasScores=p.axes?.length===3 && p.axes.every(valid);
  const content=hasScores? tastePoles.map((_,i)=>axis(p,i,review)).join('')+
    '<p class="note">숫자는 각 성향을 고른 횟수예요. 같은 쪽을 세 번 고르면 점이 선 끝에, 두 번 고르면 가운데 쪽에 찍혀요.</p>':
    p.scenes.map(s=>'<p class="example">'+esc(s)+'</p>').join('');
  return `<article class="taste-sheet">
    <div class="intro" aria-live="polite"><p>${esc(p.name||p.alias)}의 하루</p><h1>${esc(typeNames[p.taste.join(' · ')] || p.typeName)}</h1><div class="combo">${esc(tasteTitle(p.taste))}</div><p class="type-intro">${esc(typeIntros[p.taste.join(' · ')])}</p></div>
    <div class="body"><div class="trial" hidden>미리보기 중 <button type="button">내 답변으로 복원</button></div>${content}</div></article>`;
}

export function mountTasteCard(card) {
  if(!card?.querySelector('input'))return;
  const trial=card.querySelector('.trial');
  function update(){
    const taste=Array.from(card.querySelectorAll('.axis'),(row,i)=>{
      const n=Array.from(row.querySelectorAll('input:checked')).reduce((s,e)=>s+Number(e.value),0);
      row.querySelectorAll('.poles span').forEach((el,j)=>{
        el.classList.toggle('bold',j===Number(n>=2));
        el.querySelector('small').textContent=j?n:3-n;
      });
      row.querySelector('.scale').style.setProperty('--x',100*n/3+'%');
      return tastePoles[i][Number(n>=2)];
    });
    trial.hidden=![...card.querySelectorAll('input')].some(e=>e.checked!==e.defaultChecked);
    card.querySelector('h1').textContent=typeNames[taste.join(' · ')];
    card.querySelector('.combo').textContent=tasteTitle(taste);
    card.querySelector('.type-intro').textContent=typeIntros[taste.join(' · ')];
  }
  card.onchange=update;
  trial.querySelector('button').onclick=()=>{
    for(const el of card.querySelectorAll('input'))el.checked=el.defaultChecked;
    update();
  };
}
