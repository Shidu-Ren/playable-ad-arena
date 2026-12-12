'use strict';
const $ = q => document.querySelector(q);
const $$ = q => Array.from(document.querySelectorAll(q));
const zh = document.documentElement.lang.startsWith('zh');
const t = (english, chinese) => zh ? chinese : english;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ver = i => 'v' + String(i).padStart(2, '0');
const toc = $$('.contents a');
let activeSection = -1;
function readPosition() {
  const range = document.documentElement.scrollHeight - innerHeight;
  $('#progress').style.transform = 'scaleX(' + Math.min(1, scrollY/Math.max(1,range)) + ')';
  let current = toc.findLastIndex(a => $(a.hash).getBoundingClientRect().top <= 133);
  if (scrollY >= range - 3) current = toc.length - 1;
  if (activeSection === current) return;
  activeSection = current;
  toc.forEach(a=>a.removeAttribute('aria-current'));
  if (current < 0) return;
  const selected = toc[current];
  selected.setAttribute('aria-current','location');
  if (innerWidth <= 965) {
    const rail = $('.contents');
    rail.scrollTo({left:selected.offsetLeft - (rail.offsetWidth - selected.offsetWidth)/2, behavior:reduced.matches?'instant':'smooth'});
  }
}
window.addEventListener('scroll',readPosition,{passive:true});
window.addEventListener('resize',readPosition);
window.addEventListener('load',readPosition);
$$('.language a').forEach(a=>a.addEventListener('click',()=>{
  a.hash = activeSection < 0 ? location.hash : toc[activeSection].hash;
}));
function shortLoop(video,button) {
  let requested = !reduced.matches, onScreen = false;
  const update = () => {
    button.classList.toggle('play',video.paused);
    button.setAttribute('aria-label',video.paused ? t('Play clips','播放片段') : t('Pause clips','暂停片段'));
  };
  const sync = () => {
    if (requested && onScreen && !document.hidden) video.play().catch(update);
    else video.pause();
  };
  video.muted = true;
  video.addEventListener('play',update);
  video.addEventListener('pause',update);
  button.onclick = () => {requested = video.paused; sync()};
  new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;sync()},{threshold:.18}).observe(video);
  document.addEventListener('visibilitychange',sync);
  update();
}
shortLoop($('#duel'),$('#pause'));
shortLoop($('#switch'),$('#pauseCase'));
const intro = $('#answer').textContent;
function pick(choice) {
  const answered = Boolean(choice);
  $('#match').classList.toggle('answered',answered);
  $('#reset').hidden = !answered;
  for (const btn of $$('.choices button')) {
    const a = btn.dataset.choice;
    btn.classList.toggle('selected',a===choice);
    btn.classList.toggle('winner',answered && a==='A');
    btn.setAttribute('aria-pressed',String(a===choice));
    btn.querySelector('i').textContent = !answered?'↗':(a==='A'?'✓':'');
  }
  $('#answer').textContent = !answered ? intro : (choice==='A'
    ? t('You picked the winner. A led by 23.9 pp.','你选中了。A 的互动率高出 23.9 个百分点。')
    : t('You picked B, as v07 did. A led by 23.9 pp.','你和 v07 都选了 B。A 的互动率高出 23.9 个百分点。'));
}
pick();
for (const b of $$('.choices button')) b.onclick = () => pick(b.dataset.choice);
$('#reset').onclick=()=>{pick(); $('#duel').currentTime=0; $('.choices button').focus({preventScroll:true})};

// Illustrative percentages only. The slider varies the delivery mix, never the rates.
function mix() {
  const x = Number($('#mixRange').value);
  const a = 20 + .4*x, b = 15 + .4*(100-x);
  for (const [label,weight,rate] of [['A',x,a],['B',100-x,b]]) {
    $('#weight'+label).textContent=weight+'%';
    $('#rate'+label).style.width=rate/65*100+'%';
    $('#out'+label).textContent=+rate.toFixed(1)+'%';
  }
  const diff = +Math.abs(a-b).toFixed(1);
  $('#whowins').textContent= (a>b?'A':'B') + t(' leads by '+diff+' pp',' 领先 '+diff+' 个百分点');
  $('#matchMix').textContent = x===50?t('Restore original mix','恢复原分布'):t('Match the audiences','统一受众比例');
}
$('#mixRange').oninput=mix;
$('#matchMix').onclick=()=>{$('#mixRange').value=$('#mixRange').value==='50'?20:50;mix()};
mix();
const replay = () => {
  const el=$('#cycle');
  el.classList.remove('running');
  void el.offsetWidth;
  el.classList.add('running');
};
$('#replay').onclick=replay;
new IntersectionObserver(([e])=>{if(e.isIntersecting)replay()},{threshold:.4}).observe($('#cycle'));
function buttons(selector,onSelect) {
  const controls=$$(selector+' button');
  controls.forEach((btn,i)=>btn.addEventListener('click',()=>{
    controls.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    onSelect(i);
  }));
}
buttons('#lab .tabs', n=>$$('.idea').forEach((d,i)=>d.hidden=i!==n));

