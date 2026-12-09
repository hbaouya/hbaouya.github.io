"""Adds the attack demonstrations (2, 4, 6, 8 robots) and a downloadable HTML file per document to the site. Re-runnable."""
import json, os, re, shutil
R = os.path.expanduser('~/work/sitem'); J = lambda *p: os.path.join(R, *p)
mine = json.load(open(os.path.expanduser('~/work/site3/data/site.json')))
d = json.load(open(J('data/site.json')))

# ---- attackDemos (paths in this site's convention)
a = json.loads(json.dumps(mine['attackDemos']))
for f in a['fleets']:
    n = f['robots']; f['pdf'] = f'./assets/pdf/3.0-attacks-{n}-robots.pdf'; f['html'] = f'./assets/html/3.0-attacks-{n}-robots.html'
a['actions'] = [{'label': 'Download as PDF', 'href': './assets/pdf/3.0-attacks-overview.pdf', 'download': True}, {'label': 'Download as HTML file', 'href': './assets/html/3.0-attacks-overview.html', 'download': True},
                {'label': 'Security scenarios', 'href': './demos.html#security'}, {'label': 'Security tutorials', 'href': './security.html#tutorials'}]
for blk in a['reproduce']:
    if 'text' in blk: blk['text'] = blk['text'].replace('./tutorials.html#v3.0', './security.html#tutorials')
d['attackDemos'] = a

# ---- navigation, demos page, versions
if not any(n['href'] == './attacks.html' for n in d['nav']):
    i = [n['href'] for n in d['nav']].index('./demos.html'); d['nav'].insert(i + 1, {'label': 'Attacks', 'href': './attacks.html'})
m = d['demos']
m['actions'] = [x for x in m['actions'] if x['href'] != './attacks.html']
m['actions'].insert(2, {'label': 'Attacks on 2 to 8 robots', 'href': './attacks.html'})
m['summary'] = [r for r in m['summary'] if 'attack runs' not in r[1]]
fl = a['fleets']
runs = sum(len(f['runs']) + len(f['combined']) for f in fl)
landed = sum(f['landed'] for f in fl); stopped = sum(f['stopped'] for f in fl)
m['summary'].append(['3.0', f'<a href="./attacks.html">{runs} attack runs</a>: 14 techniques without and with their defence, and six attackers at once, on each fleet', '2, 4, 6, 8', '6 of 6 (S, T, R, I, D, E)',
                     '1 attacker per run (14 techniques), 6 in the combined runs', f'{landed} of 56 attacks land without defence; {stopped} of 56 are blocked or detected with it',
                     'with 8 robots edit-order never strikes (no order is pending); combined runs: 6 of 6 land without defence, 6 of 6 stopped with every defence'])
for r in m['fleets']:
    if r['version'] == '3.0': r['attacks'] = f'./attacks.html?robots={r["robots"]}'
m['fleetCaption'] = re.sub(r' The 3\.0 rows.*$', '', m['fleetCaption']) + (' The 3.0 rows were measured with version 3.0 without attacker (the baseline of the <a href="./attacks.html">attack demonstrations</a>): '
    + ', '.join(f'{f["robots"]} robots {f["baseline"]["seconds"]} s' for f in fl) + ', the same figures as 2.0.')
v3 = d['site']['versions'][0]
v3['demos'] = re.sub(r'\s*<br>.*$', '', v3['demos']) + '<br>' + f'{runs} attack runs on 2, 4, 6 and 8 robots (<a href="./attacks.html">details</a>)'
v3['docs'] = [x for x in v3['docs'] if 'attacks' not in x['html']]
v3['docs'].append({'title': 'Attack demonstrations: all fleets (matrix)', 'html': './attacks.html', 'pdf': './assets/pdf/3.0-attacks-overview.pdf'})
for f in fl:
    v3['docs'].append({'title': f'Attack demonstrations: {f["robots"]} robots', 'html': f'./attacks.html?robots={f["robots"]}', 'pdf': f['pdf']})
# HTML file per document, next to its PDF folder: X/assets/pdf/N.pdf -> X/assets/html/N.html
for v in d['site']['versions']:
    for x in v['docs']:
        x['file'] = x['pdf'].replace('/assets/pdf/', '/assets/html/')[:-4] + '.html'
for dd in d['docs'].values():
    if dd.get('pdf'): dd['file'] = dd['pdf'].replace('/assets/pdf/', '/assets/html/')[:-4] + '.html'
json.dump(d, open(J('data/site.json'), 'w'), indent=1, ensure_ascii=False)
# same versions list in the archives (their paths are ../)
for sub in ('v1', 'v2'):
    s = json.load(open(J(sub, 'data/site.json')))
    for vs in s['site']['versions']:
        for x in vs.get('docs', []):
            if x.get('pdf'): x['file'] = x['pdf'].replace('/assets/pdf/', '/assets/html/')[:-4] + '.html'
    vs0 = s['site']['versions'][0]
    if vs0['id'] == '3.0':
        root = d['site']['versions'][0]
        vs0['demos'] = root['demos'].replace('./', '../')
        vs0['docs'] = [{k: (val.replace('./', '../', 1) if isinstance(val, str) and val.startswith('./') else val) for k, val in x.items()} for x in root['docs']]
    json.dump(s, open(J(sub, 'data/site.json'), 'w'), indent=1, ensure_ascii=False)

