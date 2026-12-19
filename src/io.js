const enc=new TextEncoder,dec=new TextDecoder, toBytes=x=>typeof x==='string'?enc.encode(x):x
function download(filename,data,mime='application/octet-stream'){
 const url=URL.createObjectURL(new Blob([data],{type:mime})),a=document.createElement('a')
 a.download=filename;a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
}
function csv(rows){return '\uFEFF'+rows.map(row=>row.map(v=>{
 let s=String(v??'')
 if(/^[\t\r \n]*[=@+\-]/.test(s)&&!isFinite(Number(s)))s="'"+s
 return '"'+s.replaceAll('"','""')+'"'
}).join(',')).join('\r\n')+'\r\n'}
function parseCSV(s){
 s=s.replace(/^\uFEFF/,'').trim()
 const first=s.split(/\r?\n/)[0],sep=[',',';','\t'].sort((a,b)=>first.split(b).length-first.split(a).length)[0]
 let rows=[],row=[],cell='',quote=false
 for(let i=0;i<s.length;i++){
  const c=s[i]
  if(c==='"'){if(quote&&s[i+1]==='"'){cell+='"';i++}else quote=!quote}
  else if(!quote&&(c===sep||c==='\n'||c==='\r')){
   row.push(cell.trim());cell=''
   if(c!==sep){if(row.some(Boolean))rows.push(row);row=[];if(c==='\r'&&s[i+1]==='\n')i++}
  }else cell+=c
 }
 if(quote)throw Error('CSV')
 row.push(cell.trim());if(row.some(Boolean))rows.push(row)
 return rows
}
function joinBytes(arr){let out=new Uint8Array(arr.reduce((n,a)=>n+a.length,0)),off=0;for(let a of arr){out.set(a,off);off+=a.length}return out}
const crcTable=Array.from({length:256},(_,c)=>{for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c})
function zip(files){
 const lo=[],cd=[];let offset=0
 function header(...a){let t=[];for(let x of a)if(Array.isArray(x)){x=x[0];t.push(x,x>>>8,x>>>16,x>>>24)}else t.push(x,x>>>8);return Uint8Array.from(t)}
 for(let [name,v] of Object.entries(files)){
  let b=toBytes(v),n=enc.encode(name),c=-1
  for(let x of b)c=crcTable[(c^x)&255]^(c>>>8)
  const fields=[20,2048,0,0,33,[~c],[b.length],[b.length],n.length,0]
  let h=header([0x04034b50],...fields)
  lo.push(h,n,b);cd.push(header([0x02014b50],20,...fields,0,0,0,[0],[offset]),n);offset+=h.length+n.length+b.length
 }
 const ax=joinBytes(cd),count=cd.length/2
 return joinBytes([...lo,ax,header([0x06054b50],0,0,count,count,[ax.length],[offset],0)])
}
function xlsx(rows){
 let types='<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'
 const rel=(k,o)=>`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${k}" Target="${o}"/></Relationships>`
 const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
 let xml=`<worksheet xmlns="${ns}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${rows[0].map((c,i)=>`<col min="${i+1}" max="${i+1}" width="${[42,10,24,24,30,18,42,12,12,16][i]||18}" customWidth="1"/>`).join('')}</cols><sheetData>`
 xml+=rows.map((r,j)=>'<row r="'+(j+1)+'">'+r.map((v,i)=>{const a=String.fromCharCode(65+i)+(j+1);return typeof v==='number'?`<c r="${a}"><v>${v}</v></c>`:`<c r="${a}" t="inlineStr"><is><t>${esc(v)}</t></is></c>`}).join('')+'</row>').join('')
 xml+='</sheetData><autoFilter ref="A1:'+String.fromCharCode(64+rows[0].length)+rows.length+'"/></worksheet>'
 return zip({'[Content_Types].xml':types,'_rels/.rels':rel('officeDocument','xl/workbook.xml'),'xl/workbook.xml':`<workbook xmlns="${ns}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Assembly" sheetId="1" r:id="rId1"/></sheets></workbook>`,'xl/_rels/workbook.xml.rels':rel('worksheet','worksheets/sheet1.xml'),'xl/worksheets/sheet1.xml':xml})
}
async function readXlsx(buf){
 const u=new Uint8Array(buf),d=new DataView(buf),i16=i=>d.getUint16(i,true),i32=i=>d.getUint32(i,true)
 let i=u.length-22
 while(i>=0&&i32(i)!==0x06054b50)i--
 if(i<0||i16(i+10)>3000)throw Error('XLSX')
 let n=i16(i+10),c=i32(i+16),files=new Map()
 for(let j=0;j<n;j++){
  if(i32(c)!==0x02014b50)throw Error('ZIP')
  let name=dec.decode(u.slice(c+46,c+46+i16(c+28)))
  files.set(name,[i16(c+10),i32(c+20),i32(c+42),i32(c+24)])
  c+=46+i16(c+28)+i16(c+30)+i16(c+32)
 }
 async function xml(k){
  let [method,len,off,size]=files.get(k)
  if(size>24e6||![0,8].includes(method))throw Error('size')
  off+=30+i16(off+26)+i16(off+28);let bin=u.slice(off,off+len)
  if(method===8){
   let stream=new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate-raw')),chunks=[],total=0
   let reader=stream.getReader()
   for(;;){let x=await reader.read();if(x.done)break;total+=x.value.length;if(total>size){reader.cancel();throw Error('size')}chunks.push(x.value)}
   bin=joinBytes(chunks)
  }
  if(bin.length!==size)throw Error('size')
  const s=dec.decode(bin);if(/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('XML')
  const x=new DOMParser().parseFromString(s,'application/xml')
  if(x.querySelector('parsererror'))throw Error('XML')
  return x
 }
 let ss=files.has('xl/sharedStrings.xml')?Array.from((await xml('xl/sharedStrings.xml')).getElementsByTagNameNS('*','si'),e=>e.textContent):[]
 let sheet=(await xml('xl/workbook.xml')).getElementsByTagNameNS('*','sheet')[0]
 let id=sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||sheet.getAttribute('r:id')
 let target=Array.from((await xml('xl/_rels/workbook.xml.rels')).getElementsByTagNameNS('*','Relationship')).find(x=>x.getAttribute('Id')===id).getAttribute('Target')
 let ws=await xml(target.startsWith('/')?target.slice(1):'xl/'+target)
 return Array.from(ws.getElementsByTagNameNS('*','row'),r=>{
  let row=[]
  for(let cell of r.getElementsByTagNameNS('*','c')){
   let index=0
   for(let c of (cell.getAttribute('r')||'').replace(/[0-9]/g,''))index=index*26+c.charCodeAt(0)-64
   if(index>16384)throw Error('column')
   let value=cell.getElementsByTagNameNS('*','v')[0]?.textContent??cell.textContent
   row[index?index-1:row.length]=String(cell.getAttribute('t')==='s'?ss[+value]??'':value).trim()
  }
  return row
 }).filter(r=>r.some(Boolean))
}
const aliases={r:['reference','ref','designator','references','refdes','referencedesignator','позиция','обозначение','位号','元件位号'],v:['comment','value','номинал','参数'],fp:['footprint','package','корпус','封装'],m:['mpn','partnumber','manufacturerpartnumber','mfrpart','pn','型号'],l:['lcsc','lcscpart','lcscpartnumber','jlcpcbpart','lcsc料号'],qty:['quantity','qty','qtyperpcb','count','колво','数量'],s:['layer','side','сторона','面','板面'],x:['midx','x','posx','centerx','midxmm','xmm'],y:['midy','y','posy','centery','midymm','ymm'],a:['rot','rotation','angle','rotationdeg','角度']}
function tabular(rows,type){
 let keys=[],start=rows.findIndex(row=>{
  keys=row.map(s=>Object.keys(aliases).find(k=>aliases[k].includes(s.toLowerCase().replace(/[\s._#()\-]/g,''))))
  return keys.includes('r')&&(type==='bom'?keys.some(k=>['m','v','fp','l'].includes(k)):['x','y','a','s'].every(k=>keys.includes(k)))
 })
 if(start<0)throw Error('header')
 let out=[]
 for(let a of rows.slice(start+1)){
  let row={}
  keys.forEach((k,i)=>{if(k)row[k]=a[i]??''})
  if(!row.r){if(Object.values(row).some(Boolean))throw Error('ref');continue}
  let refs=row.r.split(/[,;，、\s]+/).filter(Boolean)
  for(let r of refs)out.push({...row,r,n:refs.length})
 }
 if(!out.length)throw Error('empty')
 return out
}
function compare(type,rows,parts,side,origin,smd){
 let issues=[],found=new Set(),map=new Map(parts.map(p=>[p.r,p]))
 const add=(r,k,b='',a='')=>issues.push([r,k,String(b),String(a)])
 const expect=p=>active(p)&&(type!=='pos'||(!p.noPos&&(!smd||p.kind==='SMD')))
 const scoped=p=>!side||p.s===side
 const num=v=>{let s=String(v).replace(/(mm|°)$/i,'').trim().replace(',','.');return s===''?NaN:Number(s)}
 const tag=s=>String(s).trim().toUpperCase().replace(/\s/g,'')
 for(let z of rows){
  const r=z.r,p=map.get(r)
  if(side&&p&&!scoped(p))continue
  if(found.has(r))add(r,'duplicate')
  found.add(r)
  if(!p||type!=='rev'&&!expect(p)){add(r,type==='rev'?'removed':'extra');continue}
  for(let k of ['m','l','v','fp','s','dnp','skip','noPos','stage','maker','kind']){
   if(!(k in z))continue
   let v=z[k]
   if(k==='s')v=({TOP:'F',T:'F','F.CU':'F',BOTTOM:'B',BOT:'B','B.CU':'B','顶层':'F','底层':'B'})[tag(v)]||v
   if(k==='fp')v=String(v).split(':').pop()
   if(tag(v)!==tag(p[k]))add(r,k,p[k],z[k])
  }
  if(z.qty!=null&&+z.qty!==z.n)add(r,'qty',z.n,z.qty)
  if(type!=='bom'){
   const [x,y]=type==='rev'?[p.x,p.y]:[p.x-origin[0],origin[1]-p.y]
   for(let [k,u] of [['x',x],['y',y],['a',p.a]]){
    let delta=Math.abs(num(z[k])-u)
    if(k==='a')delta=Math.min(delta%360,360-delta%360)
    if(!Number.isFinite(delta)||delta>(k==='a'?.100001:.050001))add(r,k,+u.toFixed(5),z[k])
   }
  }
 }
 for(let p of parts)if(scoped(p)&&(type==='rev'||expect(p))&&!found.has(p.r))add(p.r,type==='rev'?'new':'missing')
 return issues
}
function publicHTML(){
 const copy=JSON.parse(JSON.stringify(D))
 copy.mode='factory';copy.origin=[0,0];copy.issues=copy.issues.filter(k=>k!=='zone')
 copy.fixedStage=stage;copy.plan=planKey()
 for(let p of copy.parts){p.ds='';p.pads.forEach(a=>a[9]='');p.stage=phase(p)}
 return '<!doctype html>\n'+original.replace(/(<script type="application\/json" id="boardData">)[\s\S]*?(<\/script>)/,(_,a,b)=>a+cspText(copy)+b)
}
function bomRows(parts){
 return [['Designator','Qty','Value','Manufacturer','MPN','LCSC Part #','Footprint','Side','Type','Stage'],...grouped(parts,p=>groupKey(p)+'|'+phase(p)).map(g=>{
 let p=g[0];return [g.map(c=>c.r).join(', '),g.length,p.v,p.maker,p.m,p.l,p.fp,p.s==='F'?'Top':'Bottom',p.kind,phase(p)]
 })]
}
function positions(parts){return [['Designator','Mid X','Mid Y','Layer','Rotation'],...parts.filter(p=>!p.noPos).map(p=>[p.r,p.x,-p.y,p.s==='F'?'Top':'Bottom',(p.a+360)%360])]}

