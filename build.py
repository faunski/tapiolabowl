#!/usr/bin/env python3
"""Builds the league site. Standard library only, so Cloudflare can run it as-is.

  site/              the live Firebase site (split, minified, content-hashed & lazy-loaded)
  build/claude/      single-file version for the Claude artifact (tests use it too)
"""
import hashlib, json, os, re, shutil

ROOT = os.path.dirname(os.path.abspath(__file__))
P = lambda *a: os.path.join(ROOT, *a)


def read(*a):
    with open(P(*a), encoding='utf-8') as f:
        return f.read()


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)


def read_dir(subdir, ext):
    d = P('src', subdir)
    files = sorted(f for f in os.listdir(d) if f.endswith(ext))
    return '\n'.join(read('src', subdir, f) for f in files)


def short_hash(text):
    return hashlib.sha256(text.encode('utf-8')).hexdigest()[:10]


def minify_css(css):
    """Safe stdlib-only CSS minifier: strips comments and redundant whitespace while
    preserving strings, data URIs, and calc()/min()/max()/clamp() operator spacing."""
    out = []
    i, n = 0, len(css)
    while i < n:
        c = css[i]
        if c in ('"', "'"):
            j = i + 1
            while j < n:
                if css[j] == '\\':
                    j += 2
                    continue
                if css[j] == c:
                    j += 1
                    break
                j += 1
            out.append(css[i:j])
            i = j
        elif c == '/' and i + 1 < n and css[i + 1] == '*':
            j = css.find('*/', i + 2)
            i = n if j < 0 else j + 2
        elif c in ' \t\r\n\f':
            j = i + 1
            while j < n and css[j] in ' \t\r\n\f':
                j += 1
            out.append(' ')
            i = j
        else:
            out.append(c)
            i += 1
    s = ''.join(out)
    # Trim spaces around structural tokens outside quotes
    parts = re.split(r'("(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\')', s)
    for k in range(0, len(parts), 2):
        p = parts[k]
        p = re.sub(r'\s*([{};,>~])\s*', r'\1', p)
        p = re.sub(r':\s+', ':', p)
        p = p.replace(';}', '}')
        parts[k] = p
    return ''.join(parts).strip()


_REGEX_PREV_KW = {
    'return', 'case', 'throw', 'in', 'of', 'typeof', 'void', 'delete',
    'new', 'else', 'do', 'yield', 'await', 'export', 'default',
}
_REGEX_PREV_CH = set('=([{,;:!&|?~^+-*%<>')


