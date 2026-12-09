"""Renders every tutorial and demonstration page listed in tools/docs.json (written by build_v3.py)
into docs/vX/NAME.html (self-contained: CSS inlined, images embedded, no script) and docs/vX/NAME.pdf.
Usage: python3 tools/render_docs.py [--pdf] [filter]   (--pdf also prints the PDF; by default only the HTML file is written)   (needs google-chrome; starts its own HTTP server)"""
import json, os, re, sys, base64, subprocess, mimetypes, threading, http.server, functools, posixpath
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PORT = 8767
CHROME = ['google-chrome', '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--virtual-time-budget=8000']
Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()

def data_uri(path):
    mt = mimetypes.guess_type(path)[0] or 'application/octet-stream'
    return 'data:%s;base64,%s' % (mt, base64.b64encode(open(path, 'rb').read()).decode())

def standalone(dom, pagedir, url, title):
    dom = re.sub(r'<script\b.*?</script>', '', dom, flags=re.S)
    dom = re.sub(r'<header class="topbar".*?</header>', '', dom, flags=re.S)
    dom = re.sub(r'<footer id="site-footer".*?</footer>', '', dom, flags=re.S)
    dom = re.sub(r'<noscript>.*?</noscript>', '', dom, flags=re.S)
    css = open(os.path.join(pagedir, 'assets/style.css')).read()
    dom = re.sub(r'<link rel="stylesheet" href="\./assets/style\.css">', '<style>' + css.replace('\\', '\\\\') + '</style>', dom)
    dom = re.sub(r'<link rel="icon"[^>]*>', '', dom)
    def img(m):
        p = os.path.normpath(os.path.join(pagedir, m.group(2)))
        return m.group(1) + (data_uri(p) if os.path.isfile(p) else m.group(2)) + m.group(3)
    dom = re.sub(r'(<img\b[^>]*?\bsrc=")(\./[^"]+)(")', img, dom)
    # links to other pages of the site cannot work offline: point them at the page they came from
    def link(m):
        h = m.group(2)
        if h.startswith('#') or re.match(r'^[a-z]+:', h): return m.group(0)
        return m.group(1) + 'SITE/' + posixpath.normpath(posixpath.join(posixpath.dirname(url), h)).lstrip('./') + m.group(3)
    dom = re.sub(r'(<a\b[^>]*?\bhref=")([^"]+)(")', link, dom)
    dom = dom.replace(' download aria-disabled="true"', '').replace(' download>', '>')
    note = ('<div style="background:#0f2b3d;color:#fff;font:14px/1.4 sans-serif;padding:.6rem 1rem">' + title +
            ' &middot; Robots Orchestration for BrainIoT Project. Offline copy of the page <code>' + url + '</code>; its links to other pages work when it sits in the docs folder of the website.</div>')
    return dom.replace('<main id="app">', note + '<main id="app">', 1)

docs = json.load(open(os.path.join(ROOT, 'tools/docs.json')))
args = [x for x in sys.argv[1:] if x != '--pdf']; WANT_PDF = '--pdf' in sys.argv
flt = args[0] if args else ''
for d in docs:
    if flt not in d['url'] + d['pdf']: continue
    url = 'http://127.0.0.1:%d/%s' % (PORT, d['url'])
    for k in ('html', 'pdf'): os.makedirs(os.path.dirname(os.path.join(ROOT, d[k])), exist_ok=True)
    dom = subprocess.run(CHROME + ['--dump-dom', url], capture_output=True, text=True, timeout=180).stdout
    if 'id="app"' not in dom or 'needs JavaScript' in dom and '<h1' not in dom:
        print('FAILED', d['url']); continue
    pagedir = os.path.join(ROOT, d['url'].split('/')[0]) if d['url'].startswith(('v1/', 'v2/')) else ROOT
    out = standalone(dom, pagedir, d['url'], d['title'])
    up = '../' * d['html'].count('/')
    out = out.replace('href="SITE/', 'href="' + up)  # from the folder of the file to the site root
    out = re.sub(r'<details(?![^>]*\bopen)', '<details open', out)
    open(os.path.join(ROOT, d['html']), 'w').write(out)
    if WANT_PDF:
        tmp = os.path.join(ROOT, '_print.html')  # print the page with every <details> open
        page = re.sub(r'<details(?![^>]*\bopen)', '<details open', re.sub(r'<script\b.*?</script>', '', dom, flags=re.S))
        open(tmp, 'w').write(page.replace('<head>', '<head><base href="http://127.0.0.1:%d/%s">' % (PORT, d['url']), 1))
        subprocess.run(CHROME + ['--no-pdf-header-footer', '--print-to-pdf=' + os.path.join(ROOT, d['pdf']), 'http://127.0.0.1:%d/_print.html' % PORT], capture_output=True, timeout=180)
        os.remove(tmp)
    print('%-38s %5d KB html' % (d['url'], os.path.getsize(os.path.join(ROOT, d['html'])) // 1000) + (' %5d KB pdf' % (os.path.getsize(os.path.join(ROOT, d['pdf'])) // 1000) if WANT_PDF else ''))
srv.shutdown()
