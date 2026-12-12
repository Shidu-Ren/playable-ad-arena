'use strict';
const $ = q => document.querySelector(q);
const $$ = q => Array.from(document.querySelectorAll(q));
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
function shortLoop(video,button) {
  let requested = !reduced.matches, onScreen = false;
  const update = () => {
    button.classList.toggle('play',video.paused);
    button.setAttribute('aria-label',video.paused ? 'Play clips' : 'Pause clips');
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
    ? 'You picked the winner. A led by 23.9 pp.'
    : 'You picked B, as v07 did. A led by 23.9 pp.');
}
pick();
for (const b of $$('.choices button')) b.onclick = () => pick(b.dataset.choice);
$('#reset').onclick=()=>{pick(); $('#duel').currentTime=0; $('.choices button').focus({preventScroll:true})};

const replay = () => {
  const el=$('#cycle');
  el.classList.remove('running');
  void el.offsetWidth;
  el.classList.add('running');
};
$('#replay').onclick=replay;
new IntersectionObserver(([e])=>{if(e.isIntersecting)replay()},{threshold:.4}).observe($('#cycle'));
// Show measured scores with a shared cursor. The peak labels stay fixed.
for (const figure of $$('.curves')) {
  const grid = figure.querySelector('.viz-grid');
  const output = figure.querySelector('output');
  const compare = figure.dataset.panel === 'compare';
  const panels = Array.from(grid.querySelectorAll('.panel'), cell => {
    const svg = cell.querySelector('svg');
    const label = [cell.querySelector('strong'),cell.querySelector('.subhead span')].filter(Boolean).map(e=>e.textContent).join(', ');
    const info = document.createElement('div');
    info.className = 'revision-value';
    cell.insertBefore(info,svg);
    const traces = Array.from(svg.querySelectorAll('.series'), g => ({
      points:g.querySelectorAll('.observation'),
      dot:g.querySelector('.probe'),
      data:g.dataset.values.split(',').map(Number)
    }));
    return {svg,info,traces,label,precision:Number(cell.dataset.precision)};
  });
  let locked = false, current = -1;
  grid.tabIndex = 0;
  grid.setAttribute('role','slider');
  grid.setAttribute('aria-label',compare?'Compare models by revision':'Compare development sets by revision');
  grid.setAttribute('aria-valuemin','0');
  grid.setAttribute('aria-valuemax','10');
  function inspect(i) {
    current = i;
    grid.classList.toggle('inspecting',i>=0);
    const values = [];
    for (const p of panels) {
      p.info.textContent = '';
      if(i<0)continue;
      const label = document.createElement('span');
      label.textContent=ver(i);
      p.info.append(label);
      const scores=[];
      p.svg.querySelector('.hairline').setAttribute('transform','translate('+(36+i*32.2)+',0)');
      for(const [j,trace] of p.traces.entries()){
        const dot = trace.points[i];
        for(const attr of ['cx','cy'])trace.dot.setAttribute(attr,dot.getAttribute(attr));
        const value = document.createElement('b');
        value.className = trace.dot.parentElement.classList.contains('amber')?'amber':'blue';
        value.textContent = (compare?(j?'Sol ':'Opus '):'')+trace.data[i].toFixed(p.precision)+'%';
        p.info.append(value);
        scores.push(value.textContent);
      }
      values.push(p.label+' '+scores.join(', '));
    }
    grid.setAttribute('aria-valuenow',String(Math.max(0,i)));
    grid.setAttribute('aria-valuetext',i<0?'Use the arrow keys to inspect a revision':ver(i)+', '+values.join(', '));
    output.textContent = locked ? ver(i)+' locked. Tap the same point to release.' : i>=0 ? ver(i)+' · Click to lock this revision' : '';
  }
  function reset(){locked=false;inspect(-1)}
  function play(){
    reset();
    if(reduced.matches)return;
    for (const line of grid.querySelectorAll('.measured')) {
      line.getAnimations().forEach(a=>a.cancel());
      line.animate([{strokeDasharray:'1 1',strokeDashoffset:1},{strokeDasharray:'1 1',strokeDashoffset:0}],{duration:1000,easing:'ease-out'});
    }
  }
  for(const {svg} of panels){
    const index = e => {
      const x = new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x;
      return Math.min(10,Math.max(0,Math.round((x-36)/32.2)));
    };
    svg.addEventListener('pointermove', e=>{
      if(!locked && e.pointerType!=='touch' && index(e)!==current) inspect(index(e));
    });
    svg.addEventListener('click', e=>{
      const n=index(e);
      if(locked && n===current)reset();
      else {locked=true;inspect(n)}
    });
  }
  grid.addEventListener('pointerenter',e=>{if(!locked && e.pointerType==='mouse')play()});
  grid.addEventListener('pointerleave',()=>{if(!locked)reset()});
  grid.addEventListener('keydown',e=>{
    if (e.key==='Escape')return reset();
    const choices={Home:0,End:10,ArrowLeft:current-1,ArrowRight:current+1,ArrowDown:current-1,ArrowUp:current+1};
    if(!Object.hasOwn(choices,e.key))return;
    e.preventDefault();locked=true;
    inspect(Math.max(0,Math.min(10,choices[e.key])));
  });
  document.addEventListener('pointerdown',e=>{if(locked && !figure.contains(e.target))reset()});
  figure.querySelector('.retrace').onclick=play;
  new IntersectionObserver(([e])=>{if(e.isIntersecting && !locked && current<0)play()},{threshold:.14}).observe(grid);
  reset();
}

// The measured winner stays fixed across revisions of this Dev pair.
const votes = $$('.ballots button');
function showVote(button) {
  votes.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  const choice = button.dataset.pick;
  $('#predicted').textContent = button.textContent.trim() + ' picked ' + choice;
  $('#award').textContent = choice === 'A' ? '1 / 1' : '0 / 1';
}
votes.forEach((button, i) => {
  button.onclick = () => showVote(button);
  button.onkeydown = event => {
    const index = {ArrowLeft:i-1, ArrowRight:i+1, Home:0, End:votes.length-1}[event.key];
    if (index === undefined) return;
    event.preventDefault();
    const target = votes[Math.max(0, Math.min(index, votes.length-1))];
    target.focus({preventScroll:true});
    showVote(target);
  };
});
const pauseArt = $('#pauseArt');
pauseArt.hidden = false;
pauseArt.onclick = () => {
  const paused = $('#lab').classList.toggle('paused');
  pauseArt.textContent = paused ? 'Resume motion' : 'Pause motion';
};
