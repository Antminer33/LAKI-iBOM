"""LAKI iBOM 1.0.3. Read-only assembly snapshots for KiCad 11."""
import argparse, base64, hashlib, json, math, re, tempfile, webbrowser
from pathlib import Path

HERE = Path(__file__).resolve().parent
def parse(src):
    stack=[[]]
    for m in re.finditer(r'\(|\)|"(?:[^"\\]|\\.)*"|[^\s()"]+',src):
        t=m[0]
        if t=='(':
            stack[-1].append([])
            stack.append(stack[-1][-1])
        elif t==')':
            if len(stack)<2: raise ValueError('Unbalanced PCB syntax')
            stack.pop()
        else:
            if t.startswith('"'):
                t=re.sub(r'\\(["\\nrt])',lambda x:{'n':'\n','t':'\t','r':'\r'}.get(x[1],x[1]),t[1:-1])
            stack[-1].append(t)
    if len(stack)!=1 or len(stack[0])!=1 or stack[0][0][0]!='kicad_pcb':
        raise ValueError('Expected one complete KiCad PCB')
    return stack[0][0]

def kids(a,k=None):
    return (n for n in a if isinstance(n,list) and n and (k is None or n[0]==k))
def node(a,k):
    return next(kids(a,k),[])
def val(a,k,d=''):
    p=node(a,k)
    return p[1] if len(p)>1 else d
def point(a,k='at',d=(0,0)):
    p=node(a,k)
    return (float(p[1]),float(p[2])) if len(p)>2 else d
def pos(a):
    p=node(a,'at')
    return (*point(a),float(p[3]) if len(p)>3 and isinstance(p[3],str) else 0)
def rot(x,y,deg):
    t=math.radians(deg)
    return (x*math.cos(t)+y*math.sin(t),y*math.cos(t)-x*math.sin(t))
def rounded(x):
    return round(x,5)
def arc(a,b,c):
    x,y=a; u,v=b; s,t=c
    d=2*(x*(v-t)+u*(t-y)+s*(y-v))
    if abs(d)<1e-10: return [a,c]
    p=x*x+y*y; q=u*u+v*v; z=s*s+t*t
    cx=(p*(v-t)+q*(t-y)+z*(y-v))/d
    cy=(p*(s-u)+q*(x-s)+z*(u-x))/d
    start,via,end=[math.atan2(j-cy,i-cx) for i,j in (a,b,c)]
    delta=(end-start)%math.tau
    if (via-start)%math.tau>delta: delta-=math.tau
    r=math.hypot(x-cx,y-cy)
    n=max(8,min(1024,math.ceil(abs(delta)*max(16,math.sqrt(r/.01)))))
    return [a]+[(cx+r*math.cos(start+i*delta/n),cy+r*math.sin(start+i*delta/n)) for i in range(1,n)]+[c]
def path(g):
    kind=g[0].split('_')[-1]
    a,b=point(g,'start'),point(g,'end')
    if kind in ('line','segment'):return [a,b]
    if kind=='arc':return arc(a,point(g,'mid'),b)
    if kind=='rect':return [a,(b[0],a[1]),b,(a[0],b[1]),a]
    if kind=='circle':
        x,y=point(g,'center');r=math.dist((x,y),b)
        return [(x+math.cos(i*math.tau/180)*r,y+math.sin(i*math.tau/180)*r) for i in range(181)]
    if kind=='poly':
        pts=[tuple(map(float,p[1:3])) for p in kids(node(g,'pts'),'xy')]
        return pts+pts[:1]
    return []
def join_edges(chains):
    out=[]
    while chains:
        pts=chains.pop()
        while math.dist(pts[0],pts[-1])>.001:
            for i,c in enumerate(chains):
                if math.dist(c[0],pts[-1])<.001 or math.dist(c[-1],pts[-1])<.001:
                    chains.pop(i)
                    pts.extend((c if math.dist(c[0],pts[-1])<.001 else c[::-1])[1:])
                    break
            else: break
        out.append(pts)
    return out
def bounds(points):
    xs,ys=zip(*points)
    return [min(xs),min(ys),max(xs),max(ys)]
def clean(x):
    if isinstance(x,float):return rounded(x)
    if isinstance(x,(tuple,list)):return [clean(i) for i in x]
    if isinstance(x,dict):return {k:clean(v) for k,v in x.items()}
    return x
def natural(s):
    return [int(i) if i.isdigit() else i.lower() for i in re.split(r'(\d+)',s)]
