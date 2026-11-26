from pathlib import Path
import json
import shutil
import tempfile
import zipfile
import argparse
import re

root = Path(__file__).resolve().parents[1]
output = root.parent
parser = argparse.ArgumentParser()
parser.add_argument('--premium', action='store_true', help='Create a distinct Premium package without replacing old archives')
parser.add_argument('--name', help='Distinct archive folder name, preserving previous packages')
parser.add_argument('--flat', action='store_true', help='Put the deployable project files directly at the ZIP root')
parser.add_argument('--output', type=Path, help='Write the full project ZIP to this exact path')
parser.add_argument('--source-only', action='store_true', help='Include all source and public assets without duplicating them in dist; requires a Netlify build')
args = parser.parse_args()
if args.name and not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]{0,79}', args.name):
    parser.error('--name must contain only letters, numbers, dashes and underscores')
stage = Path(tempfile.mkdtemp(prefix='pandaprep-netlify-'))
full = stage / (args.name or ('PandaPrep-Premium-Netlify' if args.premium else 'PandaPrep-Netlify'))
full.mkdir()

for name in ['src', 'public', 'private', 'scripts', 'tests', 'docs', 'deploy']:
    shutil.copytree(root / name, full / name, ignore=shutil.ignore_patterns('__pycache__', '*.pyc'))
for path in (root / 'server').rglob('*'):
    if path.is_file() and path.suffix in {'.mjs', '.mts', '.sql'} and not any(part in {'data', '.data', 'node_modules', '__pycache__'} for part in path.relative_to(root / 'server').parts):
        target = full / path.relative_to(root)
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, target)
for name in ['index.html', 'vite.config.ts', 'tsconfig.json', 'ASSET_CREDITS.md', '.env.example', '.nvmrc', 'package-lock.json', 'README-LOCAL-READY.md']:
    shutil.copy2(root / name, full / name)
shutil.copy2(root / 'netlify.toml', full / 'netlify.toml')
shutil.copy2(root / ('deploy/NETLIFY-READY.md' if args.source_only else 'deploy/NETLIFY-YUKLASH.md'), full / 'README.md')
shutil.copy2(root / 'README.md', full / 'PROJECT.md')
if not args.source_only:
    shutil.copytree(root / 'dist/client', full / 'dist/client')
shutil.copytree(root / 'netlify/functions', full / 'netlify/functions')
package = json.loads((root / 'package.json').read_text())
lock = json.loads((full / 'package-lock.json').read_text())
for section in ['dependencies', 'devDependencies']:
    assert package.get(section, {}) == lock['packages'][''].get(section, {}), f'{section} differs from package-lock.json; regenerate the lockfile first'
assert '@netlify/blobs' in package['dependencies'], 'Netlify Functions require @netlify/blobs'
assert all(entry.get('version') or entry.get('link') for entry in lock['packages'].values()), 'Lockfile contains a package without a version'
package['scripts']['deploy'] = 'npx netlify-cli deploy --build --prod'
(full / 'package.json').write_text(json.dumps(package, ensure_ascii=False, indent=2) + '\n')
(full / '.gitignore').write_text('node_modules/\ndist/\n.netlify/\n.data/\nserver/data/\n*.log\n.env*\n!.env.example\n')

if not args.source_only and not args.premium and not args.name:
    static = stage / 'PandaPrep-Static'
    shutil.copytree(root / 'dist/client', static)
    shutil.copy2(root / 'ASSET_CREDITS.md', static / 'ASSET_CREDITS.md')

def archive(folder, destination=None):
    path = destination or output / (folder.name + '.zip')
    temporary = path.with_suffix('.zip.tmp')
    archive_root = folder if args.flat and folder == full else stage
    with zipfile.ZipFile(temporary, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for file in sorted(folder.rglob('*')):
            if file.is_file():
                archive.write(file, file.relative_to(archive_root))
    with zipfile.ZipFile(temporary) as archive:
        assert archive.testzip() is None
        assert all('node_modules/' not in name and '/.git/' not in name for name in archive.namelist())
        if folder == full:
            prefix = '' if args.flat else folder.name + '/'
            required = ['package.json', 'package-lock.json', 'netlify.toml', '.nvmrc', 'netlify/functions/api.mjs']
            if not args.source_only:
                required.append('dist/client/index.html')
            for name in required:
                assert prefix + name in archive.namelist(), f'Missing deploy file: {name}'
            assert prefix + '.env' not in archive.namelist(), 'Private environment file must never be packaged'
            for file in (root / 'public').rglob('*'):
                if file.is_file():
                    assert prefix + file.relative_to(root).as_posix() in archive.namelist(), f'Missing public asset: {file.name}'
    temporary.replace(path)
    print(f'{path}: {path.stat().st_size:,} bytes')

archive(full, args.output)
if not args.source_only and not args.premium and not args.name:
    archive(static)
if not args.name:
    shutil.copy2(root / 'deploy/NETLIFY-YUKLASH.md', output / 'NETLIFY-YUKLASH.md')
shutil.rmtree(stage)
