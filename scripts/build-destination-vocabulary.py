"""Build the printable companion; interactive English TTS stays in PandaPrep.

Requires fontTools and Arial (or set PANDA_PDF_FONT / PANDA_PDF_BOLD_FONT).
Uses embedded Unicode TrueType fonts and source-page references for every entry.
"""
from pathlib import Path
from fontTools.ttLib import TTFont
import json
import os
import zlib

root = Path(__file__).resolve().parents[1]
bank = json.loads((root / 'src/destination-b1.json').read_text())
objects = [None]

def obj(data):
    if isinstance(data, str):
        data = data.encode('ascii')
    objects.append(data)
    return len(objects) - 1

def stream(data, extra=''):
    compressed = zlib.compress(data)
    return obj(f'<< /Length {len(compressed)} /Filter /FlateDecode {extra} >>\nstream\n'.encode() + compressed + b'\nendstream')

class Font:
    def __init__(self, path, name):
        self.font = TTFont(path)
        self.cmap = self.font.getBestCmap()
        self.units = self.font['head'].unitsPerEm
        self.name = name
        self.mapping = {code: self.font.getGlyphID(glyph) for code, glyph in self.cmap.items()}
        binary = Path(path).read_bytes()
        fontfile = stream(binary, f'/Length1 {len(binary)}')
        head = self.font['head']
        scale = lambda n: int(n / self.units * 1000)
        bbox = ' '.join(str(scale(n)) for n in [head.xMin, head.yMin, head.xMax, head.yMax])
        descriptor = obj(f'<< /Type /FontDescriptor /FontName /{name} /Flags 32 /FontBBox [{bbox}] /ItalicAngle 0 /Ascent {scale(self.font["hhea"].ascent)} /Descent {scale(self.font["hhea"].descent)} /CapHeight 718 /StemV 80 /FontFile2 {fontfile} 0 R >>')
        widths = []
        for gid, glyph in enumerate(self.font.getGlyphOrder()):
            widths.append(f'{gid} [{scale(self.font["hmtx"].metrics[glyph][0])}]')
        descendant = obj(f'<< /Type /Font /Subtype /CIDFontType2 /BaseFont /{name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor {descriptor} 0 R /CIDToGIDMap /Identity /W [{" ".join(widths)}] >>')
        inverse = {}
        for code, gid in self.mapping.items():
            inverse.setdefault(gid, code)
        pairs = [f'<{gid:04x}> <{chr(code).encode("utf-16-be").hex()}>' for gid, code in inverse.items() if gid < 65536]
        cmap = '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n'
        for start in range(0, len(pairs), 100):
            chunk = pairs[start:start + 100]
            cmap += f'{len(chunk)} beginbfchar\n' + '\n'.join(chunk) + '\nendbfchar\n'
        cmap += 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend'
        unicode_map = stream(cmap.encode())
        self.id = obj(f'<< /Type /Font /Subtype /Type0 /BaseFont /{name} /Encoding /Identity-H /DescendantFonts [{descendant} 0 R] /ToUnicode {unicode_map} 0 R >>')

    def encode(self, text):
        return ''.join(f'{self.mapping.get(ord(char), self.mapping[ord("?")]):04x}' for char in text)

    def width(self, text, size):
        return sum(self.font['hmtx'].metrics[self.cmap.get(ord(char), self.cmap[ord('?')])][0] for char in text) / self.units * size

    def wrap(self, text, width, size):
        lines = ['']
        for word in text.split():
            trial = (lines[-1] + ' ' + word).strip()
            if self.width(trial, size) > width and lines[-1]:
                lines.append(word)
            else:
                lines[-1] = trial
        return lines

regular = Font(os.environ.get('PANDA_PDF_FONT', '/System/Library/Fonts/Supplemental/Arial.ttf'), 'PandaArial')
bold = Font(os.environ.get('PANDA_PDF_BOLD_FONT', '/System/Library/Fonts/Supplemental/Arial Bold.ttf'), 'PandaArialBold')
pages = []
pages_id = obj('')
commands = []
links = []
page_number = 0

def text(value, x, y, size=10, weight='regular', color='0.078 0.129 0.239'):
    font = bold if weight == 'bold' else regular
    commands.append(f'BT /{weight} {size} Tf {color} rg 1 0 0 1 {x:.2f} {y:.2f} Tm <{font.encode(value)}> Tj ET')

