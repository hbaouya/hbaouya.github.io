#!/usr/bin/env python3
"""Step definitions of the Gherkin examples.

Reads the Java step definitions (the built-in steps of the framework and the steps written in the example projects),
writes for each version of the site:
  <site>/assets/steps/index.json   every definition: keyword, Cucumber expression, regular expression, class, method,
                                   Java file and line, source code of the method
  <site>/assets/steps/*.java       the Java files themselves
and checks that every step of every Gherkin example of that site has a definition.

With --projects it also adds to every example project zip of assets/projects/:
  features/STEP-DEFINITIONS.md                    each step of each .feature file -> its Java method (file:line)
  features/step-definitions/<Class>.java          read-only copies of the built-in step classes (not compiled:
                                                  only features/steps/ is compiled by the Scenarios page)

usage: python3 tools/step_defs.py --src3 <3.0 framework> --src2 <2.0 framework> [--projects3 dir] [--projects2 dir]
"""
import argparse, glob, html, json, os, re, shutil, sys, tempfile, zipfile

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ANN = re.compile(r'^\s*@(Given|When|Then|And|But)\(\s*"((?:[^"\\]|\\.)*)"\s*\)')
KW = r'(?:Given|When|Then|And|But|\*)'
STEP_LINE = re.compile(r'^\s*(' + KW + r')\s+(.*\S)\s*$')


def expr_to_regex(expr):
    """Cucumber expression -> regular expression (same syntax in Python and JavaScript)."""
    out, i = [], 0
    params = {'int': r'(-?\d+)', 'float': r'(-?\d+(?:\.\d+)?)', 'word': r'([^\s]+)', 'string': r'("[^"]*"|\'[^\']*\')',
              '': r'(.*)', 'double': r'(-?\d+(?:\.\d+)?)', 'long': r'(-?\d+)'}
    tokens = []
    while i < len(expr):
        c = expr[i]
        if c == '\\' and i + 1 < len(expr):
            tokens.append(re.escape(expr[i + 1])); i += 2; continue
        if c == '{':
            j = expr.index('}', i); tokens.append(params.get(expr[i + 1:j], r'(.*)')); i = j + 1; continue
        if c == '(':
            j = expr.index(')', i); tokens.append('(?:' + re.escape(expr[i + 1:j]) + ')?'); i = j + 1; continue
        tokens.append(c); i += 1
    # alternation a/b between words: done on the literal text
    s = ''
    lit = ''
    for t in tokens:
        if len(t) == 1:
            lit += t
        else:
            s += alt(lit) + t; lit = ''
    s += alt(lit)
    return '^' + s + '$'


def alt(lit):
    parts = re.split(r'(\s+)', lit)
    r = ''
    for p in parts:
        if '/' in p and not p.isspace():
            r += '(?:' + '|'.join(re.escape(x) for x in p.split('/')) + ')'
        else:
            r += re.escape(p).replace('\\ ', ' ')
    return r


def parse_java(path, url):
    lines = open(path, encoding='utf-8').read().split('\n')
    cls = os.path.basename(path)[:-5]
    defs = []
    for n, l in enumerate(lines):
        m = ANN.match(l)
        if not m:
            continue
        kw, expr = m.group(1), m.group(2).replace('\\"', '"').replace('\\\\', '\\')
        # the method: next line that is not an annotation, then its body by braces
        k = n + 1
        while k < len(lines) and lines[k].strip().startswith('@'):
            k += 1
        sig = lines[k].strip()
        depth, body, started = 0, [], False
        for q in range(n, len(lines)):
            body.append(lines[q])
            if q >= k:
                depth += lines[q].count('{') - lines[q].count('}')
                started = started or '{' in lines[q]
                if started and depth <= 0:
                    break
        ind = min((len(b) - len(b.lstrip()) for b in body if b.strip()), default=0)
        meth = re.search(r'(\w+)\s*\(', sig.split('throws')[0])
        defs.append({'kw': kw, 'expr': expr, 're': expr_to_regex(expr), 'cls': cls,
                     'method': meth.group(1) if meth else '?', 'sig': sig.rstrip('{ ').strip(),
                     'file': url, 'line': n + 1, 'code': '\n'.join(b[ind:] for b in body)})
    return defs


