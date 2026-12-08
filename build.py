#!/usr/bin/env python3
"""Builds the league site. Standard library only, so Cloudflare can run it as-is.

  site/              the live Firebase site (what Cloudflare publishes)
  build/claude/      single-file version for the Claude artifact (tests use it too)
"""
import os, shutil

ROOT = os.path.dirname(os.path.abspath(__file__))
P = lambda *a: os.path.join(ROOT, *a)

def read(*a):
    with open(P(*a), encoding='utf-8') as f:
        return f.read()

def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)

page = read('src', 'index.html')
parts = [
    *[read('src', 'i18n', f) for f in sorted(os.listdir(P('src', 'i18n'))) if f.endswith('.js')],   # the Finnish text (fi-*.js), then the language switch that uses it, before anything draws
    read('src', 'i18n.js'),
    read('src', 'data.js'),
    read('src', 'skills.js'),
    read('src', 'emblems.js'),
    read('src', 'names.js'),
    read('src', 'ics.js').replace('export function', 'function'),
]
if os.path.exists(P('src', 'rules.js')):
    parts.append(read('src', 'rules.js'))
if os.path.exists(P('src', 'roster-pdf.js')):
    parts.append(read('src', 'roster-pdf.js'))
data = '\n'.join(parts).replace('</script', '<\\/script')
assert '/*@DATA@*/' in page, 'src/index.html lost its /*@DATA@*/ marker'
assert '/*@TRAINING@*/' in page, 'src/index.html lost its /*@TRAINING@*/ marker'
page = page.replace('/*@TRAINING@*/', read('src', 'training.js').replace('</script', '<\\/script'))   # inside the main script, so it can use the app's helpers
built = page.replace('/*@DATA@*/', data)

# Claude artifact version (data and app inlined, talks to the Claude platform)
write(P('build', 'claude', 'index.html'), built)

# Firebase version: same page plus three small scripts loaded first
head = '<script src="fb-config.js"></script>\n<script src="fb-boot.js"></script>\n<script type="module" src="fb-shim.js"></script>\n</head>'
assert built.index('</head>') < built.index('<script>'), 'unexpected page layout'
site = P('site')
shutil.rmtree(site, ignore_errors=True)
os.makedirs(site)
write(os.path.join(site, 'index.html'), built.replace('</head>', head, 1))

def copy_assets(src_dir, dst_dir, skip=()):
    for name in os.listdir(src_dir):
        if name in skip:
            continue
        sp = os.path.join(src_dir, name)
        dp = os.path.join(dst_dir, name)
        if os.path.isdir(sp):
            entries = [x for x in os.listdir(sp) if x not in ('README.md', '.DS_Store')]
            if not entries:
                continue
            if os.path.exists(dp):
                shutil.rmtree(dp)
            shutil.copytree(sp, dp, ignore=shutil.ignore_patterns('README.md', '.DS_Store'))
        else:
            shutil.copy(sp, dp)

copy_assets(P('assets'), site)
copy_assets(P('firebase'), site, skip=('firestore.rules', 'SETUP-GUIDE.html'))
copy_assets(P('assets'), P('build', 'claude'))
print('Built site/ and build/claude/')
