const icons={
 expand:'M14 4h6v6M20 4l-7 7M10 20H4v-6m0 6 7-7',
 shrink:'M20 4l-7 7m0-6v6h6M4 20l7-7m0 6v-6H5',
 prevPart:'M15 5l-7 7 7 7',nextPart:'M9 5l7 7-7 7',
 assembly:'M4 3h16v18H4z M8 7h3v3H8z M15 7h2 M15 10h2 M8 14h3v3H8z M15 14h2 M15 17h2',
 qc:'M4 5l8-3 8 3v6q0 7-8 11Q4 18 4 11Z M8 11l3 3 5-6',
 verify:'M3 7h17l-4-4 M21 17H4l4 4 M20 7l-4 4 M4 17l4-4',
 export:'M12 3v12m-5-5 5 5 5-5 M4 15v5h16v-5',
 theme:'M19 15A8 8 0 0 1 9 4a8.6 8.6 0 1 0 10 11Z',
 zoom:'M4 12h16 M12 4v16',unzoom:'M4 12h16',
 fit:'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5',
 layers:'M2 7l10-5 10 5-10 5Z M2 12l10 5 10-5 M2 17l10 5 10-5',
 rotate:'M4 10a8 8 0 1 1 2 8 M4 4v6h6',
 find:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M15 15l6 6',
 close:'M5 5l14 14M19 5 5 19',groups:'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
 setup:'M3 7h6m4 0h8M3 17h10m4 0h4 M9 4h4v6H9z M13 14h4v6h-4z',
 warn:'M12 3 2 20h20Z M12 9v4 M12 16v.5',check:'M4 12l5 5L20 6',
 board:'M4 4h16v16H4z M8 1v3m8-3v3M8 20v3m8-3v3M1 8h3m-3 8h3m16-8h3m-3 8h3 M9 9h6v6H9z'
}
const icon=k=>icons[k]?`<svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><path d="${icons[k]}"/></svg>`:''
const btn=(k,label=t(k),cls='',ic=k,title=t(k))=>`<button type="button" class="${cls}" data-act="${esc(k)}" title="${esc(title)}" aria-label="${esc(title)}">${icon(ic)}${esc(label)}</button>`
const sq=(k,on=false)=>btn(k,'','square '+(on?'on':''))
function select(id,options,current,title=''){return `<select id="${id}" aria-label="${esc(title||id)}" title="${esc(title)}">${options.map(([k,label])=>`<option value="${esc(k)}" ${String(k)===String(current)?'selected':''}>${esc(label)}</option>`).join('')}</select>`}
const brand=`<div class="brand row"><img src="data:image/png;base64,@@LOGO@@" alt=""><span>LAKI <b>iBOM</b></span><i class="version">v1.0.3</i></div>`
function read(key,d){try{return JSON.parse(localStorage.getItem('LAKI1:'+key))??d}catch{return d}}
function write(key,value){try{localStorage.setItem('LAKI1:'+key,JSON.stringify(value));return true}catch{return false}}
let tt
function toast(s){clearTimeout(tt);$('#toast').textContent=s;tt=setTimeout(()=>$('#toast').textContent='',4200)}
const prefix=D.hash+':'+D.mode,base=D.name.replace(/[\\/:*?"<>|]/g,'_')+'_'+D.hash.slice(0,8)
let stage=D.fixedStage||'',plan=engineer?new Map(read(prefix+'stages',D.parts.filter(p=>p.stage).map(p=>[p.r,p.stage]))):new Map(D.parts.map(p=>[p.r,p.stage]))
const phase=p=>plan.get(p.r)||'',active=p=>!p.skip&&!p.dnp&&(!stage||phase(p)===stage)
function planKey(){return JSON.stringify([stage,D.parts.filter(active).map(p=>p.r)])}
let serial='01',qc={},tab='assembly',selected=[],q='',filter='',which='',group=true
const key=()=>prefix+':'+planKey()+':'+serial
function reloadQC(){qc=read(key(),{})}
function persist(){if(!write(key(),qc))toast(t('storage'))}
reloadQC()
function getQC(r){return Object.hasOwn(qc,r)?qc[r]:{}}
function state(p){return p.skip?'excluded':p.dnp?'dnp':!active(p)?'later':getQC(p.r).status||'pending'}
const color={fail:'#ff716c',pass:'#6cf9ae',placed:'#76baff',excluded:'#8593a9',later:'#a4a8b8',dnp:'#f98573'}
let fileData={},scope='',aux='',smd=false,layerOpen=false,highlight='',angle=0
let mode=window.innerWidth>1420?'FB':'F'
let layers={silk:true,refs:true,bodies:true,pin:true}
const [left,topY,right,bottom]=D.bbox,W=right-left,H=bottom-topY,cx=(left+right)/2,cy=(topY+bottom)/2
const polar=p=>/^(?:U|D|Q|LED|IC|J)\d/i.test(p.r)
const duplicate=new Set(D.parts.map(p=>p.r)).size!==D.parts.length||D.parts.some(p=>!p.r||p.r.includes('?'))
const checks=()=>D.parts.filter(active).flatMap(p=>['m','l'].filter(k=>!p[k]).map(k=>[p.r,'blank',k==='m'?'MPN':'LCSC','—']))
const box=(x,y,w,h,r,fill,z='')=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${z}/>`
const tr=(a,x,y)=>`rotate(${-a} ${x} ${y})`
const line=pts=>'M'+pts.map(a=>a.join(' ')).join('L')
function label(x,y,a,size,text,side,fill='#d3ecdf',more=''){
 return `<text x="0" y="0" class="engrave" fill="${fill}" font-size="${size}" transform="translate(${x} ${y}) rotate(${-a}) scale(${side==='B'?-1:1} 1)" ${more}>${esc(text)}</text>`
}
function diagram(side,printing=false){
 const id=side+(printing?'print':''),back=side==='B',path=D.edges.map(p=>line(p)+'Z').join(' ')
 let view=`<defs><linearGradient id="pcb${id}" x2=".95" y2="1"><stop stop-color="#156450"/><stop offset=".54" stop-color="#0d503e"/><stop offset="1" stop-color="#0b392f"/></linearGradient><linearGradient id="gold${id}" x2=".3" y2="1"><stop stop-color="#ffe2a1"/><stop offset="1" stop-color="#cd9346"/></linearGradient></defs>
 <g transform="rotate(${angle} ${cx} ${cy}) ${back?'translate('+(2*cx)+' 0) scale(-1 1)':''}">
 <path d="${path}" fill="url(#pcb${id})" fill-rule="evenodd" stroke="#73b99e" stroke-width=".13"/>`
 if(layers.silk)for(let [s,k,...v] of D.silk){
  if(s!==side)continue
  if(k==='P')view+=`<path d="${line(v[0])}" stroke="#c6dfd5" stroke-width="${v[1]}" fill="${v[2]?'#d7e9dd':'none'}"/>`
  else {let [x,y,h,a,txt]=v;view+=label(x,y,a,h*1.23,txt,s,'#cae6d9')}
 }
 let overlay=''
 for(let p of D.parts){
  const front=p.s===side,st=state(p),sel=selected.includes(p.r),tint=sel?'#ffd876':color[st]
  const [x,y,w,h]=p.box,[bx,by,bw,bh]=p.body
  let g='',marks=''
  for(let [px,py,pw,ph,pa,rr,dw,dh,num,net,npth] of p.pads){
   if(!front&&!dw)continue
   const c=net&&net===highlight?'#ff8b38':npth?'#101b25':'url(#gold'+id+')'
   g+=box(px,py,pw,ph,rr,c,`transform="${tr(pa,px,py)}"`)
   if(dw)g+=box(px,py,dw,dh,Math.min(dw,dh)/2,'#0a141e',`stroke="#92af9e" stroke-width=".07" transform="${tr(pa,px,py)}"`)
   if(front&&num==='1'&&polar(p)&&layers.pin)marks+=`<circle cx="${px}" cy="${py}" r="${Math.max(.09,Math.min(.32,ph*.25,pw*.25))}" fill="#ff755f" stroke="#fff1d2" stroke-width=".065"/>`
  }
  if(!front){view+=g;continue}
  const angleTx=tr(p.a,bx,by)
  if(!p.skip&&!p.dnp&&layers.bodies){
   const fill=p.kind==='THT'?'#192d37':/^C\d/.test(p.r)?'#8b6744':'#202830'
   const body=box(bx,by,bw,bh,Math.min(.24,bh*.1),fill,`stroke="#afc7c9" stroke-width=".065" transform="${angleTx}"`)
   if(p.kind==='THT')g=body+g;else g+=body
  }
  const _r=p.a%180===0?0:p.a, height=Math.max(.56,Math.min(1.52,Math.max(bw,1.3)/(p.r.length*.72),Math.max(.65,bh*.62)))
  const text=layers.refs&&!p.skip?label(bx,by,_r,height,p.r,side,sel?'#ffe9a7':'#f1f8f6','stroke="none"'):''
  const halo=box(x,y,w+.54,h+.54,.31,tint||'none',`class="halo" pointer-events="all" transform="${tr(p.a,x,y)}" stroke="${tint||'none'}" stroke-width="${sel?.22:.13}" fill-opacity="${sel?.21:tint?.10:0}" ${['dnp','later'].includes(st)?'stroke-dasharray=".35 .2"':''}`)
  let content=`<g class="boardPart" data-ref="${esc(p.r)}"><title>${esc(p.r+' · '+p.v+' · '+p.m)}</title>${g}${marks}${halo}${text}</g>`
  if(sel)overlay+=content;else view+=content
 }
 return view+overlay+'</g>'
}
// Camera coordinates refer to the untransformed SVG viewBox, one camera per side.
const camera=()=>({z:1,x:0,y:0,goal:1,anchor:null,frame:null,last:0})
const cameras={F:camera(),B:camera()}
let activeSide='F'
function updateScale(){
 if(!mode.includes(activeSide))activeSide=mode[0]
 $('#scale').textContent=(mode==='FB'?activeSide+' ':'')+Math.round(cameras[activeSide].z*100)+'%'
}
function adjust(side){
 const rotated=angle%180!==0,w=rotated?H:W,h=rotated?W:H
 for(const el of $$('.view svg[data-side]')){
  const s=el.dataset.side
  if(side&&side!==s)continue
  const c=cameras[s],fw=w*1.14/c.z,fh=h*1.16/c.z
  el.setAttribute('viewBox',[cx-fw/2+c.x,cy-fh/2+c.y,fw,fh].join(' '))
  const out=$('#scale'+s)
  if(out)out.textContent=Math.round(100*c.z)+'%'
 }
 updateScale()
}
function stopZoom(side){
 const c=cameras[side]
 if(c.frame!==null)cancelAnimationFrame(c.frame)
 c.frame=null;c.goal=c.z;c.anchor=null
}
function activate(side){
 if(activeSide!==side)stopZoom(activeSide)
 activeSide=side
 $('#stagearea').dataset.active=side
 updateScale()
}
function fit(sides=activeSide){
 for(const s of sides){stopZoom(s);cameras[s]=camera()}
 adjust(sides.length===1?sides:undefined)
}
function tick(s,now){
 const c=cameras[s]
 c.frame=null
 const ms=Math.min(48,Math.max(1,now-c.last));c.last=now
 const distance=Math.log(c.goal/c.z)
 const next=Math.abs(distance)<.00015?c.goal:c.z*Math.exp(distance*(1-Math.exp(-ms/52)))
 // Keep the board coordinate under the pointer stationary through every frame.
 if(c.anchor){
  const k=1-c.z/next
  c.x+=(c.anchor.x-cx-c.x)*k
  c.y+=(c.anchor.y-cy-c.y)*k
 }
 c.z=next;adjust(s)
 if(c.z!==c.goal)c.frame=requestAnimationFrame(time=>tick(s,time))
}
function zoomBy(s,delta,el,event){
 if(!Number.isFinite(delta)||delta===0)return
 activate(s)
 const c=cameras[s]
 if((c.goal-c.z)*delta<0)c.goal=c.z
 let target=c.goal*Math.exp(delta)
 // Limit momentum from high-frequency wheel events without losing small movements.
 if(event?.type==='wheel')target=Math.max(c.z/1.216,Math.min(c.z*1.216,target))
 c.goal=Math.max(.55,Math.min(35,target))
 const matrix=el?.getScreenCTM()
 c.anchor=matrix&&event?new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse()):null
 if(c.frame===null&&c.goal!==c.z){
  c.last=performance.now()
  c.frame=requestAnimationFrame(time=>tick(s,time))
 }
}
function wheelDelta(e){
 const unit=e.deltaMode===1?24:e.deltaMode===2?120:1
 const rate=e.ctrlKey ? .0036 : .00072
 return Math.max(-.0864,Math.min(.0864,-e.deltaY*unit*rate))
}

function draw(){
 const area=$('#stagearea')
 if(!mode.includes(activeSide))activeSide=mode[0]
 area.dataset.active=activeSide
 area.className=mode==='FB'?'multi':''
 area.innerHTML=[...mode].map(s=>`<div class="view"><svg data-side="${s}" xmlns="http://www.w3.org/2000/svg" aria-label="${t(s==='F'?'front':'back')}">${diagram(s)}</svg><div class="corner">${t(s==='F'?'front':'back')} · <span id="scale${s}"></span></div></div>`).join('')
 adjust()
 for(let el of $$('.view svg[data-side]')){
  let drag=null
  const side=el.dataset.side
  el.addEventListener('wheel',e=>{
   e.preventDefault()
   if(!drag)zoomBy(side,wheelDelta(e),el,e)
  },{passive:false})
  el.onpointerdown=e=>{
   if(e.button!==0)return
   activate(side);stopZoom(side)
   drag=[e.clientX,e.clientY,cameras[side].x,cameras[side].y,e.target.closest('[data-ref]')?.dataset.ref];el.setPointerCapture(e.pointerId)
  }
  el.onpointermove=e=>{
   if(!drag)return
   let dx=e.clientX-drag[0],dy=e.clientY-drag[1],scale=el.getScreenCTM().a
   if(Math.hypot(dx,dy)>3){cameras[side].x=drag[2]-dx/scale;cameras[side].y=drag[3]-dy/scale;adjust(side)}
  }
  el.onpointerup=e=>{
   if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<=3){
    let ref=drag[4];drag=null
    if(ref){q=filter=which='';choose([ref],false,true)}else{selected=[];update()}
   }
   drag=null
  }
  el.onpointercancel=()=>drag=null
  el.ondblclick=e=>zoomBy(side,Math.log(1.25),el,e)
 }
}
function bar(){
 $('#viewbar').innerHTML=`<div class="toggle">${[['F','front'],['B','back'],['FB','both']].map(([s,k])=>btn('side'+s,t(k),mode===s?'on':'','',t(k))).join('')}</div><span class="grow"></span>${sq('unzoom')}<span id="scale" class="mono">100%</span>${sq('zoom')}${sq('fit')}${sq('rotate')}${sq('layers',layerOpen)}`
 $('#layersbox').innerHTML=layerOpen?`<div class="toolbox">${Object.keys(layers).map(k=>`<label><input type="checkbox" data-layer="${k}" ${layers[k]?'checked':''}>${t(k)}</label>`).join('')}${engineer?`<small>${t('net')}</small><br>${select('net',[['',t('none')],...[...new Set(D.parts.flatMap(p=>p.pads.map(x=>x[9])).filter(Boolean))].sort().map(v=>[v,v])],highlight,t('net'))}`:''}</div>`:''
}
function choose(refs,focus=false,fromMap=false){
 selected=refs;const p=getRef(refs[0]);if(!p)return
 if(!mode.includes(p.s))mode=p.s
 activate(p.s);stopZoom(p.s)
 if(focus&&refs.length===1){
  const [x,y,w,h]=p.box
  const cam=cameras[p.s]
  cam.z=cam.goal=Math.max(1,Math.min(10,Math.min(W,H)/(Math.max(w,h)*3.9)))
  let dx=(x-cx)*(p.s==='B'?-1:1),dy=y-cy
  for(let n=0;n<angle;n+=90)[dx,dy]=[-dy,dx]
  cam.x=dx;cam.y=dy
 }else if(!fromMap&&refs.length>1)fit()
 if(fromMap){$('#search').value='';$('#filter').value='';$('#which').value=''}
 update()
 if(!wideCard)$('#rows .chosen')?.scrollIntoView?.({block:'nearest'})
}

let shown=[]
function rows(){
 let scroll=$('#rows').scrollTop
 let arr=D.parts.filter(p=>(!which||p.s===which)&&(!filter||(filter==='parts'?active(p):state(p)===filter))&&(!q||[p.r,p.v,p.fp,p.m,p.maker,p.l].join(' ').toLowerCase().includes(q.toLowerCase())))
 if(!filter&&!q)arr.sort((a,b)=>Number(!active(a))-Number(!active(b)))
 shown=group&&tab!=='qc'?grouped(arr,p=>groupKey(p)+'|'+phase(p)):arr.map(p=>[p])
 $('#rows').innerHTML=`<table><thead><tr><th>${t('ref')}</th><th>${t('value')} / ${t('footprint')}</th><th class="part-code">MPN / LCSC</th><th class="center side-col">${t('side')}</th><th class="center qty-col">${group&&tab!=='qc'?t('qty'):t('state')}</th></tr></thead><tbody>${shown.map((g,i)=>{
 let p=g[0],chosen=g.some(v=>selected.includes(v.r)),st=state(p)
 let range=g.length>1&&g.every((v,j)=>v.r.replace(/\d+$/,'')===p.r.replace(/\d+$/,'')&&Number(v.r.match(/\d+$/)?.[0])===Number(p.r.match(/\d+$/)?.[0])+j)
 let desc=g.length===1?p.r:range?p.r+'–'+g[g.length-1].r:p.r+' +'+(g.length-1)
 return `<tr tabindex="0" data-i="${i}" data-ref="${esc(p.r)}" class="${chosen?'chosen':''}" title="${esc(g.map(x=>x.r).join(', ')+' · '+p.m)}"><td class="ref">${esc(desc)}${!active(p)?'<small>'+t(st)+'</small>':''}</td><td>${esc(p.v)}${active(p)&&(!p.l||!p.m)?' <span class="warn" title="'+t('blank')+' MPN / LCSC">△</span>':''}<small>${esc(p.fp||p.kind)}</small><small class="fold-code">${esc([p.m,p.l].filter(Boolean).join(' · '))}</small></td><td class="part-code">${esc(p.m)||'—'}<small>${esc(p.l)||'—'}</small></td><td class="center"><span class="side ${p.s}">${p.s==='B'?t('back'):t('front')}</span></td><td class="center">${group&&tab!=='qc'?g.length:`<span class="stateDot ${st}" title="${t(st)}"></span>`}</td></tr>`
 }).join('')}</tbody></table>${shown.length?'':'<p class="small center" style="padding:24px">'+t('empty')+'</p>'}`
 $('#rows').scrollTop=scroll
}
let wideCard=false
const bomWidth=()=>Math.min(67,Math.max(29,Number(read('bomWidth',42))||42))
function bindSplit(){
 const handle=$('#bomSplit'),parent=$('main')
 if(!handle?.setAttribute||!parent?.style)return
 function resize(n,save=true){
  const next=+Math.max(29,Math.min(67,n)).toFixed(2)
  parent.style.setProperty('--bomWidth',next+'%')
  handle.setAttribute('aria-valuenow',String(Math.round(next)))
  if(save)write('bomWidth',next)
  return next
 }
 let width=resize(bomWidth(),false),drag
 handle.onpointerdown=e=>{
  if(e.button!==0)return
  const area=parent.getBoundingClientRect()
  const css=getComputedStyle(parent)
  const w=area.width-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight)
  if(!w)return
  drag={id:e.pointerId,x:e.clientX,from:100*$('aside').getBoundingClientRect().width/w,w}
  handle.setPointerCapture(e.pointerId)
  handle.classList.add('dragging')
  e.preventDefault()
 }
 handle.onpointermove=e=>{
  if(drag&&drag.id===e.pointerId)width=resize(drag.from-100*(e.clientX-drag.x)/drag.w,false)
 }
 handle.onpointerup=handle.onlostpointercapture=handle.onpointercancel=e=>{
  if(!drag||drag.id!==e.pointerId)return
  handle.classList.remove('dragging')
  drag=null;resize(width)
 }
 handle.ondblclick=()=>{width=resize(42)}
 handle.onkeydown=e=>{
  const by=e.shiftKey?5:1
  const next={ArrowLeft:width+by,ArrowRight:width-by,Home:29,End:67,Enter:42}[e.key]
  if(next!==undefined){e.preventDefault();width=resize(next)}
 }
}
function field(key,val,cls=''){
 return `<div class="part-field ${cls}"><span>${esc(key)}</span><strong>${val||'—'}</strong></div>`
}
function catalog(p,link=true){
 return /^C\d+$/.test(p.l)&&link?`<a href="https://www.lcsc.com/product-detail/${p.l}.html" target="_blank" rel="noopener noreferrer">${esc(p.l)} ↗</a>`:esc(p.l)
}
function footprintView(p){
 // Same coordinate convention as the board, mirrored for a bottom-side operator.
 const [x,y,w,h]=p.box,[bx,by,bw,bh]=p.body
 const a=p.a*Math.PI/180,cos=Math.abs(Math.cos(a)),sin=Math.abs(Math.sin(a))
 const W=w*cos+h*sin,H=h*cos+w*sin,m=Math.max(W,H)*.1
 const top=p.s==='F',mirror=top?'':`translate(${2*x} 0) scale(-1 1)`
 const body=p.skip?'':box(bx,by,bw,bh,Math.min(.2,bh*.1),'#162a35',`stroke="#a0b7bc" stroke-width="1.25" vector-effect="non-scaling-stroke" transform="${tr(p.a,bx,by)}"`)
 const pads=p.pads.map(([px,py,pw,ph,pa,rr,dw,dh,num,net,npth])=>{
  const first=num==='1'&&polar(p)
  const shape=box(px,py,pw,ph,rr,npth?'#0c1820':first?'#ff986e':'#f8ce86',`transform="${tr(pa,px,py)}" stroke="${first?'#ffe9d0':'#b29d7e'}" stroke-width="0.85" vector-effect="non-scaling-stroke"`)
  const hole=dw?box(px,py,dw,dh,Math.min(dw,dh)/2,'#0c1820',`transform="${tr(pa,px,py)}"`):''
  const fs=Math.min(Math.min(pw,ph)*.58,Math.min(pw,ph)*1.1/Math.max(1,num.length))
  const number=num&&!npth&&p.pads.length<=120?label(px,py,0,fs,num,p.s,dw?'#f4fcff':'#382711'):''
  return `<g><title>${esc([num,net].filter(Boolean).join(' · '))}</title>${shape}${hole}${number}</g>`
 }).join('')
 return `<svg class="footprintView" role="img" aria-label="${esc(p.r+' · '+p.fp)}" viewBox="${x-W/2-m} ${y-H/2-m} ${W+2*m} ${H+2*m}" xmlns="http://www.w3.org/2000/svg"><g transform="${mirror}">${body}${pads}</g></svg>`
}
function stepPart(direction){
 const p=getRef(selected[0]);if(!p)return
 let list=shown.flat().map(part=>part.r)
 if(!list.includes(p.r))list=D.parts.map(part=>part.r)
 const i=(list.indexOf(p.r)+direction+list.length)%list.length
 choose([list[i]],true)
}
function detail(){
 const p=getRef(selected[0]),el=$('#detail')
 if(!p)wideCard=false
 const aside=$('aside')
 aside.dataset.expanded=wideCard?'yes':'no'
 if(!p){el.innerHTML=tab==='qc'?`<small>${t('qcHint')}</small>`:'';return}
 const rec=getQC(p.r)
 const similar=D.parts.filter(v=>groupKey(v)===groupKey(p)&&phase(v)===phase(p))
 const side=t(p.s==='F'?'front':'back')
 const missing=k=>active(p)?`<span class="warn">${t('blank')}</span>`:'—'
 const refTitle=selected.length>1?esc(p.r)+' +'+(selected.length-1):esc(p.r)
 const status=active(p)?(tab==='qc'?t(state(p)):p.kind):t(state(p))
 const arrowBar=wideCard?`<div class="row wide-nav">${btn('shrink',t('backList'),'ghost','shrink',t('backList'))}<span class="grow"></span>${sq('prevPart')}${sq('nextPart')}${btn('deselect','','square ghost','close',t('close'))}</div>`:''
 const heading=`<div class="row part-title"><b>${refTitle}</b><strong class="grow">${esc(p.v)}</strong>${wideCard?'':btn('expand',t('expand'),'open-detail','expand',t('expand'))+btn('deselect','','square ghost','close',t('close'))}</div>`
 const facts=`<div class="part-tags"><span class="side ${p.s}">${side}</span><span>${p.a}°</span><span>${esc(status)}</span>${phase(p)?'<span>'+esc(phase(p))+'</span>':''}<span>${t('qty')} · ${similar.length}</span></div>`
 const summary=`<div class="part-fields">${field('MPN',esc(p.m)||missing('m'),'pn')}${field('LCSC',catalog(p)||missing('l'),'pn')}${field(t('maker'),esc(p.maker))}${field(t('footprint'),esc(p.fp))}</div>`
 const coords=`<div class="part-coords"><span>X&nbsp;${fmt(p.x)} ${t('unit')}</span><span>Y&nbsp;${fmt(p.y)} ${t('unit')}</span>${engineer&&/^https?:\/\//i.test(p.ds)?`<a target="_blank" rel="noopener noreferrer" href="${esc(p.ds)}">${t('openData')} ↗</a>`:''}</div>`
 const groupChips=similar.length>1?`<div class="ref-area"><small>${t('labels')} · ${similar.length}</small><div class="chips">${similar.map(v=>`<button data-one="${esc(v.r)}" class="${selected.includes(v.r)?'on':''}">${esc(v.r)}</button>`).join('')}</div></div>`:''
 const visual=wideCard?`<div class="pad-map">${footprintView(p)}<div class="pad-caption"><span>${esc(p.fp||p.r)}</span><span>${side} · ${p.pads.length} ${t('pads')}</span></div></div>`:''
 const qcTools=tab==='qc'&&active(p)?`<section class="qc-tools"><div class="status">${['pending','placed','pass','fail'].map(k=>btn('mark'+k,t(k),k+(state(p)===k?' on':''),'',t(k))).join('')}</div>
 <textarea id="note" rows="2" maxlength="3000" placeholder="${t('note')}">${esc(rec.note)}</textarea>
 <div class="row">${btn(rec.photo?'remove':'photo')}${rec.photo?`<a target="_blank" href="#" data-act="showPhoto"><img src="${esc(rec.photo)}" alt="QC"></a>`:''}</div></section>`:''
 el.innerHTML=arrowBar+heading+facts+visual+summary+coords+qcTools+groupChips
 el.scrollTop=0
}
function meter(){
 const parts=D.parts.filter(active),total=parts.length,count=k=>parts.filter(p=>state(p)===k).length
 const ok=count('pass'),fail=count('fail')
 $('#total').textContent=total
 $('#progress').innerHTML=`<div class="row spread small"><span>${tab==='qc'?esc(serial)+' · ':''}${t('pass')} <b class="accent">${ok} / ${total}</b></span><span class="${fail?'red':''}">${t('fail')} ${fail}</span></div><div id="meter">${['pass','fail','placed'].map(k=>`<div style="width:${100*count(k)/(total||1)}%;background:${color[k]}"></div>`).join('')}</div>`
 $('#foot').innerHTML=`<span class="row">${icon('board')} ${D.parts.length} ${t('labels').toLowerCase()} · ${total} ${t('parts')} · ${D.parts.filter(p=>p.skip).length} ${t('excluded')}</span><span class="grow"></span>${D.issues.length?'<span class="warn">'+t('approx')+' · '+D.issues.join(', ')+'</span>':''}<span class="row warn" data-act="verify" style="cursor:pointer">${checks().length||duplicate?icon('warn')+' '+t('review')+' · '+(checks().length+Number(duplicate)):''}</span><span class="hideS mono">${esc(D.hash)}</span>`
}
function update(){bar();draw();rows();detail();meter()}
function render(){
 document.documentElement.lang=['ru','en','zh-Hans'][lang]
 document.title='LAKI iBOM · '+D.name+' · '+t(engineer?'eng':'factory')
 const stages=[...new Set([...plan.values()].filter(Boolean))]
 $('#root').innerHTML=`<header>${brand}<div class="project"><strong class="ell" style="display:block">${esc(D.name)}${D.rev?' · '+esc(D.rev):''}</strong><div class="small ell">${t(engineer?'eng':'factory')} · KiCad ${esc(D.version)}</div></div>
 <div class="grow hideM"></div><nav>${btn('assembly',t('assembly'),tab==='assembly'?'on':'')}${btn('qc',t('qc'),tab==='qc'?'on':'')}${btn('verify')}</nav><div class="grow"></div>
 <div class="tool">${sq('theme')}${select('language',[[0,'RU'],[1,'EN'],[2,'中文']],lang,'Русский / English / 简体中文')}${btn('export',t('export'),'primary')}</div></header>
 <main style="--bomWidth:${bomWidth()}%"><section class="viewport"><div class="row" id="viewbar"></div><div id="layersbox"></div><div id="stagearea"></div><div class="bottominfo row"><span>${fmt(W)} × ${fmt(H)} ${t('unit')}</span><span class="ell">${esc(stage||t('full'))}</span><span>${angle}°</span></div></section>
 <div id="bomSplit" role="separator" aria-controls="bomPanel" aria-orientation="vertical" aria-valuemin="29" aria-valuemax="67" aria-valuenow="${Math.round(bomWidth())}" title="${t('divider')}" aria-label="${t('divider')}" tabindex="0"></div>
 <aside id="bomPanel"><div class="summary"><div><h2>${t(tab==='qc'?'qc':'items')} <span class="n" id="total"></span></h2><div class="small" style="margin-top:5px">${tab==='qc'?btn('serial',esc(serial),'','setup',t('serial')):esc(stage||t('full'))}</div></div><div id="progress" style="min-width:45%"></div></div>
 <div class="search">${icon('find')}<input type="search" id="search" placeholder="${t('find')}" value="${esc(q)}" autocomplete="off" spellcheck="false"></div>
 <div class="filters">${select('which',[['',t('allSides')],['F',t('front')],['B',t('back')]],which,t('side'))}${select('filter',['','parts','pending','placed','pass','fail','dnp','later','excluded'].map(k=>[k,t(k||'all')]),filter,t('filter'))}
 ${engineer&&stages.length?select('stage',[['',t('full')],...stages.map(s=>[s,s])],stage,t('stage')):''}
 <span class="grow"></span>${tab==='qc'?btn('importQC','QC ↓','','',t('importQC')):sq('groups',group)}${engineer?btn('setup','','square','setup',t('setup')):''}</div>
 <div class="list" id="rows"></div><div id="detail"></div></aside></main><footer class="foot" id="foot"></footer>`
 bindSplit();update()
}
const modal=$('#modal')
function dialog(title,html,wide=false){
 modal.className=wide?'wide':''
 modal.innerHTML=`<div class="dhead row spread"><h2>${esc(title)}</h2>${sq('close')}</div><div class="dbody">${html}<p class="warn" id="message"></p></div>`
 if(!modal.open)modal.showModal()
}
const filetag=()=>base+(stage?'_'+stage.replace(/[\\/:*?"<>|]/g,'_'):'')
function exportsUI(){
 dialog(t('export'),`${engineer?'<p class="small">'+t('outputDir')+'</p>':''}<p>${t('exportTip')}</p>
 <section><h3>${esc(D.name)} · ${esc(stage||t('full'))} · ${D.parts.filter(active).length} ${t('parts')}</h3>
 <div class="flex">${engineer?btn('pack',t('pack')+'  ZIP','primary','export')+btn('factoryHTML'):''}${btn('print')}</div>
 ${engineer?'<p>'+t('safe')+'</p>':''}</section>
 <div class="flex">${btn('xlsx','BOM · XLSX')}${btn('bom','BOM · CSV')}${btn('pos','POS · CSV')}${btn('dnpFile','DNP · CSV')}${btn('snap',t('snapshot')+' · JSON')}</div>
 <section><h3>${t('qc')} · ${esc(serial)}</h3><div class="flex">${btn('qcFile',t('exportQC')+' · JSON')}${btn('qcCSV','QC · CSV')}${btn('importQC')}</div></section>
 <p>${t('mask')}</p>${checks().length?`<span class="warn">${t('review')} · ${checks().map(a=>esc(a[0]+' '+a[2])).join(', ')}</span>`:''}`)
}
function revision(){
 const keys=['r','v','fp','m','l','maker','a','s','x','y','kind','skip','noPos','dnp']
 return {app:'LAKI-rev1',hash:D.hash,name:D.name,parts:D.parts.map(p=>({...Object.fromEntries(keys.map(k=>[k,p[k]])),stage:phase(p)}))}
}
function sendFile(action){
 if(duplicate&&['pack','factoryHTML','bom','pos','xlsx','dnpFile'].includes(action))throw Error('ref')
 const f=filetag(),parts=D.parts.filter(active),bom=bomRows(parts),pos=positions(parts),dn=bomRows(D.parts.filter(p=>!active(p)&&!p.skip))
 dn[0].push('Reason');for(let r of dn.slice(1))r.push(getRef(r[0].split(', ')[0]).dnp?'DNP':'Other stage')
 const report=[['Designator','Serial','Status','Comment','Build'],...parts.map(p=>[p.r,serial,state(p),getQC(p.r).note||'',D.hash])]
 const adds=(ending,content)=>download(f+'_'+ending,content)
 if(action==='bom')adds('BOM.csv',csv(bom))
 if(action==='xlsx')adds('BOM.xlsx',xlsx(bom))
 if(action==='pos')adds('POS.csv',csv(pos))
 if(action==='dnpFile')adds('DNP.csv',csv(dn))
 if(action==='snap')adds('Revision.json',JSON.stringify(revision()))
 if(action==='qcCSV')adds('QC.csv',csv(report))
 if(action==='qcFile')adds('QC.json',JSON.stringify({app:'LAKI-QC1',hash:D.hash,plan:planKey(),serial,qc}))
 if(action==='factoryHTML'&&engineer)download(f+'_Factory.html',publicHTML(),'text/html;charset=utf-8')
 if(action==='pack'&&engineer)adds('Assembly.zip',zip({[f+'_Factory.html']:publicHTML(),[f+'_BOM.xlsx']:xlsx(bom),[f+'_BOM.csv']:csv(bom),[f+'_POS.csv']:csv(pos),[f+'_DNP.csv']:csv(dn),'README.txt':'LAKI iBOM 1.0.3 / '+D.hash+'\nAssembly review · 装配核对\nStage / 阶段: '+(stage||'All / 全部')+'\nPOS: mm, KiCad origin, +X right, +Y up, CCW. Check machine offsets and polarity.\n坐标单位为毫米，KiCad 原点，X 向右，Y 向上，逆时针旋转。请确认机台偏移和元件极性。\nBOM excludes DNP and other stages. POS also excludes footprints with position export disabled.\nBOM 不含不贴装及其他阶段元件。坐标文件还排除了禁止导出坐标的封装。\n'+checks().map(r=>r[0]+' – missing / 缺少 '+r[2]).join('\n')}))
}
function showCompare(){
 let origin=aux?D.origin:[0,0]
 const field=k=>({m:'MPN',l:'LCSC',s:t('side'),x:'X',y:'Y',a:t('angle'),fp:t('footprint'),v:t('value'),noPos:'POS',skip:'BOM'}[k]||t(k))
 let results=[],loaded=Object.keys(fileData)
 for(let type of loaded)for(let a of compare(type,fileData[type].rows,D.parts,type==='rev'?'':scope,origin,smd))results.push([type,...a])
 let audit=checks().map(a=>['PCB',...a]);results.push(...audit)
 dialog(t('verify'),`<p>${t('verifyTip')} ${t('tolerance')}</p>
 <div class="flex">${btn('inBOM','BOM · CSV / XLSX')}${btn('inPOS','POS · CSV / XLSX')}${btn('inREV',t('baseline')+' · JSON')}${btn('clear')}</div>
 <div class="flex">${select('scope',[['',t('allSides')],['F',t('front')],['B',t('back')]],scope,t('sideScope'))}${select('origin',[['',t('abs')],['aux',t('aux')]],aux,t('origin'))}<label><input id="smd" type="checkbox" ${smd?'checked':''}> ${t('posScope')}</label></div>
 <section><b>${esc(stage||t('full'))}</b> · ${loaded.length?loaded.map(k=>esc(fileData[k].name)+' ('+fileData[k].rows.length+')').join(' · '):t('noInput')}<p>${t('bothFiles')}</p></section>
 ${duplicate?'<b class="red">'+t('badRef')+'</b>':''}
 ${loaded.length&&results.length===audit.length?'<p class="accent">'+t('ok')+'</p>':''}
 ${results.length?`<h3>${t('review')} · ${results.length}</h3><div class="list"><table><thead><tr>${['',t('ref'),t('check'),t('design'),t('file')].map(k=>'<th>'+esc(k)+'</th>').join('')}</tr></thead><tbody>${results.map(([type,r,k,v,z])=>`<tr data-review="${esc(r)}" style="cursor:pointer"><td>${type.toUpperCase()}</td><td class="ref">${esc(r)}</td><td class="warn">${esc(field(k))}</td><td>${esc(v)}</td><td>${esc(z)}</td></tr>`).join('')}</tbody></table></div>`:''}`,true)
}
function showSetup(){
 const lines=grouped(D.parts.filter(p=>phase(p)),p=>phase(p)).map(g=>phase(g[0])+' = '+g.map(p=>p.r).join(' ')).join('\n')
 dialog(t('setup'),`<p>${t('stageTip')}</p><textarea id="phases" class="mono" rows="8" placeholder="Stage 1 = U2 C5 R19&#10;Stage 2 = K1 D2 Q1">${esc(lines)}</textarea><div class="flex">${btn('saveStages',t('save'),'primary','check',t('save'))}</div>`)
}
function setStages(){
 const m=new Map()
 for(let s of $('#phases').value.split('\n').filter(a=>a.trim())){
  let [n,rs,...rest]=s.split('=').map(x=>x.trim())
  if(!n||!rs||rest.length||n.length>50)throw Error('ref')
  for(let r of rs.split(/[,;\s]+/)){let p=getRef(r);if(!p||m.has(r))throw Error('ref');m.set(r,n)}
 }
 plan=m;stage='';selected=[];reloadQC();if(!write(prefix+'stages',[...m]))toast(t('storage'));modal.close();render()
}

function load(kind){
 const input=document.createElement('input');input.type='file';input.accept=kind==='photo'?'image/jpeg,image/png,image/webp':['rev','qc'].includes(kind)?'.json':'.csv,.xlsx,.txt,.pos'
 input.onchange=async()=>{
  const file=input.files[0];if(!file)return
  try{
   if(file.size>35e6||!file.size)throw Error('size')
   if(kind==='photo'){
    if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('image')
    const img=await createImageBitmap(file),size=Math.min(1,1280/Math.max(img.width,img.height)),can=document.createElement('canvas')
    can.width=Math.round(img.width*size);can.height=Math.round(img.height*size);can.getContext('2d').drawImage(img,0,0,can.width,can.height);img.close()
    record('photo',can.toDataURL('image/jpeg',.78));return
   }
   if(kind==='qc'){
    const o=JSON.parse(await file.text())
    if(o.app!=='LAKI-QC1'||o.hash!==D.hash||o.plan!==planKey()||typeof o.serial!=='string'||!o.serial||!o.qc||typeof o.qc!=='object')throw Error('QC')
    for(let [r,rec] of Object.entries(o.qc)){
     if(!getRef(r)||!active(getRef(r))||!['pending','placed','pass','fail'].includes(rec.status||'pending')||(rec.photo&&!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(rec.photo))||(rec.note&&typeof rec.note!=='string'))throw Error('QC')
    }
    if(!confirm(o.serial+' · '+t('confirmQC')))return
    serial=o.serial;qc=o.qc;persist();modal.close();tab='qc';selected=[];render();return
   }
   let data
   if(kind==='rev'){
    const o=JSON.parse(await file.text())
    if(o.app!=='LAKI-rev1'||!Array.isArray(o.parts)||!o.parts.every(p=>typeof p.r==='string'))throw Error('rev')
    data=o.parts
   }else data=tabular(/\.xlsx$/i.test(file.name)?await readXlsx(await file.arrayBuffer()):parseCSV(await file.text()),kind)
   fileData[kind]={rows:data,name:file.name};showCompare()
  }catch(e){if(fileData[kind]){delete fileData[kind];showCompare()}errorMsg(e)}
 }
 input.click()
}
function errorMsg(e){
 let msg=e.message==='ref'?t('badRef'):t('badFile')
 if(modal.open)$('#message').textContent=msg;else toast(msg)
}
function record(k,v){
 const r=selected[0];if(!r||!active(getRef(r)))return
 Object.defineProperty(qc,r,{value:{...getQC(r),[k]:v},enumerable:true,configurable:true,writable:true})
 persist()
 if(k!=='note')update()
}
function printPage(){
 modal.close()
 const out=document.createElement('div');out.className='printOnly'
 const old=[angle,selected,highlight,layers];angle=0;selected=[];highlight='';layers={...layers,refs:true}
 out.innerHTML=['F','B'].map(s=>`<div class="sheet"><h2>${esc(D.name)} · ${t(s==='F'?'front':'back')} · ${esc(stage||t('full'))} · ${D.hash}</h2><svg viewBox="${left-2} ${topY-2} ${W+4} ${H+4}">${diagram(s,true)}</svg></div>`).join('')+`<h2>${esc(D.name)} · ${t('qc')} · ${esc(serial)} · ${D.hash}</h2><table><thead><tr>${[t('ref'),t('value'),'MPN','LCSC',t('side'),t('state'),t('note')].map(v=>'<th>'+v+'</th>').join('')}</tr></thead><tbody>${D.parts.filter(p=>!p.skip).map(p=>'<tr>'+[p.r,p.v,p.m,p.l,p.s,t(state(p)),getQC(p.r).note||''].map(s=>'<td>'+esc(s)+'</td>').join('')+'</tr>').join('')}</tbody></table>`
 ;[angle,selected,highlight,layers]=old
 document.body.append(out);window.addEventListener('afterprint',()=>out.remove(),{once:true});window.print()
}
function action(k){
 if(k.startsWith('side')){mode=k.slice(4);if(!mode.includes(activeSide))activate(mode[0]);if(selected.length&&!mode.includes(getRef(selected[0]).s))selected=[];update();return}
 if(k.startsWith('mark')){record('status',k.slice(4));return}
 switch(k){
 case 'close':modal.close();break
 case 'assembly':case 'qc':tab=k;selected=selected.slice(0,1);filter='';render();break
 case 'verify':showCompare();break
 case 'theme':write('theme',document.documentElement.classList.toggle('light'));break
 case 'export':exportsUI();break
 case 'groups':group=!group;render();break
 case 'zoom':zoomBy(activeSide,Math.log(1.12));break
 case 'unzoom':zoomBy(activeSide,-Math.log(1.12));break
 case 'fit':fit();break
 case 'rotate':angle=(angle+90)%360;fit('FB');render();break
 case 'layers':layerOpen=!layerOpen;bar();adjust();break
 case 'expand':wideCard=true;detail();break
 case 'shrink':wideCard=false;detail();$('#rows .chosen')?.scrollIntoView?.({block:'nearest'});break
 case 'prevPart':stepPart(-1);break
 case 'nextPart':stepPart(1);break
 case 'deselect':wideCard=false;selected=[];update();break
 case 'inBOM':load('bom');break
 case 'inPOS':load('pos');break
 case 'inREV':load('rev');break
 case 'clear':fileData={};showCompare();break
 case 'importQC':load('qc');break
 case 'photo':load('photo');break
 case 'remove':record('photo','');break
 case 'showPhoto':dialog(selected[0],`<img src="${esc(getQC(selected[0]).photo)}" style="width:100%">`,true);break
 case 'setup':showSetup();break
 case 'saveStages':setStages();break
 case 'serial':dialog(t('serial'),`<input id="serialNo" maxlength="60" value="${esc(serial)}"> ${btn('switch')}<p>${t('qcHint')}</p>`);break
 case 'switch':serial=$('#serialNo').value.trim()||'01';reloadQC();modal.close();render();break
 case 'print':printPage();break
 default:sendFile(k)
 }
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-act],[data-one],[data-i],[data-review]')
 if(!target){if(layerOpen&&!e.target.closest('#layersbox')){layerOpen=false;bar();adjust()}return}
 const a=target.dataset
 try{
  if(a.act){e.preventDefault();action(a.act)}
  else if(a.one)choose([a.one],true)
  else if(a.i!==undefined)choose(shown[+a.i].map(p=>p.r),true)
  else if(a.review&&getRef(a.review)){modal.close();q=filter=which='';choose([a.review],true,true)}
 }catch(e){errorMsg(e);console.error(e)}
})
document.addEventListener('input',e=>{
 if(e.target.id==='search'){q=e.target.value;rows();$('#rows').scrollTop=0}
 if(e.target.id==='note')record('note',e.target.value)
})
document.addEventListener('change',e=>{
 let v=e.target.value
 switch(e.target.id){
 case 'language':lang=+v;render();break
 case 'which':which=v;if(v){mode=v;activate(v)}update();break
 case 'filter':filter=v;rows();break
 case 'net':highlight=v;update();break
 case 'stage':stage=v;selected=[];filter='';reloadQC();render();break
 case 'scope':scope=v;showCompare();break
 case 'origin':aux=v;showCompare();break
 case 'smd':smd=e.target.checked;showCompare();break
 default:if(e.target.dataset.layer){layers[e.target.dataset.layer]=e.target.checked;draw()}
 }
})
document.addEventListener('keydown',e=>{
 if(modal.open)return
 if(wideCard&&e.key==='Escape'){e.preventDefault();action('shrink');return}
 if(wideCard&&!e.target.matches('input, textarea, select, [role=separator]')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();stepPart(e.key==='ArrowLeft'?-1:1);return
 }
 if(e.key==='Escape'){selected=[];layerOpen=false;q='';$('#search').value='';fit();update();return}
 if(e.key==='Enter'&&e.target.id==='search'&&shown.length){choose(shown[0].map(p=>p.r),true);return}
 if(e.target.matches('input, textarea, select, button')||e.ctrlKey||e.altKey||e.metaKey)return
 if(e.key==='Enter'&&e.target.hasAttribute('data-i'))e.target.click()
 if(e.key==='/'){e.preventDefault();if(wideCard)action('shrink');$('#search').focus()}
 if(e.key==='0')fit()
})
if(read('theme',false))document.documentElement.classList.add('light')
render()
if(duplicate&&engineer)dialog(t('review'),'<p class="warn">'+t('noPackage')+'</p>')