def make_data(src,name):
    root=parse(src)
    nets={n[1]:n[2] for n in kids(root,'net') if len(n)>2}
    def net(g):
        v=val(g,'net')
        return nets.get(v,v)
    parts=[]; edges=[]; silk=[]; tracks=[]; vias=[]; unsupported=set()
    def graphic(g,world=lambda x,y:(x,y),angle=0):
        layer=val(g,'layer')
        if layer not in ('F.SilkS','B.SilkS','Edge.Cuts'):return
        if g[0] in ('gr_text','fp_text'):
            if g[0]=='fp_text' and g[1]!='user':return
            x,y,a=pos(g)
            size=point(node(node(g,'effects'),'font'),'size',(1,1))[1]
            silk.append([layer[0],'T',*world(x,y),size,a,g[1 if g[0]=='gr_text' else 2]])
            return
        pts=[world(*p) for p in path(g)]
        if not pts:
            if layer=='Edge.Cuts':unsupported.add('outline')
            return
        if layer=='Edge.Cuts':edges.append(pts)
        else:silk.append([layer[0],'P',pts,float(val(node(g,'stroke'),'width',.15)),val(g,'fill') in ('yes','solid')])
    for g in kids(root):
        if g[0].startswith('gr_'):graphic(g)
        elif g[0] in ('segment','arc'):
            tracks.append([val(g,'layer'),path(g),float(val(g,'width',.2)),net(g)])
        elif g[0]=='via':
            vias.append([*point(g),float(val(g,'size',.6)),float(val(g,'drill',.3)),net(g)])
        elif g[0]=='zone' and node(g,'filled_polygon'):unsupported.add('zone')
        elif g[0]=='footprint':
            props={p[1].lower().strip():p[2].strip() for p in kids(g,'property') if len(p)>2 and isinstance(p[2],str)}
            def prop(*keys):return next((props[k] for k in keys if props.get(k)),'')
            f=node(g,'transform')
            x,y,a=(*point(f,'translate'),float(val(f,'rotate',0))) if f else pos(g)
            sx,sy=point(f,'scale',(1,1))
            if (sx,sy)!=(1,1):unsupported.add('scale')
            def world(u,v):
                dx,dy=rot(u*sx,v*sy,a)
                return (x+dx,y+dy)
            side=val(g,'layer','F.Cu')[0]
            flags=node(g,'attr')[1:]
            r=prop('reference')
            p=dict(r=r,v=prop('value'),fp=g[1].split(':')[-1],x=x,y=y,a=a,s=side,
                   m=prop('mpn','part number','manufacturer part number','pn','mfr. part #'),
                   maker=prop('manufacturer','mfr','manufacturer name'),l=prop('lcsc','lcsc part #','lcsc part','lcsc code','jlcpcb part #'),
                   stage=prop('stage','assembly stage','этап','阶段'),ds=prop('datasheet'),
                   skip='exclude_from_bom' in flags,noPos='exclude_from_pos_files' in flags,
                   dnp='dnp' in flags or prop('dnp').lower() in ('true','yes','1','dnp','да') or prop('value').upper()=='DNP',
                   kind='SMD' if 'smd' in flags else 'THT' if 'through_hole' in flags else '—',pads=[])
            fab=[]; pts=[]
            for item in kids(g):
                if item[0].startswith('fp_'):
                    graphic(item,world,a)
                    if val(item,'layer')==side+'.Fab':fab+=path(item)
                if item[0]!='pad':continue
                u,v,pa=pos(item);w,h=point(item,'size')
                drill=node(item,'drill')
                holes=[float(z) for z in drill[1:] if isinstance(z,str) and z!='oval']
                if len(holes)<2:holes=(holes or [0])*2
                if item[3] not in ('rect','circle','roundrect','oval'):unsupported.add('pad')
                radius=min(w,h)*(.5 if item[3] in ('circle','oval') else float(val(item,'roundrect_rratio',0)))
                px,py=world(u,v)
                p['pads'].append([px,py,w,h,pa,radius,*holes[:2],item[1],net(item),item[2]=='np_thru_hole'])
                for i in (-1,1):
                    for j in (-1,1):
                        dx,dy=rot(i*w/2,j*h/2,pa-a)
                        pts.append((u+dx,v+dy))
            if not r:r=p['r']='?'
            box=bounds(pts+fab or [(-1,-1),(1,1)])
            bx,by,ex,ey=bounds(fab or pts or [(-1,-1),(1,1)])
            p['body']=[*world((bx+ex)/2,(by+ey)/2),max(.4,ex-bx),max(.4,ey-by)]
            p['box']=[*world((box[0]+box[2])/2,(box[1]+box[3])/2),max(.5,box[2]-box[0]),max(.5,box[3]-box[1])]
            parts.append(p)
    edges=join_edges(edges)
    if any(math.dist(p[0],p[-1])>.001 for p in edges):unsupported.add('outline')
    if not edges:
        unsupported.add('outline')
        x,y,X,Y=bounds([(p['x'],p['y']) for p in parts] or [(0,0)])
        edges=[[(x-6,y-6),(X+6,y-6),(X+6,Y+6),(x-6,Y+6),(x-6,y-6)]]
    parts.sort(key=lambda p:natural(p['r']))
    data=clean(dict(name=name,rev=val(node(root,'title_block'),'rev'),version=val(root,'generator_version'),
        bbox=bounds([p for chain in edges for p in chain]),edges=edges,silk=silk,tracks=tracks,vias=vias,
        origin=point(node(root,'setup'),'aux_axis_origin'),parts=parts,issues=sorted(unsupported),mode='engineer'))
    data['hash']=hashlib.sha256(json.dumps(data,sort_keys=True,ensure_ascii=False).encode()).hexdigest()[:12]
    # Retain the 1.0 QC/revision ID. Routing contributes to the ID only.
    del data['tracks'],data['vias']
    data['issues']=[s for s in data['issues'] if s!='zone']
    return data