def steps_of(text):
    """Steps of a Gherkin text; Scenario Outline placeholders are replaced by the first row of Examples."""
    lines = text.split('\n')
    res, block = [], []
    # Examples: header + first row for each outline
    ex = {}
    for n, l in enumerate(lines):
        if re.match(r'^\s*Examples:', l):
            rows = [r for r in lines[n + 1:n + 4] if r.strip().startswith('|')]
            if len(rows) >= 2:
                h = [c.strip() for c in rows[0].strip().strip('|').split('|')]
                v = [c.strip() for c in rows[1].strip().strip('|').split('|')]
                ex.update(dict(zip(h, v)))
    for n, l in enumerate(lines):
        m = STEP_LINE.match(l)
        if m and not l.strip().startswith('#'):
            t = re.sub(r'<(\w+)>', lambda mm: ex.get(mm.group(1), mm.group(0)), m.group(2))
            res.append((n + 1, m.group(1), m.group(2), t))
    return res


def match(defs, text):
    hits = [d for d in defs if re.match(d['re'], text)]
    return hits


def is_gherkin(text):
    return bool(re.search(r'^\s*(Feature|Scenario|Scenario Outline|Background|Rule):', text, re.M)) or \
        len([1 for l in text.split('\n') if STEP_LINE.match(l) and re.match(r'^\s*(Given|When|Then)\b', l)]) >= 1


def build(site_dir, java_files, label):
    out = os.path.join(site_dir, 'assets', 'steps')
    if os.path.isdir(out):
        shutil.rmtree(out)
    os.makedirs(out)
    defs = []
    for origin, f in java_files:
        name = os.path.basename(f)
        shutil.copy(f, os.path.join(out, name))
        for d in parse_java(f, './assets/steps/' + name):
            d['origin'] = origin
            defs.append(d)
    json.dump({'version': label, 'definitions': defs}, open(os.path.join(out, 'index.json'), 'w'), indent=1)
    print(label, len(defs), 'step definitions from', len(java_files), 'Java files')
    return defs


def check_site(site_dir, defs):
    """Every Gherkin text of site.json and every .feature file of the site: steps without a definition."""
    texts = []
    d = json.load(open(os.path.join(site_dir, 'data', 'site.json')))

    def walk(o, p):
        if isinstance(o, dict):
            for k, v in o.items():
                walk(v, p + '.' + k)
        elif isinstance(o, list):
            for i, v in enumerate(o):
                walk(v, '%s[%d]' % (p, i))
        elif isinstance(o, str):
            if '<pre' in o:
                for blk in re.findall(r'<pre[^>]*>(.*?)</pre>', o, re.S):
                    t = html.unescape(re.sub(r'<[^>]+>', '', blk))
                    if is_gherkin(t):
                        texts.append((p, t))
            elif p.endswith(('.text', '.source')) and is_gherkin(o) and STEP_LINE.match(o.split('\n')[0] if not re.match(r'\s*(@|Feature|Scenario|#)', o) else '  Given x'):
                texts.append((p, o))
    walk(d, '')
    for f in glob.glob(os.path.join(site_dir, 'assets', '**', '*.feature'), recursive=True):
        texts.append((os.path.relpath(f, site_dir), open(f, encoding='utf-8').read()))
    local = []
    def jwalk(o):
        if isinstance(o, dict):
            for v in o.values(): jwalk(v)
        elif isinstance(o, list):
            for v in o: jwalk(v)
        elif isinstance(o, str) and re.search(r'@(Given|When|Then)\("', o) and 'class ' in o:
            tf = tempfile.NamedTemporaryFile('w', suffix='.java', delete=False); tf.write(o); tf.close()
            local.extend(parse_java(tf.name, 'page')); os.unlink(tf.name)
    jwalk(d)
    defs = defs + local
    undefined = []
    n = 0
    for where, t in texts:
        for line, kw, raw, s in steps_of(t):
            n += 1
            if not match(defs, s):
                undefined.append((where, line, raw))
    return n, undefined


