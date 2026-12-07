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
data = (read('src', 'data.js') + '\n' + read('src', 'skills.js') + '\n' + read('src', 'emblems.js') + '\n' + read('src', 'names.js') + '\n' + read('src', 'ics.js').replace('export function', 'function')).replace('</script', '<\\/script')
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
for folder in ('assets', 'firebase'):
    for name in os.listdir(P(folder)):
        if name in ('firestore.rules', 'SETUP-GUIDE.html'):
            continue
        shutil.copy(P(folder, name), os.path.join(site, name))
for name in os.listdir(P('assets')):
    shutil.copy(P('assets', name), P('build', 'claude', name))
print('Built site/ and build/claude/')