def factory(data):
    import copy
    out=copy.deepcopy(data)
    out.update(mode='factory',origin=[0,0])
    for p in out['parts']:
        p['ds']=''
        for pad in p['pads']:pad[9]=''
    return out

def render(data):
    text=(HERE/'index.html').read_text(encoding='utf-8')
    for key,file in [('STYLE','style.css'),('I18N','i18n.js'),('IO','io.js'),('APP','app.js')]:
        text=text.replace('/*'+key+'*/',(HERE/file).read_text(encoding='utf-8'))
    text=text.replace('@@LOGO@@',base64.b64encode((HERE/'icon48.png').read_bytes()).decode('ascii'))
    return text.replace('@@BOARD@@',json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c').replace('>',r'\u003e').replace('&',r'\u0026'))


def original_board(document):
    """KiCad may send a full filename or a name relative to the project directory."""
    board = Path(document.board_filename)
    if not board.is_absolute():
        project = Path(document.project.path)
        if not project.is_absolute():
            raise ValueError('Save the PCB before using LAKI iBOM. Сначала сохраните плату. 请先保存电路板。')
        if project.suffix.lower() in ('.kicad_pro','.pro') and not project.is_dir():
            project = project.parent
        board = project / board
    if board.suffix.lower()!='.kicad_pcb' or not board.is_file():
        raise ValueError('Save the PCB before using LAKI iBOM. Сначала сохраните плату. 请先保存电路板。')
    return board


def snapshot():
    from kipy import KiCad
    from kipy.kicad import DocumentType
    k = KiCad(timeout_ms=30000)
    docs = k.get_open_documents(DocumentType.DOCTYPE_PCB)
    if len(docs)!=1:
        raise RuntimeError('Open exactly one PCB in this KiCad instance.')
    b = k.get_board()
    source = original_board(b.document)
    with tempfile.TemporaryDirectory(prefix='laki-ibom-') as tmp:
        f = Path(tmp)/'snapshot.kicad_pcb'
        b.save_as(str(f),include_project=False)
        return source, make_data(f.read_text(encoding='utf-8-sig'),source.stem)


def export(source, data, out=None, factory_only=False):
    from assembly import assembly_files, publish, InvalidDesignators
    dest = out or source.parent/'LAKI iBOM'
    base = re.sub(r'[\\/:*?"<>|\x00-\x1f]', '_', source.stem).strip() or 'PCB'
    if len(base.encode('utf-8'))>190:
        base = base.encode('utf-8')[:176].decode('utf-8','ignore')+'_'+hashlib.sha256(base.encode()).hexdigest()[:10]
    public = render(factory(data)).encode('utf-8')
    if factory_only:
        filename = base+'_Factory.html'
        files = {filename:public}
    else:
        filename = base+'_Engineer.html'
        files = {filename:render(data).encode('utf-8')}
        try:
            files.update(assembly_files(data,base,public))
        except InvalidDesignators as exc:
            # Keep review available even before annotation, without publishing an ambiguous BOM.
            print('LAKI iBOM: '+str(exc))
    publish(dest,files)
    return dest/filename


def main():
    arg = argparse.ArgumentParser(description='LAKI iBOM • KiCad 11')
    arg.add_argument('board',nargs='?',type=Path)
    arg.add_argument('--out',type=Path,help='Override the LAKI iBOM directory next to the PCB')
    arg.add_argument('--factory',action='store_true',help='Only create the factory HTML')
    arg.add_argument('--no-open',action='store_true')
    args=arg.parse_args()
    if args.board:
        source = args.board.absolute()
        data = make_data(source.read_text(encoding='utf-8-sig'),source.stem)
    else:
        source,data = snapshot()
    file = export(source,data,args.out,args.factory)
    if args.no_open:
        print(file)
    elif not webbrowser.open(file.resolve().as_uri()):
        print('LAKI iBOM: '+str(file))


if __name__=='__main__':
    main()

