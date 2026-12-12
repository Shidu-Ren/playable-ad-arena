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

// Figure 3. Only play the visible pair and keep its two clips in sync.
{
  const tabs=[...document.querySelectorAll('.case-tabs button')];
  function openExample(next,focus) {
   if(tabs[next].ariaSelected==='true')return;
   tabs.forEach((button,i)=>{
     const active=i===next;
     const panel=document.getElementById(button.getAttribute('aria-controls'));
     button.setAttribute('aria-selected',String(active));
     button.tabIndex=active?0:-1;
     if(!panel.hidden && !active)panel.dispatchEvent(new Event('switchCase'));
     panel.hidden=!active;
   });
   if(focus)tabs[next].focus({preventScroll:true});
  }
  tabs.forEach((tab,i)=>{
   tab.onclick=()=>openExample(i,false);
   tab.addEventListener('keydown',e=>{
    const index={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
    if(index===undefined)return;
    e.preventDefault();openExample(index,true);
   });
  });

  for(const el of document.querySelectorAll('.case')){
   const [a,b]=el.querySelectorAll('video'), clips=[a,b], btn=el.querySelector('.playpair'), range=el.querySelector('input');
   let visible=false,enabled=!reduced.matches,loop=0,drag=false,run=0;
   const length=()=>Math.max(...clips.map(v=>v.duration||0))||5;
   function seek(time){for(const v of clips) if(v.readyState)v.currentTime = Math.min(time,v.duration-.01);update(time)}
   function update(t){range.value=Math.round(t/length()*1000);range.style.setProperty('--t',range.value/10+'%');range.setAttribute('aria-valuetext',t.toFixed(1)+' seconds')}
   function display(on){btn.classList.toggle('playing',on);btn.setAttribute('aria-label',(on?'Pause':'Play')+' both clips')}
   function stop(){run++;cancelAnimationFrame(loop);clips.forEach(v=>v.pause());display(false)}
   function tick(){
     const t=Math.max(a.currentTime,b.currentTime);
     if(clips.every(v=>v.ended)){seek(0);sync();return}
     if(!a.ended&&!b.ended&&Math.abs(a.currentTime-b.currentTime)>.13&&a.readyState>=3&&b.readyState>=3) b.currentTime=Math.min(a.currentTime,b.duration);
     update(t);loop=requestAnimationFrame(tick);
   }
   function sync(){
     stop();
     if(el.hidden||!enabled||!visible||document.hidden||drag)return;
     const key=run;
     Promise.all(clips.filter(v=>!v.ended).map(v=>v.play())).then(()=>{if(key===run){display(true);tick()}}).catch(()=>{if(key===run)stop()})
   }
   btn.onclick=()=>{enabled=!btn.classList.contains('playing');sync()};
   el.querySelector('.restart').onclick=()=>{seek(0);enabled=true;sync()};
   range.oninput=()=>{drag=true;stop();seek(length()*range.value/1000)};
   range.onchange=()=>{drag=false;sync()};
   new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()},{threshold:.22}).observe(el.querySelector('.duo'));
   el.addEventListener('switchCase',()=>{visible=false;stop();drag=false;seek(0)});
   document.addEventListener('visibilitychange',sync);
   reduced.addEventListener('change',()=>{enabled=!reduced.matches;sync()});
  }
}

// Figure 2. Trace the arrows in the active diagram without importing its styles.
{
  const surface = $('#research-round a');
  const image = surface.querySelector('img');
  const label = surface.getAttribute('aria-label');
  const stages = [[0,470],[0,470],[790,530],[480,840],[1600,450],[1600,620],[2410,850],[3750,510]];
  const svg = tag => document.createElementNS('http://www.w3.org/2000/svg', tag);
  let tracks = [], frame, last = -Infinity, generation = 0;

  async function prepare() {
    const request = ++generation;
    cancelAnimationFrame(frame);
    tracks = [];
    surface.querySelector('.motion-layer')?.remove();
    surface.removeAttribute('role');
    surface.setAttribute('aria-label', label);
    surface.href = image.currentSrc;
    if (reduced.matches || !image.currentSrc) return;
    const response = await fetch(image.currentSrc, {cache:'force-cache'});
    if (!response.ok) return;
    const diagram = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
    const paths = Array.from(diagram.querySelectorAll('path.line'));
    if (request !== generation || paths.length !== stages.length) return;

    const layer = svg('svg');
    layer.classList.add('motion-layer');
    layer.setAttribute('aria-hidden', 'true');
    layer.setAttribute('viewBox', diagram.documentElement.getAttribute('viewBox'));
    tracks = paths.map((source, i) => {
      const path = svg('path'), dot = svg('circle');
      path.setAttribute('d', source.getAttribute('d'));
      if (source.classList.contains('update')) dot.classList.add('revision');
      const offset = source.parentElement.getAttribute('transform');
      if (offset) dot.setAttribute('transform', offset);
      dot.setAttribute('r', '4.4');
      dot.setAttribute('opacity', '0');
      layer.append(dot);
      const [start, duration] = stages[i];
      return {path, dot, start, duration, length:path.getTotalLength()};
    });
    surface.append(layer);
    surface.setAttribute('role', 'button');
    surface.setAttribute('aria-label', 'Replay the Playbook feedback loop');
  }

  function play() {
    if (!tracks.length || reduced.matches || performance.now() - last < 500) return;
    last = performance.now();
    cancelAnimationFrame(frame);
    function trace(now) {
      let pending = false;
      for (const {path, dot, start, duration, length} of tracks) {
        const t = (now - last - start) / duration;
        if (t < 1) pending = true;
        if (t >= 0 && t <= 1) {
          const point = path.getPointAtLength(length * t);
          dot.setAttribute('cx', point.x);
          dot.setAttribute('cy', point.y);
        }
        dot.setAttribute('opacity', Math.max(0, Math.min(1, 8*t, 8*(1-t))));
      }
      if (pending) frame = requestAnimationFrame(trace);
    }
    frame = requestAnimationFrame(trace);
  }

  // The linked static figure stays available without motion or on a network error.
  const refresh = () => prepare().catch(() => {});
  image.addEventListener('load', refresh);
  if (image.complete) refresh();
  reduced.addEventListener('change', refresh);
  surface.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') play(); });
  surface.addEventListener('click', e => {
    if (!tracks.length || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    play();
  });
  surface.addEventListener('keydown', e => {
    if (e.key !== ' ' || !tracks.length) return;
    e.preventDefault();
    play();
  });
}
