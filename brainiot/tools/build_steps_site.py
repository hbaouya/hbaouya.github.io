#!/usr/bin/env python3
"""Adds the Step definitions page (steps.html, key stepsPage) and its menu entry to the 3.0 and 2.0 sites,
and the step definition facts to the example project cards. Run after tools/step_defs.py."""
import json, os, re, shutil, zipfile
SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def how(ver):
    return [
        {'type': 'p', 'text': 'A Gherkin step is plain English. It runs because a Java method carries an annotation whose <b>Cucumber expression</b> matches the step text: <code>@Then("robot {word} charges at least {int} time(s)")</code> matches <code>Then robot rb1 charges at least 1 time</code>, with <code>rb1</code> and <code>1</code> passed to the method. Every Gherkin example of this site is followed by a <b>Step definitions</b> table that gives, for each step, the annotation, the Java method, its file and line, and the code of the method.'},
        {'type': 'list', 'items': [
            {'title': 'Built-in steps', 'text': 'Classes of the framework (bundle <code>org.verimag.brainiot.validation</code>): <code>WarehouseSteps</code>' + (' and <code>SecuritySteps</code> (STRIDE attackers and defences)' if ver == '3.0' else '') + '. You use them without writing any Java.'},
            {'title': 'Project steps', 'text': 'Your own classes in <code>features/steps/</code> of the robot project, compiled by the Scenarios page at every validation: <code>CustomSteps</code> in every example project, <code>LabSteps</code> in the lab solution' + (', <code>SecurityLabSteps</code> and <code>SpyPosition</code> in the warehouse under attack' if ver == '3.0' else '') + '.'},
            {'title': 'In every example project', 'text': 'Each project zip of the Download and Testing pages contains <code>features/STEP-DEFINITIONS.md</code>: every step of every <code>.feature</code> file of the project with the Java method that runs it (file and line). The built-in classes are copied, read-only, in <code>features/step-definitions/</code>; that folder is not compiled, only <code>features/steps/</code> is.'},
            {'title': 'A step without definition', 'text': 'The Scenarios page reports it as <em>undefined</em> and proposes the Java skeleton to paste in <code>features/steps/</code> (Lab 2). On this site, such a step is shown in red in the Step definitions table.'}]}]

def page(ver):
    return {'eyebrow': 'Gherkin, version ' + ver, 'title': 'Step definitions',
            'lead': 'Every Gherkin step of the examples, the labs and the example projects, with the Java method that runs it.',
            'actions': [{'label': 'Testing with Gherkin', 'href': './testing.html', 'primary': True}, {'label': 'Test results', 'href': ('./' if ver == '3.0' else '../') + 'tests.html'}],
            'howTitle': 'How it works', 'howHeading': 'From a Gherkin step to a Java method', 'how': how(ver),
            'howIntro': '',
            'featuresHeading': 'The feature files of the example projects',
            'featuresIntro': 'The <code>.feature</code> files shipped in the example projects of version ' + ver + ', each followed by the step definitions of its steps.'}

def size(p):
    n = os.path.getsize(p)
    return '%d KB' % round(n / 1024)

for ver, sub in (('3.0', ''), ('2.0', 'v2')):
    base = os.path.join(SITE, sub)
    f = os.path.join(base, 'data', 'site.json')
    d = json.load(open(f))
    d['stepsPage'] = page(ver)
    nav = d['nav']
    # remove duplicates
    seen, nn = set(), []
    for n in nav:
        k = n.get('href') or 'fleets'
        if k in seen:
            continue
        seen.add(k); nn.append(n)
    nav = nn
    if not any(n.get('href') == './steps.html' for n in nav):
        i = next(i for i, n in enumerate(nav) if n.get('href') == './testing.html')
        nav.insert(i + 1, {'label': 'Step definitions', 'href': './steps.html'})
    d['nav'] = nav
    # project cards: step definition facts, sizes, the 3.0 project under attack
    for s in d['testing']['sections']:
        for b in s.get('blocks', []):
            if b.get('type') != 'projects':
                continue
            if ver == '3.0' and not any(p['name'] == 'warehouse-under-attack' for p in b['items']):
                b['items'].append({'name': 'warehouse-under-attack', 'text': '2 robots, 2 carts, 4 orders and six attackers, one per STRIDE threat (mallory, trudy, randy, eve, dolly, oscar). The project of the security labs (TP 5 to 13).',
                                   'facts': [{'label': 'Robots', 'value': '2'}, {'label': 'Attackers', 'value': '6'}],
                                   'href': './assets/projects/warehouse-under-attack.zip', 'file': 'warehouse-under-attack.zip'})
            for p in b['items']:
                z = os.path.join(base, p['href'][2:])
                p['size'] = size(z)
                with zipfile.ZipFile(z) as zf:
                    names = zf.namelist()
                    md = zf.read(p['name'] + '/features/STEP-DEFINITIONS.md').decode()
                feats = [x for x in names if x.endswith('.feature')]
                own = [os.path.basename(x) for x in names if '/features/steps/' in x and x.endswith('.java')]
                nsteps = len(re.findall(r'^\| \d+ \|', md, re.M))
                und = md.count('no definition yet')
                p['facts'] = [x for x in p.get('facts', []) if x['label'] not in ('Feature files', 'Step definitions')]
                p['facts'].append({'label': 'Feature files', 'value': str(len(feats))})
                p['facts'].append({'label': 'Step definitions', 'value': '%d steps, %s' % (nsteps, 'all defined' if und == 0 else '%d to write' % und)})
                p['stepdefs'] = 'Gherkin with its step definitions: <code>features/STEP-DEFINITIONS.md</code> maps each step to its Java method; project steps in <code>features/steps/</code> (' + ', '.join(own) + '); built-in steps (read-only copy) in <code>features/step-definitions/</code>.'
    json.dump(d, open(f, 'w'), indent=1, ensure_ascii=False)
    shell = open(os.path.join(base, 'tutorial.html')).read().replace('data-page="tutorial"', 'data-page="steps"')
    open(os.path.join(base, 'steps.html'), 'w').write(shell)
    print(ver, 'ok', [n.get('label') for n in nav])
