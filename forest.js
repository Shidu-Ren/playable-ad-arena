/* Visual layer for the four result figures. The series and examples in the
   article are the single source for the desktop and compact layouts. */
(()=>{
'use strict';
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(x,min=0,max=1)=>Math.min(max,Math.max(min,x));
const ease=x=>x*x*(3-2*x);
const put=(el,attrs)=>{for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el};
const create=(tag,cl,txt='')=>{const e=document.createElement(tag);e.className=cl;e.textContent=txt;return e};
function draw(parent,tag,attrs={},text){
  const el=put(document.createElementNS('http://www.w3.org/2000/svg',tag),attrs);
  if(text!==undefined)el.textContent=text;
  if(parent)parent.append(el);
  return el;
}
function sprite(parent,id,x,y,scale=1){
  return draw(parent,'use',{href:'#pixel-'+id,transform:'translate('+x+' '+y+') scale('+scale+')'});
}
function icon(name){
  const el=draw(null,'svg',{'aria-hidden':'true',class:'badge-art',viewBox:'-16 -16 32 32'});
  sprite(el,name,0,0);
  return el;
}
function replay(button){
  button.classList.add('forest-replay');
  button.textContent='Replay';
  const glyph=draw(null,'svg',{viewBox:'0 0 18 18',width:15,height:15,'aria-hidden':true});
  draw(glyph,'path',{fill:'currentColor',d:'M1 3v7h7L5 7a5 5 0 1 1 0 5H2a8 8 0 1 0 1-7Z'});
  button.prepend(glyph);
  return button;
}
function watchOnce(el,start){
  let played=false;
  const ob=new IntersectionObserver(([e])=>{
    if(!played && e.intersectionRatio>=.38 && !document.hidden){
      played=true; start();ob.disconnect();
    }
  },{threshold:[0,.38,.75]});
  ob.observe(el);
  return ()=>{played=true;ob.disconnect()};
}
// The quiet landscape in Figure 2 is decorative. Its edge never encodes a score.
function landscape(root,X,Y,width,height){
  const base=draw(root,'g',{transform:'translate('+X+' '+Y+') scale('+(width/340)+' '+(height/118)+')','shape-rendering':'crispEdges'});
  function shape(d,fill){draw(base,'path',{d,fill});}
  const miniature=width<460;
  shape('M0 0H340V118H0Z','url(#dawn)');
  const defs=draw(base,'defs');
  const gradient=draw(defs,'linearGradient',{id:'dawn',x2:'0%',y2:'100%'});
  [['0','#f0f8ed'],['.5','#fef8dc'],['1','#ffedc0']].forEach(([offset,c])=>draw(gradient,'stop',{offset,'stop-color':c}));
  const cloud='M0 6h4V4h6V1h10v2h3v2h8v2h3v1H0Z';
  for(const [x,y,s] of [[10,23,.8],[83,9,1],[147,37,1.16],[233,21,.68],[297,49,1.15]]){
    draw(base,'path',{transform:'translate('+x+' '+y+') scale('+s+' 1)',d:cloud,fill:'#fffef5'});
  }
  const sun=draw(base,'g',{transform:'translate(50 28) scale('+(miniature?1.4:1)+',1)'});
  draw(sun,'path',{d:'M-4-9H4V-7H7V-4H9V4H7V7H4V9H-4V7H-7V4H-9V-4H-7V-7H-4Z',fill:'#ffdd86'});
  draw(sun,'path',{d:'M-13 3H5V5H-13Z',fill:'#fffbe7'});
  const ridge='M0 90V58H6V53H11V49H19V53H25V57H31V62H38V68H47V63H54V60H61V64H66V68H72V74H80V77H96V74H103V68H109V65H114V62H122V65H126V70H135V76H150V73H158V67H163V63H171V60H179V64H184V69H191V75H198V79H214V72H220V69H227V63H233V60H245V63H250V68H259V73H266V76H277V72H284V64H289V59H295V55H304V48H309V44H315V40H320V36H326V40H332V45H338V49H340V118H0Z';
  shape(ridge,'#dce9d5');
  shape('M0 58H6V53H11V49H19V53H25V57H31V62H21V58H17V55H12V59H8V62H0ZM289 59H295V55H304V48H309V44H315V40H320V36H326V40H332V45H338V49H340V55H331V50H325V53H320V48H315V50H310V53H304V59Z','#fffcf0');
  shape('M0 75H9V72H16V68H23V73H30V77H39V81H48V86H64V92H80V88H94V86H105V83H122V79H138V82H144V85H157V89H180V86H193V79H204V76H217V80H231V85H250V82H270V76H279V72H296V67H306V62H311V57H320V61H327V66H340V118H0Z','#c6ddc3');
  shape('M0 101H32V104H52V106H85V104H97V101H107V97H122V94H138V97H157V102H174V106H209V102H223V98H242V93H259V90H270V86H293V83H307V79H324V75H340V118H0Z','#a8ccb1');
  const clip=draw(defs,'clipPath',{id:'grove-edge'});draw(clip,'rect',{width:340,height:118});
  const wood=draw(base,'g',{'clip-path':'url(#grove-edge)'});
  for(let i=0;i<61;i++){
    const x=3+i*5.55, h=(4+(i*13)%10+Math.pow(Math.sin(i*.43),2)*3+(i>41?(i-41)*.86:0));
    draw(wood,'path',{transform:'translate('+x+' 118) scale('+(h/29)+' '+h/21+')',d:'M-8 0V-4H-6V-7H-4V-9H-6V-11H-4V-13H-2V-15H-4V-17H-2V-19H-1V-21H1V-19H2V-17H4V-15H2V-13H4V-11H6V-9H4V-7H6V-4H8V0Z',fill:i%3?'#86b59f':'#79af96'});
  }
  // Fade the valley behind the data, leaving the foreground clear.
  shape('M0 0H340V118H0Z','#fffdf53d');
}
function chart(cell,mode){
  const svg=cell.querySelector('svg');
  const traces=Array.from(svg.querySelectorAll('.series'),(g,i)=>({
    points:g.dataset.values.split(',').map(Number),color:i?'#107466':'#d14a0e',name:i?'green':'orange'
  }));
  const single=mode==='hill', models=mode==='models';
  const precision=Number(cell.dataset.precision);
  let width=0, x0,dx,bottom,top,Y,cursor;
  const X=i=>x0+dx*i;
  function size(){
    const W=Math.round(cell.getBoundingClientRect().width);
    if(W<60||width===W)return;
    width=W;
    const small=W<475;
    const H=single?small?233:267:194;
    x0=small?34:41;dx=(W-x0-(small?16:22))/10;
    top=single?35:28;bottom=H-28;
    Y=score=>bottom-(score-40)*(bottom-top)/40;
    svg.replaceChildren();
    put(svg,{viewBox:'0 0 '+W+' '+H,width:W,height:H,class:'forest-plot'});
    if(single)landscape(svg,x0,top-14,dx*10,bottom-top+14);
    const axes=draw(svg,'g');
    for(let val=40;val<=80;val+=10){
      draw(axes,'path',{d:'M'+x0+' '+Y(val)+'h'+10*dx,class:val===50?'gridline baseline-ref':'gridline'});
      draw(axes,'text',{x:x0-7,y:Y(val)+4,'text-anchor':'end'},val+'%');
    }
    for(let i=0;i<=10;i+=small?2:1){
      draw(axes,'text',{x:X(i),y:bottom+19,'text-anchor':'middle'},i);
    }
    if(single)draw(axes,'text',{x:X(10)-6,y:Y(50)-7,class:'coin-line','text-anchor':'end'},'Coin flip (50%)');
    const flags=draw(svg,'g'),agents=draw(svg,'g');
    for(const [n,t] of traces.entries()){
      const max=Math.max(...t.points);
      t.peak=t.points.indexOf(max);
      t.coords=t.points.map((v,i)=>[X(i),Y(v)]);
      const series=draw(svg,'g',{class:'series '+(n?'blue':'amber'),'data-values':t.points.join(','),color:t.color});
      if(!single)draw(series,'path',{d:'M'+x0+' '+Y(max)+'h'+dx*10,class:'peak',stroke:t.color});
      t.route=draw(series,'polyline',{class:'measured',style:'stroke:'+t.color});
      t.dots=t.coords.map(([x,y],idx)=>{
        const s=idx===t.peak?4.4:3.25;
        return n?draw(series,'path',{d:'M'+x+' '+(y-s-1)+'l'+(s+1)+' '+(s+1)+' -'+(s+1)+' '+(s+1)+' -'+(s+1)+' -'+(s+1)+'Z',class:'observation',style:'fill:'+t.color}):draw(series,'circle',{cx:x,cy:y,class:'observation',r:single?4.2:s,style:'fill:'+t.color});
      });
      t.probe=draw(series,'circle',{class:'probe',r:6.6,style:'fill:'+t.color});
      t.prizes=[];
      if(single){
        let best=t.points[0];
        for(let i=1;i<=10;i++){
          if(t.points[i]<=best)continue;
          best=t.points[i];
          const trophy=i===t.peak;
          const prize=draw(flags,'g',{transform:'translate('+X(i)+' '+(Y(best)-5)+')'});
          const inside=draw(prize,'g');
          if(trophy){
            sprite(inside,'trophy',0,-15,small?1.58:1.92);
            t.spark=draw(inside,'g',{'shape-rendering':'crispEdges'});
            for(const [x,y,c] of [[-17,-27,'#feaf18'],[14,-30,'#f37920'],[18,-10,'#f5b818'],[-15,-6,'#ff9015']]){
              draw(t.spark,'path',{d:'M-3 -1H-1V-3H1V-1H3V1H1V3H-1V1H-3Z',fill:c,transform:'translate('+x+' '+y+')'});
            }
          }else sprite(inside,'pennant',0,0,small?.95:1.22);
          t.prizes.push({mark:inside,idx:i,trophy});
        }
      }else{
        const x=X(t.peak),y=Y(max);
        const near=n===1&&traces[0].points[t.peak]-max<6&&traces[0].points[t.peak]-max>=-4;
        const down=n===1&&(near||traces[0].points[t.peak]>max);
        const fp=draw(flags,'g',{transform:'translate('+x+' '+(y+(down?6:-6))+')'});
        const inside=draw(fp,'g');
        draw(inside,'path',{d:down?'M0 0v14':'M0 0v-14',stroke:t.color,'stroke-width':1.5});
        draw(inside,'path',{d:down?'M0 5h11L8 9l3 4H0Z':'M0-14h11L8-10l3 4H0Z',fill:t.color});
        t.prizes.push({mark:inside,idx:t.peak});
      }
      if(single||models){
        t.agent=draw(agents,'g');
        const measure=single?small?.95:1.28:.77;
        sprite(t.agent,t.name,0,0,measure);
      }else{
        t.agent=draw(agents,'g');
        draw(t.agent,'circle',{r:7,fill:t.color,stroke:'#fffdf5','stroke-width':1.8});
        draw(t.agent,'rect',{x:-2,y:-2,width:4,height:4,fill:'#ffd569'});
      }
    }
    svg.append(flags,agents);
    cursor=draw(svg,'path',{class:'hairline',d:'M0 '+(top-12)+'V'+bottom});
  }
  function paint(f,ended,t){
    if(!width)return;
    const n=Math.floor(f),fraction=f-n,x=X(f);
    const activeY=traces.map(s=>Y(s.points[n]+fraction*(s.points[Math.min(10,n+1)]-s.points[n])));
    for(const [idx,series] of traces.entries()){
      const {coords,dots,agent}=series;
      const y=activeY[idx];
      const route=coords.slice(0,n+1);if(fraction>0)route.push([x,y]);
      series.route.setAttribute('points',route.map(p=>p.join(',')).join(' '));
      dots.forEach((dot,i)=>dot.style.visibility=i<=f?'visible':'hidden');
      const moving=!ended;
      agent.style.display=moving?'':'none';
      if(moving){
        const hop=Math.abs(Math.sin(fraction*Math.PI))*(single?4:2);
        // At a crossing, send one sprite below the shared point.
        const turn=idx===1&&models?ease(clamp((activeY[0]-activeY[1]-7)/16)):1;
        const dist=single?(width<475?20:25):models?17:0;
        const offset=(dist+hop)*Math.cos(turn*Math.PI);
        const lateral=23*Math.sin(turn*Math.PI);
        const shifted=Math.max(0,y+offset-bottom+8);
        agent.setAttribute('transform','translate('+(x+lateral+Math.min(shifted,12))+' '+Math.min(y+offset,bottom-9)+')');
        agent.style.opacity=clamp(1-Math.max(0,t-10.05)*2.7);
      }
      for(const prize of series.prizes){
        const progress=ended?1:clamp((t-prize.idx-(width<475?.5:.29))/.35);
        const scale=ease(progress)+.19*Math.sin(progress*Math.PI);
        prize.mark.setAttribute('transform','scale('+scale+')');
        if(prize.trophy&&!ended){
          const glint=clamp((t-prize.idx-.55)/1.2);
          series.spark.setAttribute('transform','translate(0 '+(-4*Math.sin(glint*Math.PI))+')');
          series.spark.style.opacity=.46+.54*Math.abs(Math.cos(glint*9));
        }else if(prize.trophy) series.spark.style.opacity=1;
      }
    }
  }
  function select(idx){
    if(!width||idx<0)return;
    cursor.setAttribute('transform','translate('+X(idx)+' 0)');
    traces.forEach(t=>put(t.probe,{cx:t.coords[idx][0],cy:t.coords[idx][1]}));
  }
  function nearest(evt){
    const x=new DOMPoint(evt.clientX,evt.clientY).matrixTransform(svg.getScreenCTM().inverse()).x;
    return clamp(Math.round((x-x0)/dx),0,10);
  }
  return {size,paint,select,svg,nearest,cell,values:i=>traces.map(t=>t.points[i].toFixed(precision)+'%')};
}
function results(figure){
  const el=q=>figure.querySelector(q), grid=el('.viz-grid');
  const mode=figure.id==='scores'?'models':figure.id==='clean-vs-all'?'sets':'hill';
  const single=mode==='hill',title=el('.keyline'), legend=el('.keyline > span'), detail=el('.keyline p');
  const replayKey=replay(el('.retrace'));
  title.append(replayKey);
  title.insertBefore(legend,replayKey);
  title.insertBefore(create('div','header-ridge'),replayKey);
  const panels=Array.from(grid.querySelectorAll('.panel:not(.static-panel)'),p=>chart(p,mode));
  if(detail){detail.className='footnote';grid.after(detail)}
  const bar=el('.hoverrow');
  const readout=create('div','readout');
  const sourceNote=create('div','direction');
  sourceNote.append(el('.guide'),el('output'));
  bar.replaceChildren(readout,sourceNote);
  const info=el('output');
  const guide=el('.guide');
  guide.textContent='Hover or tap to inspect';
  const icons=mode==='sets'?['star-page','pages']:['orange','green'];
  for(const key of figure.querySelectorAll('.keypair')){
    [...key.children].forEach((item,index)=>{
      item.querySelector('i').replaceWith(icon(icons[index]));
      item.classList.add('legend-key');
    });
  }
  const tracks=Array.from(figure.querySelectorAll('.ex-track i'));
  for(const [i,entry] of Array.from(figure.querySelectorAll('.ex-label')).entries())entry.prepend(icon(icons[i]));
  if(single){
    const record=el('.record');
    record.prepend(icon('trophy'));
    el('.cellhead strong').textContent='Held-out test accuracy';
    el('.subhead span').textContent='Revision 0 is the baseline';
    el('.subhead span:last-child').textContent='Peak at revisions 9–10';
  }
  if(mode==='sets'){
    const stat=el('.static-panel');
    stat.querySelector('.subhead').remove();
    stat.querySelector('.subtle').textContent='Gap <10 pp';
  }
  const announce=single?'Inspect held-out accuracy by revision':mode==='models'?'Compare Opus and Sol by revision':'Compare development sets by revision';
  put(grid,{tabindex:0,role:'slider','aria-label':announce,'aria-valuemin':0,'aria-valuemax':10});
  let tick=0,active=-1,locked=false, shown=-2, stage=11, live=false, pausedStart=0;
  const chips=['Rev 0',...(single?['45%']:mode==='sets'?['Clean','All']:['Dev','Test'])].map((txt,i)=>{
    const chip=create('span',i?'value-part':'rev-tag',txt); readout.append(chip);return chip;
  });
  function show(idx){
    if(idx===shown)return;
    shown=idx;
    readout.classList.toggle('rest',idx===-1);
    if(idx<0){
      chips[0].textContent='Rev 0–10';
      for(const chip of chips.slice(1))chip.textContent='';
      return;
    }
    chips[0].textContent='Rev '+String(idx).padStart(2,'0');
    const values=panels.map(p=>p.values(idx));
    if(single){
      chips[1].innerHTML='<b class="amber">'+values[0][0]+'</b>';
    }else if(mode==='models'){
      panels.forEach((p,j)=>chips[j+1].innerHTML=(j?'Test ':'Dev ')+'<b class="amber">'+values[j][0]+'</b><em>/</em><b class="blue">'+values[j][1]+'</b>');
    }else{
      chips[1].innerHTML='Clean <b class="amber">'+values[0][0]+'</b>';
      chips[2].innerHTML='All <b class="blue">'+values[0][1]+'</b>';
    }
  }
  function inspect(idx){
    active=idx;
    grid.classList.toggle('inspecting',idx>=0);
    panels.forEach(p=>p.select(idx));
    show(idx);
    const labels=mode==='sets'?['Clean','All']:mode==='models'?['Opus','Sol']:['Opus'];
    const aria=idx<0?'Use arrow keys to inspect a revision':'Revision '+idx+'. '+panels.map(p=>p.cell.querySelector('strong').textContent+' '+p.values(idx).map((v,j)=>labels[j]+' '+v).join(', ')).join('. ');
    put(grid,{'aria-valuenow':Math.max(0,idx),'aria-valuetext':aria});
    info.textContent=locked?'Tap again to release':idx>=0?'Tap to pin':'';
  }
  function render(){
    const n=Math.floor(stage), t=stage-n;
    const f=clamp(n+ease(clamp(t/.74)),0,10);
    panels.forEach(p=>p.paint(f,!live,stage));
    for(const [i,track] of tracks.entries()){
      const grow=live?ease(clamp((stage-0.4-i*.7)/6)):1;
      track.style.clipPath='inset(0 '+(100*(1-grow))+'% 0 0)';
    }
    if(live)show(Math.round(f));
  }
  function finish(){
    cancelAnimationFrame(tick);live=false;stage=11;
    figure.classList.remove('tracing');render();
  }
  function play(){
    locked=false;inspect(-1);
    if(motion.matches){finish();return}
    cancelAnimationFrame(tick);
    pausedStart=performance.now();stage=0;live=true;figure.classList.add('tracing');
    const ms=single?548:mode==='models'?503:421;
    function run(time){
      stage=clamp((time-pausedStart-240)/ms,0,11);
      if(stage>=10.85){finish();show(-1);return;}
      render();tick=requestAnimationFrame(run);
    }
    render();tick=requestAnimationFrame(run);
  }
  function reset(){locked=false;inspect(-1)}
  function point(n,lock){
    if(live)finish();
    locked=lock;inspect(n);
  }
  for(const panel of panels){
    panel.svg.addEventListener('pointermove',ev=>{
      if(ev.pointerType==='touch'||locked||(!ev.movementX&&!ev.movementY))return;
      const i=panel.nearest(ev);
      if(i!==active)point(i,false);
    });
    panel.svg.addEventListener('click',ev=>{
      const i=panel.nearest(ev);
      if(locked&&active===i)reset();else point(i,true);
    });
  }
  grid.addEventListener('pointerleave',()=>{if(!locked&&!live)reset()});
  grid.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'){if(live)finish();reset();return;}
    const shortcuts={Home:0,End:10,ArrowLeft:active-1,ArrowRight:active+1,ArrowDown:active-1,ArrowUp:active+1};
    if(Object.hasOwn(shortcuts,ev.key)){ev.preventDefault();point(clamp(shortcuts[ev.key],0,10),true)}
  });
  function resize(){
    panels.forEach(p=>p.size());render();panels.forEach(p=>p.select(active));
  }
  new ResizeObserver(resize).observe(grid);
  resize();reset();
  document.addEventListener('pointerdown',e=>{if(locked&&!figure.contains(e.target))reset()});
  motion.addEventListener('change',()=>{finish();reset()});
  const cancelStart=watchOnce(grid,()=>{if(!locked&&active<0)play()});
  replayKey.onclick=()=>{cancelStart();play()};
  title.addEventListener('pointerenter',ev=>{if(!live&&!locked&&ev.pointerType==='mouse'&&performance.now()-pausedStart>900){cancelStart();play()}});
}
for(const figure of document.querySelectorAll('.curves'))results(figure);

