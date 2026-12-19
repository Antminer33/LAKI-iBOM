"""Deterministic assembly exports. No external tools, no spreadsheet runtime."""
import csv
import datetime
import io
import os
from pathlib import Path
import re
import shutil
import tempfile
from xml.sax.saxutils import escape
import zipfile


def archive(entries):
    # A repeat run with the same PCB and plugin should produce identical bytes.
    out = io.BytesIO()
    with zipfile.ZipFile(out, 'w') as bundle:
        for name, body in entries.items():
            item = zipfile.ZipInfo(name, date_time=(2000, 1, 1, 0, 0, 0))
            item.compress_type = zipfile.ZIP_DEFLATED
            bundle.writestr(item, body)
    return out.getvalue()


def cell_text(v):
    if isinstance(v, float):
        return f'{v:.5f}'.rstrip('0').rstrip('.') if v else '0'
    return str(v)


def csv_bytes(rows):
    out = io.StringIO(newline='')
    writer = csv.writer(out, quoting=csv.QUOTE_ALL, lineterminator='\r\n')
    def safe(v):
        text = cell_text(v)
        if re.match(r'^\s*[-+=@]', text) and not re.fullmatch(r'\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?\s*', text):
            return "'" + text
        return text
    writer.writerows([safe(v) for v in row] for row in rows)
    return out.getvalue().encode('utf-8-sig')


def xlsx_bytes(rows):
    """One autofiltered BOM sheet. Preserve part numbers as text, even when purely numeric."""
    spreadsheet = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
    docrel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
    def rels(*pairs):
        data = ''.join(f'<Relationship Id="rId{i}" Type="{docrel}/{kind}" Target="{path}"/>' for i,(kind,path) in enumerate(pairs,1))
        return f'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">{data}</Relationships>'
    types = ('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
             '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
             '<Default Extension="xml" ContentType="application/xml"/>'
             '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
             '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
             '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>')
    styles = f'''<styleSheet xmlns="{spreadsheet}">
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF103846"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFF0F8F7"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFFFE6AF"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
''' + ''.join(f'<xf numFmtId="0" fontId="{font}" fillId="{fill}" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf>' for font,fill in [(1,2),(0,0),(0,3),(0,4)]) + '''
</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'''
    widths = [42,10,24,24,32,19,43,12,12,18]
    xml = [f'<worksheet xmlns="{spreadsheet}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>']
    xml += [f'<col min="{i}" max="{i}" width="{w}" customWidth="1"/>' for i,w in enumerate(widths,1)]
    xml.append('</cols><sheetData>')
    for i, row in enumerate(rows,1):
        xml.append(f'<row r="{i}"'+(' ht="25" customHeight="1"' if i==1 else '')+'>')
        for col, val in enumerate(row):
            ref = chr(65+col)+str(i)
            style = 1 if i==1 else 4 if col in (4,5) and not val else (2+i%2)
            if isinstance(val, int):
                xml.append(f'<c r="{ref}" s="{style}"><v>{val}</v></c>')
            else:
                text = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f]', '', str(val))
                if len(text)>32767:
                    raise ValueError(f'Excel text limit exceeded at {ref}')
                xml.append(f'<c r="{ref}" s="{style}" t="inlineStr"><is><t xml:space="preserve">{escape(text)}</t></is></c>')
        xml.append('</row>')
    xml.append(f'</sheetData><autoFilter ref="A1:J{len(rows)}"/></worksheet>')
    return archive({
        '[Content_Types].xml': types,
        '_rels/.rels': rels(('officeDocument','xl/workbook.xml')),
        'xl/workbook.xml': f'<workbook xmlns="{spreadsheet}" xmlns:r="{docrel}"><sheets><sheet name="Assembly" sheetId="1" r:id="rId1"/></sheets></workbook>',
        'xl/_rels/workbook.xml.rels': rels(('worksheet','worksheets/sheet1.xml'), ('styles','styles.xml')),
        'xl/worksheets/sheet1.xml': ''.join(xml), 'xl/styles.xml': styles
    })


def side(p):
    return 'Top' if p['s']=='F' else 'Bottom'


def bom_rows(parts, dnp=False):
    rows = [['Designator','Qty','Value','Manufacturer','MPN','LCSC Part #','Footprint','Side','Type','Stage'] + (['Reason'] if dnp else [])]
    groups = {}
    for p in parts:
        key = (p['v'],p['maker'],p['m'],p['l'],p['fp'],side(p),p['kind'],p['stage'])
        groups.setdefault(key,[]).append(p['r'])
    for key, refs in groups.items():
        rows.append([', '.join(refs),len(refs),*key] + (['DNP'] if dnp else []))
    return rows


