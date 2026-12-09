#!/usr/bin/env python3
"""Writes the Test results page (tests.html, key testsPage of the root site.json) and its menu entries.
usage: python3 tools/build_tests_page.py [--log1 build.log] [--log2 build.log] [--log3 build.log]
The logs are the outputs of `xvfb-run -a mvn -B -o verify -DskipMwe2=true` on the source zip of each version."""
import argparse, json, os, re
SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = './assets/img/tests/'

def parse(log):
    if not log or not os.path.exists(log):
        return None
    t = open(log, errors='replace').read()
    tot = re.findall(r'^(?:\[(?:INFO|WARNING|ERROR)\] )?Tests run: (\d+), Failures: (\d+), Errors: (\d+), Skipped: (\d+)\s*$', t, re.M)
    if not tot:
        return None
    n, f, e, s = map(int, tot[-1])
    failed = sorted(set(re.findall(r'^([\w.]+Test)\.(\w+) -- Time elapsed: [\d.]+ s <<< (?:FAILURE|ERROR)!', t, re.M)))
    classes = len(set(re.findall(r' -- in (org\.verimag[\w.]+)', t)))
    return {'run': n, 'failed': f + e, 'skipped': s, 'passed': n - f - e - s, 'failing': ['%s.%s' % (c.split('.')[-1], m) for c, m in failed], 'classes': classes}

def build_cell(r, date):
    if not r:
        return 'not run'
    s = '<b>%d of %d tests pass</b> (%s)' % (r['passed'], r['run'], date)
    if r['failing']:
        s += '<br>failing: ' + ', '.join('<code>%s</code>' % x for x in r['failing'])
    return s

def fig(name, title, caption):
    return {'image': IMG + name, 'title': title, 'caption': caption}

ap = argparse.ArgumentParser()
for v in '123':
    ap.add_argument('--log' + v)
ap.add_argument('--date', default='9 December 2026')
a = ap.parse_args()
r1, r2, r3 = parse(a.log1), parse(a.log2), parse(a.log3)
pre = 'WorkbenchUiTest.editorViewsAndLiveSimulation'

def note(r):
    if r and r['failing'] == [pre]:
        return ' The only failing test, <code>WorkbenchUiTest</code>, has failed since before version 1.0 was published (it checks the editor views in a headless workbench); the same views were checked by hand in the screenshots below.'
    return ''

