"""Build the KiCad Plugin and Content Manager archive, using only stdlib."""
from pathlib import Path
import math,json,struct,zlib,zipfile,sys
src=Path(__file__).parent/'src'
def logo(n):
    """Two lines of lettering on a 24-unit grid for KiCad's light and dark toolbars."""
    mint=(91,230,187,255)
    navy=(6,32,44,255)
    white=(242,255,252,255)
    def pixel(x,y):
        def rect(x0,y0,x1,y1,r=0):
            if not (x0<=x<x1 and y0<=y<y1):return False
            if not r:return True
            return max(x0+r-x,0,x-x1+r)**2+max(y0+r-y,0,y-y1+r)**2<=r*r
        if not rect(0,0,24,24,3.8):return (0,0,0,0)
        if y<12:
            if 2<=y<10:
                if x<6:
                    ink=x>=2 and (x<3.8 or y>=8.4)  # L
                elif x<12.5:
                    dx=abs(x-9.25)
                    ink=dx<=1.26+(y-2)*.22 and (dx>=.76-(10-y)*.16 or 6.9<=y<8.36)  # A
                elif x<19:
                    ink=13<=x<14.76 or (x>=14 and (2.1<=x-14+(y-2)*.55<4.64 and y<6.9 or
                        .08<=x-14-(y-5.7)*.55<2.48 and y>=5.6))  # K
                else:
                    ink=20<=x<22   # I
                if ink:return navy
            return mint
        if not rect(.58,.58,23.42,23.42,3.22):return mint
        if rect(2,14,3.8,15.7,.3) or rect(2,16.6,3.8,22):return mint  # i
        if ((rect(5,14,9.85,18.48,1.52) or rect(5,17.42,10,22,1.52) or rect(5,14,6.6,22)) and
            not (rect(6.6,15.52,8.2,17.23,.33) or rect(6.6,18.66,8.32,20.47,.33))):return white
        if rect(10.9,14,15.74,22,1.7) and not rect(12.54,15.58,14.1,20.42,.5):return white  # O
        if rect(16.7,14,22.2,22):  # M
            dx=abs(x-19.45)
            if dx>=1.23 or (dx<=(1.87-(y-14)*.29) and dx>=.98-(y-14)*.32 and y<19.7):return white
        return navy
    def pack(i):return struct.pack('>I',i)
    def ch(k,b):return pack(len(b))+k+b+pack(zlib.crc32(k+b))
    b=bytearray()
    for y in range(n):
        b.append(0)
        for x in range(n):
            colors=[pixel((x+(i+.5)/6)*24/n,(y+(j+.5)/6)*24/n) for i in range(6) for j in range(6)]
            a=sum(c[3] for c in colors)
            b.extend(round(sum(c[k]*c[3] for c in colors)/(a or 1)) for k in range(3))
            b.append(round(a/36))
    return b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',pack(n)+pack(n)+bytes((8,6,0,0,0)))+ch(b'IDAT',zlib.compress(b,9))+ch(b'IEND',b'')

for n in [24,48]:
    (src/('icon.png' if n==24 else 'icon48.png')).write_bytes(logo(n))
files=sorted(p for p in src.iterdir() if p.is_file() and not p.name.startswith('.'))
info={'$schema':'https://go.kicad.org/pcm/schemas/v1','name':'LAKI iBOM','description':'Interactive assembly, BOM and inspection • RU / EN / 中文',
 'description_full':'KiCad 11 IPC plugin. Open a self-contained HTML assembly map from a snapshot of the current PCB. Search, inspect, compare BOM and placement lists, export a factory copy and exchange QC reports.',
 'identifier':'local.laki.pcb','type':'plugin','author':{'name':'LAKI iBOM','contact':{}},'license':'MIT','resources':{},
 'versions':[{'version':'1.0.3','status':'stable','kicad_version':'11.0','runtime':'ipc','platforms':['macos','linux','windows'],'install_size':sum(p.stat().st_size for p in files)}]}
with zipfile.ZipFile(sys.argv[1],'w',zipfile.ZIP_DEFLATED) as z:
    z.writestr('metadata.json',json.dumps(info,ensure_ascii=False,indent=2))
    z.writestr('resources/icon.png',logo(64))
    for p in files:z.write(p,'plugins/'+p.name)
with zipfile.ZipFile(sys.argv[1]) as z:assert z.testzip() is None
print('Built',sys.argv[1])