def project_md(proj_dir, defs):
    feats = sorted(glob.glob(os.path.join(proj_dir, 'features', '**', '*.feature'), recursive=True))
    md = ['# Step definitions of this project', '',
          'Every step of every `.feature` file of this project and the Java method that runs it.', '',
          '- Built-in steps: classes of the BRAIN-IoT framework (bundle `org.verimag.brainiot.validation`). A read-only copy of',
          '  each class is in `features/step-definitions/` so that you can read them; that folder is not compiled.',
          '- Project steps: your own Java classes in `features/steps/`, compiled by the Scenarios page at every validation.', '']
    undefined = []
    for f in feats:
        rel = os.path.relpath(f, proj_dir)
        md += ['## ' + rel, '', '| Line | Step | Definition |', '|---|---|---|']
        for line, kw, raw, s in steps_of(open(f, encoding='utf-8').read()):
            h = match(defs, s)
            if h:
                x = h[0]
                loc = ('features/steps/' if x['origin'] == 'project' else 'features/step-definitions/') + x['cls'] + '.java'
                md.append('| %d | %s %s | `@%s("%s")` %s.%s (%s:%d) |' % (line, kw, raw.replace('|', '\\|'), x['kw'],
                          x['expr'].replace('|', '\\|'), x['cls'], x['method'], loc, x['line']))
            else:
                undefined.append((rel, line, raw))
                md.append('| %d | %s %s | **no definition yet** (to write in features/steps/) |' % (line, kw, raw.replace('|', '\\|')))
        md.append('')
    return '\n'.join(md), undefined


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--src3', required=True)
    ap.add_argument('--src2', required=True)
    ap.add_argument('--projects3')
    ap.add_argument('--projects2')
    ap.add_argument('--extra3', nargs='*', default=[])
    ap.add_argument('--extra2', nargs='*', default=[])
    a = ap.parse_args()
    rel = 'bundles/org.verimag.brainiot.validation/src/org/verimag/brainiot/validation/steps'
    report = {}
    for label, src, projects, extra, site_dir in (('3.0', a.src3, a.projects3, a.extra3, SITE),
                                                  ('2.0', a.src2, a.projects2, a.extra2, os.path.join(SITE, 'v2'))):
        builtin = sorted(f for f in glob.glob(os.path.join(src, rel, '*.java')) if ANN.search(open(f).read()) or re.search(r'@(Given|When|Then)\(', open(f).read()))
        proj = {}
        for f in sorted(glob.glob(os.path.join(projects or '/nonexistent', '*', 'features', 'steps', '*.java'))) + list(extra):
            proj.setdefault(os.path.basename(f), f)
        files = [('builtin', f) for f in builtin] + [('project', f) for f in proj.values()]
        defs = build(site_dir, files, label)
        if projects:
            # the .feature files of the examples, shown with their step definitions on steps.html
            fdir = os.path.join(site_dir, 'assets', 'features')
            shutil.rmtree(fdir, ignore_errors=True)
            feats = []
            for pname in ('warehouse-under-attack', 'warehouse-2-robots', 'lab-solution'):
                base = os.path.join(projects, pname, 'features')
                for f in sorted(glob.glob(os.path.join(base, '**', '*.feature'), recursive=True)):
                    frel = os.path.relpath(f, base)
                    if any(x['rel'] == frel for x in feats):
                        continue
                    os.makedirs(os.path.dirname(os.path.join(fdir, frel)), exist_ok=True)
                    shutil.copy(f, os.path.join(fdir, frel))
                    feats.append({'rel': frel, 'name': 'features/' + frel, 'file': './assets/features/' + frel, 'project': pname})
            idx = json.load(open(os.path.join(site_dir, 'assets', 'steps', 'index.json')))
            idx['features'] = feats
            json.dump(idx, open(os.path.join(site_dir, 'assets', 'steps', 'index.json'), 'w'), indent=1)
            print(label, len(feats), 'feature files for steps.html')
        n, und = check_site(site_dir, defs)
        print(label, n, 'steps in the Gherkin examples of the site,', len(und), 'without definition')
        for u in und:
            print('   undefined:', u)
        report[label] = {'steps': n, 'undefined': und}
        if projects:
            builtin_defs = [d for d in defs if d['origin'] == 'builtin']
            for z in sorted(glob.glob(os.path.join(site_dir, 'assets', 'projects', '*.zip'))):
                name = os.path.basename(z)[:-4]
                src_dir = os.path.join(projects, name)
                if not os.path.isdir(src_dir):
                    print('   no exported project for', name); continue
                tmp = tempfile.mkdtemp()
                shutil.copytree(src_dir, os.path.join(tmp, name))
                pd = os.path.join(tmp, name)
                sd = os.path.join(pd, 'features', 'step-definitions')
                os.makedirs(sd, exist_ok=True)
                for o, f in files:
                    if o == 'builtin':
                        shutil.copy(f, sd)
                own = [d for f in glob.glob(os.path.join(pd, 'features', 'steps', '*.java')) for d in parse_java(f, '')]
                for d in own:
                    d['origin'] = 'project'
                md, und = project_md(pd, builtin_defs + own)
                open(os.path.join(pd, 'features', 'STEP-DEFINITIONS.md'), 'w').write(md)
                for r in ('bin', 'reports'):
                    shutil.rmtree(os.path.join(pd, r), ignore_errors=True)
                os.remove(z)
                with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
                    for root, _, fs in os.walk(pd):
                        for f in sorted(fs):
                            p = os.path.join(root, f)
                            zf.write(p, os.path.relpath(p, tmp))
                shutil.rmtree(tmp)
                print('   %-26s %d steps without definition %s' % (name + '.zip', len(und), und[:3]))
    json.dump(report, open(os.path.join(SITE, 'tools', 'step-defs-report.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