function ruleBook(figure){
  const tabs=[...figure.querySelectorAll('.case-tabs button')];
  const pages=[...figure.querySelectorAll('.case')];
  tabs.forEach((tab,i)=>tab.prepend(icon(['hand','coins','shop'][i])));
  const head=create('div','keyline manual-title');
  const heading=create('h4','','Three design rules');
  heading.prepend(icon('manual'));
  const button=replay(create('button','retrace'));
  put(button,{type:'button','aria-label':'Replay this rule and both clips'});
  head.append(heading,create('div','header-ridge'),button);
  figure.prepend(head);
  pages.forEach((el,i)=>{
    const paper=create('div','paper-sheet');
    el.append(paper);
    paper.append(el.querySelector('.casehead'),el.querySelector('.casebody'));
    const tabsheet=paper.querySelector('.casehead > span');
    tabsheet.textContent=tabsheet.textContent.replace(/^0\d\s*\/\s*/,'');
    for(const [j,cut] of Array.from(el.querySelectorAll('.cut')).entries()){
      const label=cut.querySelector('span');
      label.dataset.letter=j?'B':'A';
    }
    const old=el.querySelector('.before span');
    if(old)old.innerHTML='Revision 7 · <s>Picked the roller</s> <b>×</b>';
    const revised=el.querySelector('.rev-diff .extract:last-child span');
    if(revised)revised.innerHTML='Revision 8 · Picked the saw <b>✓</b>';
    el.addEventListener('switchCase',()=>el.classList.remove('reading'));
  });
  const current=()=>pages.find(p=>!p.hidden);
  function animate(){
    const sheet=current();
    sheet.classList.remove('reading');
    void sheet.offsetWidth;
    if(!motion.matches)sheet.classList.add('reading');
  }
  const cancelStart=watchOnce(figure.querySelector('.cases'),animate);
  new MutationObserver(()=>{cancelStart();animate()}).observe(figure.querySelector('.cases'),{subtree:true,attributes:true,attributeFilter:['hidden']});
  button.onclick=()=>{cancelStart();current().querySelector('.restart').click()};
  pages.forEach(el=>el.querySelector('.restart').addEventListener('click',animate));
  motion.addEventListener('change',()=>current().classList.remove('reading'));
}
ruleBook(document.getElementById('lab'));
})();
