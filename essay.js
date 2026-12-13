'use strict';
const $ = q => document.querySelector(q);
const $$ = q => Array.from(document.querySelectorAll(q));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ver = i => i === 0 ? 'Baseline' : 'Rev ' + i;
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
// Three rounds share their clips, labels and outcomes with Figure 4.
{
  const examples = $$('#lab .case').map(panel => ({
    gap: panel.querySelector('.outcome span:last-child').textContent.slice(1),
    clips: Array.from(panel.querySelectorAll('.cut'), cut => ({
      label: cut.querySelector('span').textContent,
      source: cut.querySelector('video').getAttribute('src'),
      won: cut.classList.contains('won')
    }))
  }));
  const assetDir = examples[0].clips[0].source.replace(/case-1-2\.mp4.*$/, '');
  // The titles and examples paraphrase the rules.
  // Picks are the recorded Clean Dev run choices, mapped to the displayed A/B order.
  const firstMove = {
    version:'Revision 8',
    title:'Let the player start the action.'
  };
  const pairs = [
    {
      ...examples[0], rule:firstMove, pick:'A',
      example:'A leaves the switch for the player to tap. In B, the roller is already turning—a trap our agent also fell for until Revision 8.'
    },
    {
      gap:'12.2 pp', pick:'B',
      clips:[
        {label:'The arrow', source:assetDir + 'reef-a.mp4#t=0.01'},
        {label:'The school of fish', source:assetDir + 'reef-b.mp4#t=0.01', won:true}
      ],
      rule:{
        version:'Revision 2',
        title:'Use motion to show the goal.'
      },
      example:'A points to a spot on the ground. B opens on a school of fish swimming past, showing players what they could catch.'
    },
    {
      ...examples[1], pick:'B',
      rule:{
        version:'Revision 8',
        title:'Put resources where players can use them.'
      },
      example:'Both ads lead to the dock. In B, the character already has cash and a place to spend it.'
    },
    {
      ...examples[2], pick:'A',
      rule:{
        version:'Revision 9',
        title:'Make the first sale possible right away.'
      },
      example:'Both ads show a line of customers. Only in A does the player have goods ready for the first customer.'
    },
    {
      gap:'14.6 pp', rule:firstMove, pick:'A',
      clips:[
        {label:'The switch', source:assetDir + 'mill-b.mp4#t=0.01'},
        {label:'The grinder', source:assetDir + 'mill-a.mp4#t=0.01', won:true}
      ],
      example:'The rule failed here. Opus chose A’s switch again, just as in round one. B’s running grinder drew a higher interaction rate.'
    }
  ];
  const match = $('#match'), choices = $$('#duel button'), clips = $$('#duel video');
  const pause = $('#pause'), next = $('#next-pair');
  const note = $('#round-rule');
  const trail = pairs.map(() => $('.match .trail').appendChild(document.createElement('i')));
  const counter = n => String(n).padStart(2,'0');
  let round = 0, score = 0, answered = false, ready = false;
  let playing = !reduced.matches, visible = false, generation = 0;

  function playback() {
    const id = ++generation;
    pause.classList.toggle('play', !playing);
    pause.setAttribute('aria-label', playing ? 'Pause clips' : 'Play clips');
    if (!ready || !playing || !visible || document.hidden) {
      clips.forEach(v => v.pause());
      return;
    }
    Promise.all(clips.filter(v => !v.ended).map(v => v.play())).catch(() => {
      if (id !== generation) return;
      playing = false;
      playback();
    });
  }

  function retryPrompt() {
    $('#answer').textContent = 'Couldn’t load both ads.';
    next.textContent = 'Retry ↻';
    next.hidden = false;
  }
  function reveal() {
    if (ready || !visible || !clips.every(v => v.readyState >= 2)) return;
    ready = true;
    next.hidden = true;
    match.classList.add('ready');
    choices.forEach(button => button.removeAttribute('aria-disabled'));
    $('#answer').textContent = '';
    playback();
  }
  for (const video of clips) {
    video.addEventListener('loadeddata', reveal);
    video.addEventListener('canplay', reveal);
    video.onended = () => {
      if (!clips.every(v => v.ended)) return;
      clips.forEach(v => v.currentTime = 0);
      playback();
    };
    video.onerror = () => { if (!answered) retryPrompt(); };
  }
  pause.onclick = () => {
    playing = !playing;
    playback();
  };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !ready) reveal();
    else playback();
  }).observe($('#duel'));
  document.addEventListener('visibilitychange', playback);
  reduced.addEventListener('change', () => { playing = !reduced.matches; playback(); });

  function showPair(retry = false) {
    answered = ready = false;
    playback();
    next.hidden = note.hidden = true;
    match.classList.remove('answered','ready');
    $('#round').textContent = counter(round + 1) + ' / ' + counter(pairs.length);
    $('#answer').textContent = 'Loading clips…';
    $('#score').textContent = round ? score + ' of ' + round + ' correct' : '';
    if (!round) trail.forEach(mark => mark.className = '');
    trail[round].className = 'current';
    choices.forEach((button,i) => {
      const clip = pairs[round].clips[i];
      button.querySelector('.pick-name').textContent = clip.label;
      button.classList.remove('winner', 'selected');
      button.setAttribute('aria-pressed','false');
      button.setAttribute('aria-disabled','true');
      if (retry || clips[i].getAttribute('src') !== clip.source) clips[i].src = clip.source;
    });
    if (clips.some(v => v.error)) retryPrompt();
    else reveal();
  }

  function pick(index) {
    if (!ready || answered) return;
    answered = true;
    const pair = pairs[round], right = pair.clips[index].won;
    if (right) score++;
    trail[round].className = right ? 'hit' : 'miss';
    match.classList.add('answered');
    choices.forEach((button,i) => {
      button.classList.toggle('selected', i === index);
      button.classList.toggle('winner', !!pair.clips[i].won);
      button.setAttribute('aria-pressed', String(i === index));
      button.setAttribute('aria-disabled','true');
    });
    const winner = pair.clips[0].won ? 'A' : 'B';
    $('#answer').textContent = (right ? 'Correct. ' : 'You picked ' + choices[index].dataset.choice + '. ') +
      winner + ' won by ' + pair.gap + '.';
    $('#score').textContent = score + ' of ' + (round + 1) + ' correct';
    next.textContent = round + 1 === pairs.length ? 'Play again ↻' : 'Next pair →';
    next.hidden = false;
    const {rule} = pair;
    $('#rule-version').textContent = 'Playbook · ' + rule.version;
    $('#model-pick').textContent = 'Opus picked ' + pair.pick;
    $('#rule-title').textContent = rule.title;
    const ex = $('#rule-example');
    ex.textContent = pair.example;
    if (round + 1 === pairs.length) {
      ex.append(' ');
      const link = document.createElement('a');
      link.href = '#playbook';
      link.textContent = 'See how the rules evolved ↓';
      ex.append(link);
    }
    note.hidden = false;
    if (document.activeElement.matches('#duel button:focus-visible')) next.focus({preventScroll:true});
  }
  choices.forEach((button,i) => { button.onclick = () => pick(i); });
  next.onclick = () => {
    if (answered) {
      round = (round + 1) % pairs.length;
      if (!round) score = 0;
      showPair();
    } else showPair(true);
    choices[0].focus({preventScroll:true});
  };
  showPair();
}

