"""Rebuild audited exercise crops from the user's exact College Panda scan.

The checked-in mapping records printed pages, original exercise numbers and
crop coordinates. Answer keys are checked against the book's printed solutions;
OCR text is used only for selecting/translation, never for scoring.
"""
from pathlib import Path
import hashlib
import json
from PIL import Image

root = Path(__file__).resolve().parents[1]
bank = json.loads((root / 'src/book-exercises.json').read_text())
mapping = json.loads((root / 'src/book-exercise-map.json').read_text())
source = root / 'panda sat math.pdf'
if hashlib.sha256(source.read_bytes()).hexdigest() != bank['sourceSha256']:
    raise ValueError('The source PDF has changed; re-audit printed-page mappings first.')
questions = {q['id']: q for q in bank['questions']}
for item in mapping['questions']:
    question = questions[f"book-{item['topic']}-{item['number']:02}"]
    page = root / f"private/content/books/panda-math/{item['page'] + 2:03}.webp"
    destination = root / ('public' + question['book'].get('originalImage', question['book']['image']))
    destination.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(page) as image:
        image.crop(item['rect']).save(destination, 'WEBP', quality=91)
        if item.get('writtenCropHeight'):
            x0, y0, x1, _ = item['rect']
            image.crop((x0, y0, x1, y0 + item['writtenCropHeight'])).save(
                root / ('public' + question['book']['image']), 'WEBP', quality=91)
for context in mapping.get('contexts', []):
    with Image.open(root / f"private/content/books/panda-math/{context['page'] + 2:03}.webp") as image:
        image.crop(context['rect']).save(root / ('public' + context['image']), 'WEBP', quality=91)
print(f"Rebuilt {len(questions)} source exercise images across 27 chapters.")