def rounded(x, y, width, height, radius=10):
    k = radius * .55228475
    commands.append(f'0.965 0.977 1 rg {x+radius} {y} m {x+width-radius} {y} l {x+width-radius+k} {y} {x+width} {y+radius-k} {x+width} {y+radius} c {x+width} {y+height-radius} l {x+width} {y+height-radius+k} {x+width-radius+k} {y+height} {x+width-radius} {y+height} c {x+radius} {y+height} l {x+radius-k} {y+height} {x} {y+height-radius+k} {x} {y+height-radius} c {x} {y+radius} l {x} {y+radius-k} {x+radius-k} {y} {x+radius} {y} c f')

def finish():
    if not commands:
        return
    text('PandaPrep | Source: Destination B1 / @new_vocabulary', 38, 25, 7, color='0.39 0.45 0.55')
    text(str(page_number), 545, 25, 8, color='0.15 0.39 0.92')
    content = stream('\n'.join(commands).encode('ascii'))
    annotations = []
    for rect, url in links:
        annotations.append(obj(f'<< /Type /Annot /Subtype /Link /Rect [{rect}] /Border [0 0 0] /A << /S /URI /URI ({url}) >> >>'))
    annotation_list = ' '.join(f'{number} 0 R' for number in annotations)
    pages.append(obj(f'<< /Type /Page /Parent {pages_id} 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /regular {regular.id} 0 R /bold {bold.id} 0 R >> >> /Contents {content} 0 R /Annots [{annotation_list}] >>'))

def new_page(unit):
    global commands, links, page_number
    finish()
    commands = []
    links = []
    page_number += 1
    text('PANDAPREP  /  ENGLISH WORKBOOK', 38, 801, 8, 'bold', '0.15 0.39 0.92')
    text('Destination B1 - Vocabulary', 38, 772, 22, 'bold')
    title = f'Unit {unit["id"]}. {unit["title"]}'
    for index, line in enumerate(regular.wrap(title, 515, 11)):
        text(line, 38, 748 - index * 14, 11, color='0.39 0.45 0.55')
    text('English TTS + dictation: http://localhost:5173/#english/destination-b1', 38, 710, 8, color='0.15 0.39 0.92')

for unit in bank['units']:
    new_page(unit)
    column, y = 0, 690
    for word in [w for w in bank['entries'] if w['unit'] == unit['id']]:
        english = bold.wrap(word['english'], 222, 10.5)
        uzbek = regular.wrap(word['uzbek'], 222, 9.2)
        height = 38 + len(english) * 13 + len(uzbek) * 12
        if y - height < 48:
            if column == 0:
                column, y = 1, 690
            else:
                new_page(unit)
                column, y = 0, 690
        x = 38 + column * 267
        rounded(x, y - height, 252, height - 7)
        baseline = y - 23
        for line in english:
            text(line, x + 13, baseline, 10.5, 'bold', '0.15 0.39 0.92')
            baseline -= 13
        baseline -= 2
        for line in uzbek:
            text(line, x + 13, baseline, 9.2)
            baseline -= 12
        text(f'{word["category"]} | source p.{word["page"]}', x + 13, y - height + 11, 6.5, color='0.39 0.45 0.55')
        url = f'http://localhost:5173/#english/destination-b1/word/{word["id"]}'
        links.append((f'{x} {y-height} {x+252} {y}', url))
        y -= height
finish()
objects[pages_id] = f'<< /Type /Pages /Kids [{" ".join(str(p)+" 0 R" for p in pages)}] /Count {len(pages)} >>'.encode()
catalog = obj(f'<< /Type /Catalog /Pages {pages_id} 0 R >>')
output = bytearray(b'%PDF-1.7\n%\xe2\xe3\xcf\xd3\n')
offsets = [0]
for number, value in enumerate(objects[1:], 1):
    offsets.append(len(output))
    output.extend(f'{number} 0 obj\n'.encode() + value + b'\nendobj\n')
xref = len(output)
output.extend(f'xref\n0 {len(objects)}\n0000000000 65535 f \n'.encode())
for offset in offsets[1:]:
    output.extend(f'{offset:010d} 00000 n \n'.encode())
output.extend(f'trailer\n<< /Size {len(objects)} /Root {catalog} 0 R >>\nstartxref\n{xref}\n%%EOF\n'.encode())
destination = root / 'private/content/books/destination-b1/vocabulary.pdf'
destination.write_bytes(output)
print(json.dumps({'file': str(destination), 'pages': len(pages), 'entries': len(bank['entries']), 'bytes': len(output)}))