// Show measured scores with a shared cursor. The peak labels stay fixed.
for (const figure of $$('.curves')) {
  const grid = figure.querySelector('.viz-grid');
  const output = figure.querySelector('output');
  const compare = figure.dataset.panel === 'compare';
  const seriesNames = figure.id === 'clean-vs-all' ? ['Clean ', 'All '] : ['Opus ', 'Sol '];
  const panels = Array.from(grid.querySelectorAll('.panel:not(.static-panel)'), cell => {
    const svg = cell.querySelector('svg');
    const x0 = Number(svg.dataset.x0 || 36);
    const dx = Number(svg.dataset.dx || 32.2);
    const label = [cell.querySelector('strong'),cell.querySelector('.subhead span')].filter(Boolean).map(e=>e.textContent).join(', ');
    const info = document.createElement('div');
    info.className = 'revision-value';
    cell.insertBefore(info,svg);
    const traces = Array.from(svg.querySelectorAll('.series'), g => ({
      points:g.querySelectorAll('.observation'),
      dot:g.querySelector('.probe'),
      data:g.dataset.values.split(',').map(Number)
    }));
    return {svg,x0,dx,info,traces,label,precision:Number(cell.dataset.precision)};
  });
  let locked = false, current = -1;
  grid.tabIndex = 0;
  grid.setAttribute('role','slider');
  grid.setAttribute('aria-label', !compare ? 'Inspect held-out accuracy by revision' : figure.id === 'clean-vs-all' ? 'Compare development sets by revision' : 'Compare models by revision');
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
      p.svg.querySelector('.hairline').setAttribute('transform','translate('+(p.x0+i*p.dx)+',0)');
      for(const [j,trace] of p.traces.entries()){
        const dot = trace.points[i];
        for(const attr of ['cx','cy'])trace.dot.setAttribute(attr,dot.getAttribute(attr));
        const value = document.createElement('b');
        value.className = trace.dot.parentElement.classList.contains('amber')?'amber':'blue';
        value.textContent = (compare?seriesNames[j]:'')+trace.data[i].toFixed(p.precision)+'%';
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
  for(const {svg,x0,dx} of panels){
    const index = e => {
      const x = new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x;
      return Math.min(10,Math.max(0,Math.round((x-x0)/dx)));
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

// Figure 4. Only play the visible pair and keep its two clips in sync.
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

// Figure 1. Only fetch a clip when requested. One muted preview at a time.
{
  const mosaic = $('.ad-mosaic');
  const preview = document.createElement('video');
  preview.muted = true;
  preview.playsInline = true;
  preview.disablePictureInPicture = true;
  preview.setAttribute('aria-hidden','true');
  function stopPreview() {
    preview.pause();
    preview.remove();
  }
  function playAd(tile) {
    if (preview.closest("button") === tile) return;
    stopPreview();
    preview.poster = tile.querySelector('img').src;
    preview.src = tile.dataset.clip;
    tile.querySelector('.ad-image').append(preview);
    preview.play().catch(error => {
      if (error.name !== 'AbortError' && preview.closest('button') === tile) stopPreview();
    });
  }
  preview.addEventListener('ended', stopPreview);
  const tiles = Array.from(mosaic.children);
  const all = $('.rank-all');
  const sound = $('.sound-switch');
  const instructions = $('.rank-tools span');
  const click = new Audio(), shuffle = new Audio();
  sound.addEventListener('click', () => {
    sound.ariaPressed = String(sound.ariaPressed !== 'true');
    if (sound.ariaPressed === 'true') {
      click.src = 'assets/rank-278205.mp3';
      shuffle.src = 'assets/rank-384698.mp3';
      playCue(click);
    }
  });
  function playCue(cue) {
    if (sound.ariaPressed !== 'true') return;
    cue.currentTime = 0;
    cue.play().catch(() => {});
  }
  let sorting = false;
  function arrange(ranked) {
    const order = ranked ? [...tiles].sort((a,b) => a.dataset.rank - b.dataset.rank) : tiles;
    const before = order.map(tile => tile.getBoundingClientRect());
    const focus = document.activeElement;
    sorting = true;
    mosaic.classList.add('dealt');
    mosaic.classList.toggle('ranked', ranked);
    mosaic.append(...order);
    if (tiles.includes(focus)) focus.focus({preventScroll:true});
    instructions.textContent = ranked ? 'Ranked by interaction rate.' : 'Tap an ad to reveal its rank.';
    if (reduced.matches) { sorting = false; return; }
    const after = order.map(tile => tile.getBoundingClientRect());
    const moves = order.map((tile,i) => {
      const x = before[i].left - after[i].left, y = before[i].top - after[i].top;
      const from = 'translate(' + x + 'px,' + y + 'px)';
      return tile.animate([
        {transform:from},
        {transform:from + ' translateY(-5px) scale(.92)',offset:.18},
        {transform:'none'}
      ],{duration:720,delay:i*34,fill:'backwards',easing:'cubic-bezier(.22,.78,.24,1)'}).finished;
    });
    Promise.allSettled(moves).then(()=> { sorting = false; });
  }
  function reveal(tile, show) {
    const text = show ? '#' + tile.dataset.rank : 'Reveal';
    tile.classList.toggle('revealed', show);
    tile.querySelector('.ad-rank').textContent = text;
    tile.setAttribute('aria-label', (show ? 'Rank ' + text + '. ' : 'Reveal rank for ') + tile.querySelector('img').alt);
  }
  // Fly a coin from the selected ad to the corresponding slot on the meter.
  function collect(tile) {
    if (reduced.matches) return;
    const board = mosaic.parentElement;
    const token = document.createElement('i');
    token.className = 'rank-coin';
    token.setAttribute('aria-hidden','true');
    const src = tile.getBoundingClientRect();
    const dst = board.querySelector('.collection i').getBoundingClientRect();
    const area = board.getBoundingClientRect();
    const count = tiles.filter(t => t.classList.contains('revealed')).length;
    const x = src.left + src.width/2, y = src.bottom - 14;
    const dx = dst.left + (count - .5) * dst.width / tiles.length - x;
    const dy = dst.top + dst.height/2 - y;
    token.style.left = (x - area.left - 8) + 'px';
    token.style.top = (y - area.top - 9) + 'px';
    board.append(token);
    token.animate([
      {transform:'scale(.5)'},
      {transform:'translateY(-38px) scale(1.2)',offset:.29},
      {transform:'translate('+dx*.36+'px,'+(dy*.16-40)+'px) scaleX(.44)',offset:.56},
      {transform:'translate('+dx+'px,'+dy+'px) scale(.45)'}
    ],{duration:625,easing:'ease-in-out'}).finished.then(()=>token.remove());
  }
  function updateAll() {
    const count = tiles.filter(tile => tile.classList.contains('revealed')).length;
    $('.collection b').textContent = count + '/' + tiles.length;
    $('.collection').style.setProperty('--found', (count / tiles.length * 100) + '%');
    all.textContent = count === tiles.length ? 'Reset' : 'Reveal all';
  }
  all.addEventListener('click', () => {
    if (sorting) return;
    stopPreview();
    playCue(shuffle);
    const show = tiles.some(tile => !tile.classList.contains('revealed'));
    tiles.forEach(tile => reveal(tile, show));
    arrange(show);
    updateAll();
  });
  tiles.forEach((tile,i) => {
    tile.style.setProperty('--order', i);
    tile.style.setProperty('--dx', (2 - (i % 5)) * 8 + 'cqw');
    tile.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse' && !reduced.matches && !sorting) playAd(tile);
    });
    tile.addEventListener('pointerleave', e => {
      if (e.pointerType === 'mouse' && preview.closest('button') === tile) stopPreview();
    });
    tile.addEventListener('click', () => {
      if (sorting) return;
      if (mosaic.classList.contains('ranked')) {
        if (preview.closest('button') === tile) stopPreview();
        else playAd(tile);
        return;
      }
      playCue(click);
      const show = !tile.classList.contains('revealed');
      reveal(tile, show);
      if (show) collect(tile);
      updateAll();
      if (tiles.every(t => t.classList.contains('revealed'))) {
        stopPreview();
        arrange(true);
      } else if (show && !reduced.matches) playAd(tile);
      else stopPreview();
    });
  });
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) mosaic.parentElement.classList.add('entered');
    else stopPreview();
  }).observe(mosaic);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopPreview(); });
}