def minify_js(code):
    """Safe stdlib-only JS comment & indentation stripper.
    Preserves strings, template literals (including nested ${...}), regex literals,
    and line breaks (so Automatic Semicolon Insertion can never be altered)."""
    out = []
    i, n = 0, len(code)
    prev_tok = ''      # last non-whitespace/non-comment token ('id', 'kw:<w>', 'ch:<c>', 'num', 'str')
    brace_stack = []   # 'tpl' when inside a ${...} interpolation, 'blk' for normal { ... }

    def can_start_regex():
        if not prev_tok:
            return True
        if prev_tok.startswith('kw:'):
            return prev_tok[3:] in _REGEX_PREV_KW
        if prev_tok.startswith('ch:'):
            return prev_tok[3:] in _REGEX_PREV_CH
        return False

    while i < n:
        c = code[i]
        # Single or double quoted string
        if c in ('"', "'"):
            j = i + 1
            while j < n:
                if code[j] == '\\':
                    j += 2
                    continue
                if code[j] == c:
                    j += 1
                    break
                j += 1
            out.append(code[i:j])
            prev_tok = 'str'
            i = j
            continue
        # Template literal (or resuming one after closing } of ${...})
        if c == '`':
            j = i + 1
            while j < n:
                if code[j] == '\\':
                    j += 2
                    continue
                if code[j] == '$' and j + 1 < n and code[j + 1] == '{':
                    j += 2
                    brace_stack.append('tpl')
                    out.append(code[i:j])
                    prev_tok = 'ch:{'
                    i = j
                    break
                if code[j] == '`':
                    j += 1
                    out.append(code[i:j])
                    prev_tok = 'str'
                    i = j
                    break
                j += 1
            else:
                out.append(code[i:n])
                i = n
            continue
        # Block comment
        if c == '/' and i + 1 < n and code[i + 1] == '*':
            j = code.find('*/', i + 2)
            chunk = code[i:(n if j < 0 else j + 2)]
            if '\n' in chunk:
                out.append('\n')
            else:
                out.append(' ')
            i = n if j < 0 else j + 2
            continue
        # Line comment
        if c == '/' and i + 1 < n and code[i + 1] == '/':
            j = code.find('\n', i + 2)
            i = n if j < 0 else j
            continue
        # Regex literal vs division
        if c == '/' and can_start_regex():
            j = i + 1
            in_cls = False
            while j < n:
                ch = code[j]
                if ch == '\\':
                    j += 2
                    continue
                if ch == '[':
                    in_cls = True
                elif ch == ']':
                    in_cls = False
                elif ch == '/' and not in_cls:
                    j += 1
                    while j < n and code[j].isalpha():
                        j += 1
                    break
                elif ch == '\n':
                    break
                j += 1
            out.append(code[i:j])
            prev_tok = 'str'
            i = j
            continue
        # Closing brace might resume a template literal
        if c == '}':
            if brace_stack and brace_stack[-1] == 'tpl':
                brace_stack.pop()
                j = i + 1
                while j < n:
                    if code[j] == '\\':
                        j += 2
                        continue
                    if code[j] == '$' and j + 1 < n and code[j + 1] == '{':
                        j += 2
                        brace_stack.append('tpl')
                        out.append(code[i:j])
                        prev_tok = 'ch:{'
                        i = j
                        break
                    if code[j] == '`':
                        j += 1
                        out.append(code[i:j])
                        prev_tok = 'str'
                        i = j
                        break
                    j += 1
                else:
                    out.append(code[i:n])
                    i = n
                continue
            if brace_stack:
                brace_stack.pop()
            out.append('}')
            prev_tok = 'ch:}'
            i += 1
            continue
        if c == '{':
            brace_stack.append('blk')
            out.append('{')
            prev_tok = 'ch:{'
            i += 1
            continue
        # Newlines (strip leading/trailing horizontal space on each line, drop empty lines)
        if c in '\r\n':
            while out and out[-1] in (' ', '\t'):
                out.pop()
            if out and out[-1] != '\n':
                out.append('\n')
            i += 1
            while i < n and code[i] in ' \t\r\n':
                i += 1
            continue
        # Horizontal whitespace
        if c in ' \t':
            j = i + 1
            while j < n and code[j] in ' \t':
                j += 1
            if out and out[-1] not in ('\n', ' '):
                out.append(' ')
            i = j
            continue
        # Identifier / keyword
        if c.isalpha() or c in ('_', '$'):
            j = i + 1
            while j < n and (code[j].isalnum() or code[j] in ('_', '$')):
                j += 1
            word = code[i:j]
            out.append(word)
            prev_tok = ('kw:' + word) if word in _REGEX_PREV_KW else 'id'
            i = j
            continue
        # Number
        if c.isdigit():
            j = i + 1
            while j < n and (code[j].isalnum() or code[j] in '._'):
                j += 1
            out.append(code[i:j])
            prev_tok = 'num'
            i = j
            continue
        # Punctuation / operators
        out.append(c)
        prev_tok = 'ch:' + c
        i += 1

    return ''.join(out).strip() + '\n'


# ---------- Read modular sources ----------
shell = read('src', 'index.html')
css_raw = read_dir('styles', '.css')
app_raw = read_dir('js', '.js')

core_data_parts = [
    read('src', 'data.js'),
    read('src', 'skills.js'),
    read('src', 'emblems.js'),
    read('src', 'names.js'),
    read('src', 'ics.js').replace('export function', 'function'),
]
core_data_raw = '\n'.join(core_data_parts)
rules_raw = read('src', 'rules.js') if os.path.exists(P('src', 'rules.js')) else ''
pdf_raw = read('src', 'roster-pdf.js') if os.path.exists(P('src', 'roster-pdf.js')) else ''
training_raw = read('src', 'training.js') if os.path.exists(P('src', 'training.js')) else ''

assert '/*@CSS@*/' in shell, 'src/index.html lost its /*@CSS@*/ marker'
assert '/*@DATA@*/' in shell, 'src/index.html lost its /*@DATA@*/ marker'
assert '/*@APP@*/' in shell, 'src/index.html lost its /*@APP@*/ marker'
assert '<style>/*@CSS@*/</style>\n</head>' in shell, 'src/index.html lost its <style>/*@CSS@*/</style>\\n</head> marker'
assert '/*@TRAINING@*/' in app_raw, 'src/js/ lost its /*@TRAINING@*/ marker'
assert '/*@LAZY@*/{}' in app_raw, 'src/js/ lost its /*@LAZY@*/{} marker'