// Historical scores, v00–v10. The cursor inspects an observation, never a running maximum.
const scores=JSON.parse($('#numbers').textContent);
const plot=$('#drawing');
const range=$('#revision');
let split=0;
function inspectPoint() {
  const i=+range.value;
  $('#which').textContent=ver(i);
  const labels = $$('.readout b').map((b,j)=>{
    b.textContent=scores[split][j][i].toFixed(split?1:0)+'%';
    return b.parentNode.querySelector('span').textContent+' '+b.textContent;
  });
  range.setAttribute('aria-valuetext',ver(i)+', '+labels.join(', '));
  const marker=$('#cursor');
  if (marker) {
    const x=+plot.dataset.start+i*+plot.dataset.delta;
    marker.innerHTML=`<path d="M${x} 8V${plot.dataset.bottom}" stroke="#837765" stroke-dasharray="3 3"/>`+
      scores[split].map((row,j)=>`<circle class="line${j}" cx="${x}" cy="${yCoord(row[i])}" r="5.2" fill="currentColor" stroke="#fdfbf6" stroke-width="1.7"/>`).join('');
  }
}
const yCoord = v => 14+(80-v)/40*(+plot.dataset.bottom-14);
function draw() {
  const width=plot.clientWidth;
  if(width<80)return;
  const h=Math.round(Math.min(308,Math.max(219,width*.45)));
  const left=39,dx=(width-left-15)/10,bottom=h-29;
  Object.assign(plot.dataset,{start:left,delta:dx,bottom});
  const x=i=>left+i*dx;
  const grid=[40,50,60,70,80].map(v=>`<text x="0" y="${yCoord(v)+4}">${v}%</text><path d="M${left} ${yCoord(v)}H${width-8}" stroke="#ded8cb"/>`).join('');
  const ticks=scores[0][0].map((_,i)=>i%2 && width<520 ? '' : `<text x="${x(i)}" y="${h-5}" text-anchor="middle">${ver(i)}</text>`).join('');
  const series=scores[split].map((row,j)=>`<g class="line${j}"><polyline class="dataLine" points="${row.map((v,i)=>x(i)+','+yCoord(v)).join(' ')}"/>${row.map((v,i)=>`<circle cx="${x(i)}" cy="${yCoord(v)}" r="3.7" stroke="var(--paper)" fill="currentColor"/>`).join('')}</g>`).join('');
  plot.innerHTML=`<svg aria-hidden="true" viewBox="0 0 ${width} ${h}">${grid}${ticks}${series}<g id="cursor"></g></svg>`;
  inspectPoint();
}
buttons('#scores .mini',i=>{split=i;draw()});
range.oninput=inspectPoint;
const scrub = e => {
  const offset=e.clientX-plot.getBoundingClientRect().left;
  range.value=Math.round((offset-plot.dataset.start)/plot.dataset.delta);
  inspectPoint();
};
plot.onpointermove=e=>{if(e.pointerType==='mouse')scrub(e)};
plot.onpointerdown=scrub;
new ResizeObserver(draw).observe(plot);
draw();

// Shares of hidden matchups, ordered by joint correctness: 11, 10, 01, 00.
const changes=[[0,10,37,8,40,15],[7,8,60,5,11,24],[9,10,69,8,8,15]];
function ribbons(i){
  const [before,after,stable,lost,gained,missed]=changes[i];
  const left=stable+lost,right=stable+gained;
  const labels=[t('Both correct','两次都对'),t('New misses','新增错误'),t('Recovered','纠正错误'),t('Both missed','两次都错')];
  const colors=['#80aca1','#d66733','#236a6d','#c9c1b1'];
  const fmt=(n,p)=>`<span>${ver(n)} <b>${p}%</b> ${t('correct','正确')}</span>`;
  $('#changes .endpoints').innerHTML=fmt(before,left)+fmt(after,right);
  const band=(a,b,size,k)=>{
    const from=a*2+(a>=left?12:0),to=b*2+(b>=right?12:0),h=size*2;
    return `<path d="M8 ${from} C245 ${from} 355 ${to} 592 ${to}v${h}C355 ${to+h} 245 ${from+h} 8 ${from+h}Z" fill="${colors[k]}" opacity="${k===0||k===3?.42:.92}"/><path stroke="${colors[k]}" stroke-width="8" d="M4 ${from}v${h} M596 ${to}v${h}"/>`;
  };
  const el=$('.rivers');
  el.innerHTML=`<svg viewBox="0 0 600 212" aria-hidden="true">${band(0,0,stable,0)}${band(left+gained,right+lost,missed,3)}${band(stable,right,lost,1)}${band(left,stable,gained,2)}</svg>`;
  $('.counts').innerHTML=[stable,lost,gained,missed].map((p,k)=>`<span style="--tone:${colors[k]}"><b>${p}%</b>${labels[k]}</span>`).join('');
  if(!reduced.matches) el.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:590,easing:'ease-out'});
}
buttons('.changes',ribbons);
ribbons(2);


// Source notes link directly to the experimental protocol.
function openProtocol() {
  if (location.hash === '#protocol') $('#protocol').open = true;
}
window.addEventListener('hashchange', openProtocol);
openProtocol();