// Figure 3. Animate the actual routes in the active layout. The standalone SVG
// still works as a full-size figure without motion or JavaScript.
{
  const surface = $('#research-round a');
  const image = surface.querySelector('img');
  const original = surface.getAttribute('aria-label');
  const svg = (tag, attrs={}) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for(const [key,value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
  };
  const stages = [
    [0, 680], [140, 540], [1050, 810], [780, 1080],
    [2220, 650], [2220, 940], [3330, 1040], [4800, 810]
  ];
  let frame, generation = 0, tracks=[], pulses=[], last=-Infinity;
  let visible=false, introduced=false;

  async function prepare(){
    const request=++generation;
    cancelAnimationFrame(frame);
    tracks=[];pulses=[];
    surface.querySelector('.motion-layer')?.remove();
    surface.removeAttribute('role');
    surface.setAttribute('aria-label',original);
    surface.href=image.currentSrc || image.src;
    if(reduced.matches || !image.currentSrc)return;
    const response=await fetch(image.currentSrc,{cache:'force-cache'});
    if(!response.ok)return;
    const doc=new DOMParser().parseFromString(await response.text(),'image/svg+xml');
    const view=doc.documentElement.getAttribute('viewBox');
    const paths=[...doc.querySelectorAll('path.line')];
    if(request!==generation || paths.length!==stages.length)return;
    const mobile=view==='0 0 450 731';
    const layer=svg('svg',{class:'motion-layer','aria-hidden':'true',viewBox:view});
    const replay=svg('g',{transform:mobile?'translate(367 14) scale(.82)':'translate(850 16)'});
    replay.append(svg('path',{d:'M0 0H90V33H0Z',fill:'#ffcf51'}));
    replay.append(svg('path',{d:'M11 11V18H18L15 15A5 5 0 1 1 15 20H12A8 8 0 1 0 13 13Z',fill:'#153e33'}));
    const word=svg('text',{x:31,y:22,fill:'#153e33',style:'font:650 16px var(--sans)'});
    word.textContent='Replay';
    replay.append(word);layer.append(replay);
    tracks=paths.map((route,i)=>{
      const path=svg('path',{d:route.getAttribute('d')});
      const token=svg('g',{opacity:0});
      const color=route.classList.contains('update')?'#da4609':'#0f5444';
      token.append(svg('path',{d:'M0 -11L11 0L0 11L-11 0Z',fill:color,stroke:'#fffdf5','stroke-width':2}),
        svg('path',{d:'M0 -5L5 0L0 5L-5 0Z',fill:'#ffcf51'}));
      layer.append(token);
      const [start,duration]=stages[i];
      return {path,token,start,duration,length:path.getTotalLength()};
    });
    // Each arriving message briefly marks the receiving station.
    const points=mobile?[[108,311],[108,470],[307,630],[108,630],[307,153],[108,153]]:
                        [[331,296],[601,296],[834,296],[782,461],[601,133],[331,133]];
    pulses=points.map(([x,y],i)=>{
      const glow=svg('g',{opacity:0,transform:'translate('+x+' '+y+')'});
      const marks=svg('path',{fill:i>=2&&i!==3?'#ef671b':'#e3a020',
        d:'M-43-21h3v5h5v3h-5v5h-3v-5h-5v-3h5ZM38-26h3v4h4v3h-4v4h-3v-4h-4v-3h4Z'});
      glow.append(marks);layer.append(glow);
      return {glow,marks,start:[680,1860,2870,3160,4370,5610][i]};
    });
    surface.append(layer);
    surface.setAttribute('role','button');
    surface.setAttribute('aria-label','Replay the Playbook feedback loop');
    last=-Infinity;
    intro();
  }
  function play(){
    if(!tracks.length || reduced.matches || performance.now()-last<500)return;
    introduced=true;
    cancelAnimationFrame(frame);
    last=performance.now();
    function tick(now){
      const elapsed=now-last;
      for(const {start,duration,token,path,length} of tracks){
        const t=(elapsed-start)/duration;
        if(t>=0 && t<=1){
          const pt=path.getPointAtLength(length*t);
          token.setAttribute('transform','translate('+pt.x+' '+pt.y+')');
        }
        token.setAttribute('opacity',Math.max(0,Math.min(1,t*10,(1-t)*10)));
      }
      for(const {glow,marks,start} of pulses){
        const t=(elapsed-start)/530;
        glow.setAttribute('opacity',t>0 && t<1?Math.sin(Math.PI*t):0);
        if(t>0 && t<1) marks.setAttribute('transform','translate(0 '+(-Math.round(t*9))+')');
      }
      if(elapsed<6150)frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  function intro(){if(visible && !introduced)play()}
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(([e])=>{
      visible=e.intersectionRatio>=.52;
      if(visible)intro();
    },{threshold:[0,.52]});
    observer.observe(surface);
  }
  const refresh=()=>prepare().catch(()=>{});
  image.addEventListener('load',refresh);
  if(image.complete)refresh();
  reduced.addEventListener('change',refresh);
  surface.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')play()});
  surface.addEventListener('click',e=>{
    if(!tracks.length || e.ctrlKey || e.metaKey || e.shiftKey)return;
    e.preventDefault();play();
  });
  surface.addEventListener('keydown',e=>{
    if(e.key!==' ' || !tracks.length)return;
    e.preventDefault();play();
  });
}