# ---------- 1. Claude single-file build (build/claude/index.html) ----------
# Everything stays inlined so Playwright tests and single-file previews work identically.
shutil.rmtree(P('build', 'claude'), ignore_errors=True)
all_data_inline = '\n'.join(p for p in [core_data_raw, rules_raw, pdf_raw] if p).replace('</script', '<\\/script')
app_inline = '{\n' + app_raw.replace('/*@TRAINING@*/', training_raw).replace('</script', '<\\/script') + '\n}'
claude_html = (
    shell
    .replace('/*@CSS@*/', css_raw)
    .replace('/*@DATA@*/', all_data_inline)
    .replace('/*@APP@*/', app_inline)
)
for marker in ('/*@CSS@*/', '/*@DATA@*/', '/*@APP@*/', '/*@TRAINING@*/'):
    assert marker not in claude_html, f'Unreplaced marker in claude_html: {marker}'
write(P('build', 'claude', 'index.html'), claude_html)

# ---------- 2. Live Cloudflare Workers site (site/) ----------
# Split into minified, content-hashed external bundles + lazy-loaded Rules, Training & Roster PDF.
site = P('site')
shutil.rmtree(site, ignore_errors=True)
os.makedirs(site)

css_min = minify_css(css_raw)
data_min = minify_js(core_data_raw)
rules_min = minify_js(rules_raw) if rules_raw else ''
pdf_min = minify_js(pdf_raw) if pdf_raw else ''
training_min = minify_js(training_raw) if training_raw else ''

css_file = f'app.{short_hash(css_min)}.css'
data_file = f'data.{short_hash(data_min)}.js'
lazy_map = {}
if rules_min:
    rules_file = f'rules.{short_hash(rules_min)}.js'
    write(os.path.join(site, rules_file), rules_min)
    lazy_map['rules'] = rules_file
if pdf_min:
    pdf_file = f'roster-pdf.{short_hash(pdf_min)}.js'
    write(os.path.join(site, pdf_file), pdf_min)
    lazy_map['pdf'] = pdf_file
if training_min:
    training_file = f'training.{short_hash(training_min)}.js'
    write(os.path.join(site, training_file), training_min)
    lazy_map['training'] = training_file

app_site_src = (
    '{\n'
    + app_raw
        .replace('/*@LAZY@*/{}', json.dumps(lazy_map, separators=(',', ':')))
        .replace('/*@TRAINING@*/', '')
    + '\n}'
)
assert '/*@LAZY@*/{}' not in app_site_src and '/*@TRAINING@*/' not in app_site_src, 'Unreplaced marker in app_site_src'
app_min = minify_js(app_site_src)
app_file = f'app.{short_hash(app_min)}.js'

write(os.path.join(site, css_file), css_min)
write(os.path.join(site, data_file), data_min)
write(os.path.join(site, app_file), app_min)

fb_head = (
    f'<link rel="stylesheet" href="{css_file}">\n'
    '<script src="fb-config.js"></script>\n'
    '<script src="fb-boot.js"></script>\n'
    '<script type="module" src="fb-shim.js"></script>\n'
    '</head>'
)
site_html = (
    shell
    .replace('<style>/*@CSS@*/</style>\n</head>', fb_head, 1)
    .replace('<script>/*@DATA@*/</script>', f'<script src="{data_file}"></script>', 1)
    .replace('<script>/*@APP@*/</script>', f'<script src="{app_file}"></script>', 1)
)
for marker in ('/*@CSS@*/', '/*@DATA@*/', '/*@APP@*/'):
    assert marker not in site_html, f'Unreplaced marker in site_html: {marker}'
write(os.path.join(site, 'index.html'), site_html)

# Cloudflare Workers Static Assets cache & security headers
headers = """/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
/
  Cache-Control: public, max-age=0, must-revalidate
/index.html
  Cache-Control: public, max-age=0, must-revalidate
/app.*.css
  Cache-Control: public, max-age=31536000, immutable
/app.*.js
  Cache-Control: public, max-age=31536000, immutable
/data.*.js
  Cache-Control: public, max-age=31536000, immutable
/rules.*.js
  Cache-Control: public, max-age=31536000, immutable
/training.*.js
  Cache-Control: public, max-age=31536000, immutable
/roster-pdf.*.js
  Cache-Control: public, max-age=31536000, immutable
/*.webp
  Cache-Control: public, max-age=2592000
"""
write(os.path.join(site, '_headers'), headers)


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
print(f'Built site/ ({css_file}, {data_file}, {app_file}, lazy={list(lazy_map.values())}) and build/claude/')