class InvalidDesignators(ValueError):
    pass


def assembly_files(data, base, public_map):
    """Return all-stage factory files, without engineering HTML, net names or QC state."""
    parts = data['parts']
    refs = [p['r'] for p in parts]
    if len(set(refs))!=len(refs) or any(not r or '?' in r for r in refs):
        raise InvalidDesignators('Resolve duplicate or unannotated designators before generating assembly files.')
    included = [p for p in parts if not p['skip'] and not p['dnp']]
    skipped = [p for p in parts if not p['skip'] and p['dnp']]
    bom = bom_rows(included)
    pos = [['Designator','Mid X','Mid Y','Layer','Rotation']]
    pos += [[p['r'],p['x'],-p['y'],side(p),round(p['a']%360,5)%360] for p in included if not p['noPos']]
    readme = [
        'LAKI iBOM 1.0.3 / '+data['hash'], 'Assembly review · 装配核对', 'Stage / 阶段: All / 全部',
        'POS uses KiCad footprint origins in mm. +X right, +Y up, CCW. Check machine offsets and polarity.',
        '坐标单位为毫米，KiCad 原点，X 向右，Y 向上，逆时针旋转。请确认机台偏移和元件极性。',
        'The BOM omits DNP and excluded parts. POS also skips parts excluded from placement export.',
        'BOM 不含不贴装及排除的元件。坐标文件还排除了禁止导出坐标的封装。',
        'Gerber and drill files are not included. 不含 Gerber 和钻孔文件。'
    ]
    readme += [p['r']+' – missing / 缺少 '+label for p in included for k,label in [('m','MPN'),('l','LCSC')] if not p[k]]
    files = {base+'_Factory.html':public_map, base+'_BOM.xlsx':xlsx_bytes(bom), base+'_POS.csv':csv_bytes(pos)}
    files[base+'_Assembly.zip'] = archive({**files,
        base+'_BOM.csv':csv_bytes(bom),base+'_DNP.csv':csv_bytes(bom_rows(skipped,True)),
        'README.txt':('\r\n'.join(readme)+'\r\n').encode('utf-8-sig')})
    return files



def publish(dest, files):
    """Stage writes in the output volume, retaining any different prior files in History."""
    dest = Path(dest)
    if dest.is_symlink():
        raise ValueError(f'Output directory is a symbolic link: {dest}')
    dest.mkdir(parents=True,exist_ok=True)
    changes = {}
    before = {}
    for filename, body in files.items():
        if Path(filename).name != filename:
            raise ValueError('Unexpected output file name')
        target = dest/filename
        if target.is_symlink() or (target.exists() and not target.is_file()):
            raise ValueError(f'Output is not a regular file: {target}')
        if target.is_file():
            stat = target.stat()
            before[filename] = (stat.st_size,stat.st_mtime_ns,stat.st_ino)
            if stat.st_size==len(body) and target.read_bytes()==body:
                continue
        changes[filename] = body
    if not changes:
        return
    with tempfile.TemporaryDirectory(prefix='.laki-',dir=dest) as directory:
        tmp = Path(directory)
        for name, body in changes.items():
            (tmp/name).write_bytes(body)
        backup = None
        if before.keys() & changes.keys():
            root = dest/'History'
            if root.is_symlink():
                raise ValueError('History cannot be a symbolic link')
            root.mkdir(exist_ok=True)
            stamp = datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f')
            backup = root/stamp
            backup.mkdir()
            for name in before:
                shutil.copy2(dest/name,backup/name)
        applied = []
        try:
            for name in changes:
                target = dest/name
                if name in before:
                    stat = target.stat()
                    if (stat.st_size,stat.st_mtime_ns,stat.st_ino)!=before[name] or target.is_symlink():
                        raise RuntimeError(f'Output changed during export: {name}')
                elif target.exists() or target.is_symlink():
                    raise FileExistsError(target)
                os.replace(tmp/name,target)
                applied.append(name)
        except Exception:
            for name in reversed(applied):
                target = dest/name
                if not target.is_symlink() and target.is_file() and target.read_bytes()==changes[name]:
                    if name in before:
                        shutil.copy2(backup/name,tmp/name)
                        os.replace(tmp/name,target)
                    else:
                        target.unlink()
            raise

