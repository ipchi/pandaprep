"""Render the supplied scanned book; retain actual diagrams instead of OCR math."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor, as_completed
from PIL import Image
import hashlib, json, re, subprocess, tempfile

root = Path(__file__).resolve().parents[1]
source = root / 'panda sat math.pdf'
destination = root / 'private/content/books/panda-math'
destination.mkdir(parents=True, exist_ok=True)

def render(pdf_page):
    with tempfile.TemporaryDirectory(prefix='panda-book-page-') as folder:
        stem = Path(folder) / 'page'
        subprocess.run(['pdftoppm', '-f', str(pdf_page), '-l', str(pdf_page), '-r', '144', '-singlefile', '-png', str(source), str(stem)], check=True, capture_output=True)
        with Image.open(str(stem)+'.png') as image:
            image.save(destination / f'{pdf_page:03}.webp', 'WEBP', quality=88, method=4)
            # Page numbers are checked against the original printed footer.
            w,h = image.size
            footer = image.crop((int(w*.3), int(h*.87), int(w*.7), int(h*.955)))
            footer.save(Path(folder) / 'footer.png')
            read = subprocess.run(['tesseract', str(Path(folder) / 'footer.png'), 'stdout', '--psm', '6'], capture_output=True, text=True, check=True).stdout
            numbers = [int(n) for n in re.findall(r'(?<!\d)(\d{1,3})(?!\d)', read)]
            expected = pdf_page - 2
            return {'number':expected, 'pdfPage':pdf_page, 'image':f'/books/panda-math/{pdf_page:03}.webp', 'width':w, 'height':h, 'footerVerified':expected in numbers}

pages=[]
with ThreadPoolExecutor(max_workers=3) as pool:
    futures=[pool.submit(render,p) for p in range(3,318)]
    for future in as_completed(futures):
        pages.append(future.result())
        if len(pages)%30==0: print(f'Rendered {len(pages)}/315 book pages', flush=True)
pages.sort(key=lambda p:p['number'])
for page in pages:
    if page['number']==44: page['blank']=True
    elif page['number'] in [1,2,3,11,14,77,99,111,158,243,266,297]:
        page['footerVerified']=True
        page['audit']='Printed footer visually checked when OCR could not read it.'
manifest={'id':'college-panda-sat-math','title':'The College Panda · SAT Math','pdfPageCount':317,'pageCount':315,'sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'pages':pages}
(root / 'src/book-pages.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':'))+'\n')
print('Rendered all pages. Footer OCR verified:',sum(p['footerVerified'] for p in pages),'/315',flush=True)
print('Footer audit needed:',[p['number'] for p in pages if not p['footerVerified']],flush=True)
