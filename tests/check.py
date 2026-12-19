"""Round-trip the public demo in a temporary directory, never in the design tree."""
import csv
import hashlib
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
import zipfile

root = Path(__file__).resolve().parents[1]
example = root/'examples/Orbit.kicad_pcb'


def data(page):
    return json.loads(page.split(b'id="boardData">')[1].split(b'</script>')[0])


def table(blob):
    return list(csv.reader(io.StringIO(blob.decode('utf-8-sig'))))


def sheet(blob):
    with zipfile.ZipFile(io.BytesIO(blob)) as xlsx:
        assert xlsx.testzip() is None
        for path in xlsx.namelist():
            ET.fromstring(xlsx.read(path))
        tree = ET.fromstring(xlsx.read('xl/worksheets/sheet1.xml'))
        assert not tree.findall('.//{*}f')
        return [[''.join(c.itertext()) for c in r] for r in tree.findall('.//{*}row')]


with tempfile.TemporaryDirectory() as temp:
    folder = Path(temp)/'Demo PCB_示例_макет'
    folder.mkdir()
    board = folder/example.name
    board.write_bytes(example.read_bytes())
    original = hashlib.sha256(board.read_bytes()).digest()
    output = folder/'LAKI iBOM'
    command = [sys.executable,'-B',str(root/'src/laki.py'),str(board),'--no-open']
    subprocess.run(command,check=True)
    names = {p.name for p in output.iterdir()}
    assert names == {'Orbit_'+n for n in ('Engineer.html','Factory.html','POS.csv','BOM.xlsx','Assembly.zip')}
    views = {}
    for mode in ('Engineer','Factory'):
        page = output/f'Orbit_{mode}.html'
        views[mode] = view = data(page.read_bytes())
        assert view['mode']==mode.lower()
        assert len(view['parts'])==34 and sum(len(p['pads']) for p in view['parts'])==136
        assert 'tracks' not in view and 'vias' not in view
        assert view['bbox']==[100,80,144,116]
        assert [p['r'] for p in view['parts'] if p['dnp']]==['R9']
        subprocess.run(['node',str(root/'tests/viewer.cjs'),str(page)],check=True)
    assert views['Engineer']['hash']==views['Factory']['hash']
    assert any(pad[9] for p in views['Engineer']['parts'] for pad in p['pads'])
    assert not any(p['ds'] or any(pad[9] for pad in p['pads']) for p in views['Factory']['parts'])
    with zipfile.ZipFile(output/'Orbit_Assembly.zip') as assembly:
        assert assembly.testzip() is None
        assert set(assembly.namelist())=={'Orbit_'+n for n in ['Factory.html','BOM.xlsx','BOM.csv','POS.csv','DNP.csv']}|{'README.txt'}
        for name in ('Orbit_BOM.xlsx','Orbit_Factory.html','Orbit_POS.csv'):
            assert assembly.read(name)==(output/name).read_bytes()
        bom = table(assembly.read('Orbit_BOM.csv'))
        pos = table(assembly.read('Orbit_POS.csv'))
        assert sheet(assembly.read('Orbit_BOM.xlsx'))==bom
        assert sum(int(row[1]) for row in bom[1:])==29==len(pos)-1
        assert set(r[0] for r in pos[1:])=={r for row in bom[1:] for r in row[0].split(', ')}
        assert table(assembly.read('Orbit_DNP.csv'))[1][0]=='R9'
    before = {p.name:p.stat().st_mtime_ns for p in output.iterdir()}
    subprocess.run(command,check=True)
    assert before=={p.name:p.stat().st_mtime_ns for p in output.iterdir()}
    assert hashlib.sha256(board.read_bytes()).digest()==original
    board.write_bytes(board.read_bytes().replace(b'100nF',b'220nF'))
    subprocess.run(command,check=True)
    backups = list((output/'History').iterdir())
    assert len(backups)==1 and {p.name for p in backups[0].iterdir()}==names
    assert b'100nF' in (backups[0]/'Orbit_Engineer.html').read_bytes()
    assert b'220nF' in (output/'Orbit_Engineer.html').read_bytes()
    print('PASS Orbit · assembly files, privacy, workbook, DNP, POS, repeat export and history')
