// Run from the repository root with Node 18+. Use only the bundled, generated Orbit example.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const html = fs.readFileSync(process.argv[2], 'utf8')
const model = JSON.parse(html.split('id="boardData">')[1].split('</script>')[0])
assert.equal(model.name,'Orbit')
assert.equal(model.parts.length,34)
assert(!('tracks' in model || 'vias' in model))
const elements = {}, events = {}, store = new Map()
const $ = s => elements[s] ??= {
  textContent:'', innerHTML:'', dataset:{}, scrollTop:0, value:'',
  style:{setProperty(k,v){this[k]=v}},setAttribute(k,v){this[k]=v},
  classList:{add(){},remove(){},toggle(){}},scrollIntoView(){}
}
$('#boardData').textContent=JSON.stringify(model)
const document = {documentElement:{outerHTML:html},querySelector:$,querySelectorAll:()=>[],
  addEventListener(k,f){events[k]=f}}
const context = vm.createContext({document,window:{innerWidth:1720},TextEncoder,TextDecoder,
  localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}})
const run = s=>vm.runInContext(s,context)
run(html.split('<script>')[1].split('</script>')[0])
assert.equal(run('D.parts.filter(active).length'),29)
assert.equal(run("state(getRef('R9'))"),'dnp')
assert.equal(run("state(getRef('H1'))"),'excluded')
assert(Math.abs(run('wheelDelta({deltaY:-100})')-.072)<1e-8)
assert.equal(run('wheelDelta({deltaY:500})'),-.0864)
for (const lang of [0,1,2]) {
  run('lang='+lang+';render()')
  assert($('#root').innerHTML.includes(['Монтаж','Assembly','装配'][lang]))
  run("choose(['U1'],true);action('expand')")
  assert.equal($('aside').dataset.expanded,'yes')
  assert($('#detail').innerHTML.includes('DEMO-MCU-32'))
  assert.equal($('#detail').innerHTML.split('<title>').length-1,32)
  events.keydown({key:'Escape',preventDefault(){}})
  assert.equal($('aside').dataset.expanded,'no')
  assert.equal(run("getRef(selected[0]).r"),'U1')
}
run("action('qc');choose(['U2']);record('status','pass');record('note','Orbit private test')")
assert.equal(run("state(getRef('U2'))"),'pass')
assert(!run('publicHTML()').includes('Orbit private test'))
for (const [k,fn] of [['bom','bomRows'],['pos','positions']]){
  const errors = run(`compare('${k}',tabular(parseCSV(csv(${fn}(D.parts.filter(active)))),'${k}'),D.parts,'',[0,0],false)`)
  assert.equal(errors.length,0)
}
if(model.mode==='factory') assert(!model.parts.some(p=>p.ds||p.pads.some(a=>a[9])))
console.log('PASS',model.mode,'· selection, component inspector, languages, QC, BOM and POS')
if(process.argv.includes('--illustrate')) {
  assert.equal(model.mode,'engineer')
  run("lang=1;tab='assembly';qc={};selected=['C1','C2','C3','C4','C5','C6'];render()")
  const board = s=>run(`diagram('${s}')`)
  const make=(h,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${h}" viewBox="0 0 1200 ${h}">
  <style>text{font-family:Arial,sans-serif}.engrave,.mono{font-family:Consolas,'Liberation Mono',monospace}.engrave{text-anchor:middle;dominant-baseline:central;font-weight:bold}</style>
  <rect width="1200" height="${h}" rx="22" fill="#0b1621"/>
  <defs><pattern id="grid" width="15" height="15" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="0.8" fill="#2a3d4c"/></pattern></defs>
  <rect x="1" y="1" width="1198" height="${h-2}" rx="21" fill="url(#grid)" stroke="#243949"/>
  ${body}</svg>`
  const txt=(x,y,message,size=19,fill='#dae6ef',weight=500,extra='')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" ${extra}>${message}</text>`
  const chip=(x,y,w,label,col='#60e9c2',bg='#12372f')=>`<rect x="${x}" y="${y-24}" width="${w}" height="34" rx="8" fill="${bg}"/>${txt(x+w/2,y,label,18,col,700,'text-anchor="middle" class="mono"')}`
  const map=(s,x,y,scale)=>`<g transform="translate(${x} ${y}) scale(${scale}) translate(-100 -80)">${board(s)}</g>`
  const rule=(x,y,w)=>`<path d="M${x} ${y} h${w}" stroke="#2c3d4b"/>`
  const write=(n,s)=>fs.writeFileSync('docs/assets/'+n+'.svg',
    s.replaceAll('class="engrave"', 'class="engrave" text-anchor="middle" dominant-baseline="central"'))
  const mono='class="mono"'
  const mint='#5ae7be', gold='#ffdc8a', muted='#9fb5c7'
  write('two-sides',make(608,
    chip(43,54,78,'TOP')+txt(140,55,'Orbit',24,'white',700)+txt(215,54,'/   44 × 36 mm',18,muted)+
    chip(643,54,110,'BOTTOM','#cebaff','#30234b')+txt(772,54,'Mirrored for assembly',18,muted)+
    '<path d="M600 26V530" stroke="#30414f" stroke-dasharray="4 5"/>'+
    map('F',44,88,11.65)+map('B',644,88,11.65)+rule(44,535,1112)+
    chip(44,575,126,'C1 – C6',gold,'#483923')+txt(191,576,'100nF',22,'#f1f8fc',650,mono)+txt(303,575,'0805   ·   6 pcs',19,muted,500,mono)+
    chip(644,575,76,'R9','#ff9198','#472630')+txt(739,575,'Do not fit',20,'#ffc2bc',600)+txt(927,575,'4k7   ·   0805',19,muted,500,mono)))
  run("selected=['U1'];qc={};render()")
  // The footprint geometry and pad numbers come from the production viewer.
  const svg=run("footprintView(getRef('U1'))")
  const [x,y,w,h]=svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number)
  const scale=327/Math.max(w,h)
  const pads=svg.slice(svg.indexOf('<g '),-6).replace(/font-size="([0-9.]+)"/g,(_,n)=>'font-size="'+(Number(n)*1.25)+'"').replace(/stroke-width="([0-9.]+)" vector-effect="non-scaling-stroke"/g,(_,n)=>'stroke-width="'+Number(n)/scale+'"')
  write('inspector',make(532,
    txt(44,55,'U1',31,mint,700,mono)+txt(104,55,'Orbit MCU',28,'white',650)+chip(315,49,81,'TOP')+
    txt(44,97,'DEMO-MCU-32',21,muted,500,mono)+
    `<g transform="translate(${185} ${127}) scale(${scale}) translate(${-x} ${-y})">${pads}</g>`+
    txt(43,493,'LQFP-32_7x7mm',19,muted,500,mono)+txt(478,493,'32 pads',19,muted,500,mono)+
    '<rect x="629" y="26" width="544" height="480" rx="16" stroke="#294250" fill="#12212f"/>'+
    txt(663,75,'Inspection',26,'white',700)+txt(1138,75,'SN  01',18,muted,500,'text-anchor="end" class="mono"')+
    rule(663,104,475)+
    [['U1','Orbit MCU','Passed',mint,'#153e37'],['U2','Orbit ADC','Placed','#8fc1ff','#1d354f'],['U3','Orbit ADC','Pending',muted,'#263543'],['R9','4k7','DNP','#ff9198','#472630']].map(([r,v,state,c,bg],n)=>
        txt(663,154+n*65,r,20,'#e1eaf2',650,mono)+txt(746,154+n*65,v,20,'#d7e6ed')+chip(1011,152+n*65,127,state,c,bg)).join('')+
    rule(663,383,475)+txt(663,425,'X   122.00 mm',18,muted,500,mono)+txt(886,425,'Y   97.00 mm',18,muted,500,mono)+
    txt(663,468,'Orbit',19,mint,700)+txt(731,468,'/    Example inspection record',18,muted)))
}