# ---- shell, renderer, styles
shutil.copy(J('demos.html'), J('attacks.html'))
s = open(J('attacks.html')).read(); open(J('attacks.html'), 'w').write(s.replace('data-page="demos"', 'data-page="attacks"'))
js = open(J('assets/app.js')).read()
if 'pages.attacks' not in js:
    src = open(os.path.expanduser('~/work/site3/assets/app.js')).read()
    part = src[src.index('  // demonstrations of the 14 attack techniques'):src.index('  // ------------------------------------------------------------------ chrome')]
    part = part.replace("function verdictTag(v) { return v ? '<span class=\"vd vd-' + esc(v.toLowerCase()) + '\">' + esc(v) + '</span>' : ''; }",
                        "function verdictTag(v) { return v ? verdict(v) : ''; }")
    part = part.replace("{ label: 'PDF', href: fleet.pdf, download: true }, { label: 'HTML file', href: fleet.html, download: true }",
                        "{ label: 'Download as PDF', href: fleet.pdf, download: true }, { label: 'Download as HTML file', href: fleet.html, download: true }")
    js = js.replace('  // every version: tutorials (HTML and PDF)', part + '  // every version: tutorials (HTML and PDF)')
    # versions page: third column "HTML file"
    js = js.replace("<th>Tutorial or guide</th><th>Read online</th><th>PDF</th>", "<th>Tutorial or guide</th><th>Read online</th><th>PDF</th><th>HTML file</th>")
    js = js.replace("pdfLink(t.pdf) + (t.pages ? ' <span class=\"muted\">' + t.pages + '</span>' : '') + '</td></tr>'",
                    "pdfLink(t.pdf) + (t.pages ? ' <span class=\"muted\">' + t.pages + '</span>' : '') + '</td><td>' + (t.file ? '<a class=\"pdf\" href=\"' + esc(t.file) + '\" download>HTML</a>' : '') + '</td></tr>'")
    # doc pages: HTML file next to the PDF
    js = js.replace("[{ label: 'Download as PDF', href: x.pdf, primary: true, download: true }, { label: 'All security tutorials'",
                    "[{ label: 'Download as PDF', href: x.pdf, primary: true, download: true }, { label: 'Download as HTML file', href: x.file, download: true }, { label: 'All security tutorials'")
    # demos fleet table: link to the attacks on that fleet
    js = js.replace("'</td><td class=\"num\">' + r.charges + '</td><td>' + pdfLink(r.pdf) + '</td></tr>'",
                    "'</td><td class=\"num\">' + r.charges + '</td><td>' + pdfLink(r.pdf) + (r.attacks ? ' <a href=\"' + esc(r.attacks) + '\">attacks</a>' : '') + '</td></tr>'")
    open(J('assets/app.js'), 'w').write(js)
css = open(J('assets/style.css')).read()
if 'attack-runs' not in css:
    css += """
/* 3.0 attack demonstrations (attacks.html) */
.tut-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 21rem), 1fr)); gap: 1rem; margin: 0.6rem 0 1.4rem; }
.tut { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 1.1rem 1.2rem; display: grid; gap: 0.45rem; align-content: start; min-width: 0; }
.tut h4 { margin: 0; font: 600 1.05rem/1.3 var(--font-display); }
.tut p { margin: 0; }
.tut ul { margin: 0; padding-left: 1.1rem; }
.small { font-size: 0.88rem; }
.vd-none { color: var(--muted); }
.attack-matrix td { white-space: nowrap; }
table.attack-runs { font-size: .82rem; }
table.attack-runs th, table.attack-runs td { padding: .45rem .5rem; }
table.attack-runs code, table.attack-runs td.num { white-space: nowrap; }
@media print { .tut { break-inside: avoid; } table.attack-runs, table.attack-matrix { font-size: 7.5pt !important; } table.attack-runs th, table.attack-runs td { padding: 3px 4px !important; } }
"""
    open(J('assets/style.css'), 'w').write(css)
for sub in ('v1', 'v2'):
    for f in ('app.js', 'style.css'): shutil.copy(J('assets', f), J(sub, 'assets', f))

# ---- list of documents to export: every docs entry of every version
docs = []
for v in d['site']['versions']:
    for x in v['docs']:
        docs.append({'url': x['html'][2:], 'pdf': x['pdf'][2:], 'html': x['file'][2:], 'title': x['title']})
json.dump(docs, open(J('tools/docs.json'), 'w'), indent=1)
print('ok', len(docs), 'documents', runs, 'attack runs')