page = {
  'eyebrow': 'Quality', 'title': 'Test results',
  'lead': 'What was tested on each version, how, and what the screen showed. Every screenshot comes from a <b>clean Eclipse IDE 2024-06</b> in which the update site downloaded from this website was installed, then a project was created with the wizard or imported from the example projects of this website.',
  'actions': [{'label': 'Step definitions', 'href': './steps.html', 'primary': True}, {'label': 'Download', 'href': './download.html'}],
  'toc': [{'id': 'how', 'label': 'How'}, {'id': 'summary', 'label': 'Summary'}, {'id': 'v1', 'label': 'Version 1.0'}, {'id': 'v2', 'label': 'Version 2.0'}, {'id': 'v3', 'label': 'Version 3.0'}],
  'sections': [
    {'id': 'how', 'eyebrow': 'Method', 'title': 'How the tests were run', 'blocks': [
      {'type': 'steps', 'items': [
        {'title': 'A clean Eclipse', 'text': 'Eclipse 2024-06 with the platform, JDT, PDE, EMF and Xtext only (the content of <em>Eclipse IDE for Java and DSL Developers</em>), assembled from the Eclipse release repository. No BRAIN-IoT plugin was present.'},
        {'title': 'Install from this website', 'text': 'The update site zip of the version, as offered on the Download page, installed with the Eclipse installer (p2 director, the same operation as <em>Help &gt; Install New Software &gt; Add &gt; Archive</em>). One Eclipse per version.'},
        {'title': 'Use it like a student', 'text': 'Version 1.0: a project created with <em>File &gt; New &gt; BRAIN-IoT Robot Project</em>, then <em>Start</em>. Versions 2.0 and 3.0: the example project zip of this website imported with <em>File &gt; Import &gt; Existing Projects into Workspace &gt; Select archive file</em>, then <em>Scenarios &gt; Validate all</em>.'},
        {'title': 'Build the sources', 'text': 'The source zip of each version, built with Maven and Tycho (<code>mvn -B -o verify</code>), which runs the JUnit tests of the framework, among them the import, build and Gherkin validation of every example project.'}]}]},
    {'id': 'summary', 'eyebrow': 'Summary', 'title': 'Results at a glance', 'blocks': [
      {'type': 'table', 'head': ['Version', 'Installed in a clean Eclipse', 'Project tested', 'Result in Eclipse', 'Source build and JUnit tests'], 'rows': [
        ['1.0', 'yes, 9 plugins', 'warehouse-4-robots (wizard)', 'simulation runs: 4 robots, 40 BIP components, 450 connectors', build_cell(r1, a.date)],
        ['2.0', 'yes, 10 plugins', 'lab-solution.zip (imported)', '<b>23 of 23</b> scenarios pass (2 @long not run); project steps CustomSteps and LabSteps compiled and used', build_cell(r2, a.date)],
        ['3.0', 'yes, 10 plugins', 'warehouse-under-attack.zip (imported)', '<b>50 of 51</b> scenarios pass (2 @long not run), the six STRIDE threats covered; the one refusal is expected (see below)', build_cell(r3, '8 December 2026')]]},
      {'type': 'notice', 'title': 'Gherkin always comes with its step definitions', 'text': 'Every Gherkin example of this website is followed by the Java step definitions of its steps, and every example project contains <code>features/STEP-DEFINITIONS.md</code> with a read-only copy of the built-in step classes. In the imported projects below, the Scenarios page compiled the project steps of <code>features/steps/</code> and ran every step without an undefined one.'}]},
    {'id': 'v1', 'eyebrow': 'Version 1.0, without Gherkin', 'title': 'Version 1.0: deploy and run a fleet', 'intro': 'Update site <code>brainiot-robots-orchestration-updatesite-1.0.zip</code>. Its plugins carry the build number 2.0.0.202612021401 (the build of 2 December 2026, before Gherkin).' + note(r1), 'blocks': [
      {'type': 'gallery', 'items': [
        fig('v1-1-wizard.png', 'The wizard', 'File &gt; New &gt; BRAIN-IoT Robot Project, with the six BIP-driven warehouse examples. The 4-robot example was chosen.'),
        fig('v1-2-simulation.png', 'The simulation runs', 'Start: 4 robots, 40 BIP components, 450 connectors, state RUNNING; the PlantUML view draws the sequence of fired interactions.'),
        fig('v1-3-warehouse.png', 'The Warehouse page', 'Robots, carts, shelves and stock, chargers: the scenario is valid (0 errors, 0 warnings).'),
        fig('v1-4-robot-monitor.png', 'Robot Monitor', 'The four robots on the 30 x 18 grid, their state, task, battery and the doors.')]}]},
    {'id': 'v2', 'eyebrow': 'Version 2.0, Gherkin', 'title': 'Version 2.0: an example project with its step definitions', 'intro': 'Update site <code>brainiot-robots-orchestration-updatesite-2.0.zip</code>, project <code>lab-solution.zip</code> of the Testing page.' + note(r2), 'blocks': [
      {'type': 'gallery', 'items': [
        fig('v2-1-imported-project.png', 'The imported project', 'The .feature files come with <code>features/steps/</code> (CustomSteps.java, LabSteps.java, compiled), <code>features/step-definitions/</code> (WarehouseSteps.java, read-only copy) and STEP-DEFINITIONS.md.'),
        fig('v2-2-step-definitions.png', 'STEP-DEFINITIONS.md', 'Each step of each feature file, its annotation, its Java method and the file and line of the method.'),
        fig('v2-3-validate-all.png', 'Validate all', '23 scenarios pass in 10 feature files; project steps: CustomSteps, LabSteps.'),
        fig('v2-4-student-steps.png', 'A scenario with student steps', 'Lab 2: every robot delivered at least 1 unit and none more than 50 %, two steps written in LabSteps.java, with the observed values.')]}]},
    {'id': 'v3', 'eyebrow': 'Version 3.0, STRIDE attackers', 'title': 'Version 3.0: the warehouse under attack', 'intro': 'Update site <code>brainiot-robots-orchestration-updatesite-3.0.zip</code>, project <code>warehouse-under-attack.zip</code>.' + note(r3), 'blocks': [
      {'type': 'gallery', 'items': [
        fig('v3-1-wizard.png', 'The wizard', 'Version 3.0 adds the example <em>Warehouse under attack: 2 robots and 6 attackers, one per STRIDE threat</em>.'),
        fig('v3-2-simulation.png', 'The simulation runs', '2 robots, 39 BIP components (the attackers are BIP atoms), 186 connectors.'),
        fig('v3-3-imported-project.png', 'The imported project', 'Security features in <code>features/security/</code>, project steps SecurityLabSteps and the attack technique SpyPosition in <code>features/steps/</code>, built-in WarehouseSteps and SecuritySteps in <code>features/step-definitions/</code>.'),
        fig('v3-4-validate-all.png', 'Validate all', '50 scenarios pass, 1 refused, 2 @long not run; STRIDE: S, T, R, I, D and E covered.'),
        fig('v3-5-spoofing.png', 'A security scenario', 'Spoofing: with signed events on, the attack of mallory is BLOCKED and no forged event reaches a BIP port.'),
        fig('v3-6-tampering-refused.png', 'The expected refusal', 'The general scenario <code>project.feature</code> checks that the BIP inventory equals the physical stock. In this project the attacker trudy changes the stock (Tampering), so the check fails: S1/bolts BIP 97, physical 14. This is what TP 6 (Tampering) asks students to observe.')]}]}]}

f = os.path.join(SITE, 'data', 'site.json')
d = json.load(open(f))
d['testsPage'] = page
for base, href in (('', './tests.html'), ('v2', '../tests.html'), ('v1', '../tests.html')):
    p = os.path.join(SITE, base, 'data', 'site.json')
    dd = d if base == '' else json.load(open(p))
    nav = dd['nav']
    if not any(n.get('href') == href for n in nav):
        i = next((i for i, n in enumerate(nav) if n.get('href') in ('./steps.html',)), None)
        if i is None:
            i = next(i for i, n in enumerate(nav) if 'versions.html' in (n.get('href') or '')) - 1
        nav.insert(i + 1, {'label': 'Test results', 'href': href})
    json.dump(dd, open(p, 'w'), indent=1, ensure_ascii=False)
open(os.path.join(SITE, 'tests.html'), 'w').write(open(os.path.join(SITE, 'tutorial.html')).read().replace('data-page="tutorial"', 'data-page="tests"'))
print('builds:', r1, r2, r3)
