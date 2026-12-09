"""Adds the Getting started guide (start.html), the labs hub (labs.html) and one page per lab (tp.html?id=...)
to the three site.json files. Re-runnable. Usage: python3 -I build_start.py"""
import json, os, re, copy
SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def load(p): return json.load(open(os.path.join(SITE, p), encoding='utf-8'))
def save(p, d): json.dump(d, open(os.path.join(SITE, p), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
d = load('data/site.json'); v1 = load('v1/data/site.json'); v2 = load('v2/data/site.json')
F1 = {f['robots']: f for f in v1['fleets']}

# ------------------------------------------------------------------ labs (TP)
tps = {}
r = {n: F1[n]['results'] for n in F1}
tps['v1-tp1'] = {
 'version': '1.0', 'code': 'TP 1', 'eyebrow': 'Labs &middot; Version 1.0 and later &middot; TP 1 &middot; about 2 hours',
 'title': 'Deploy, observe and scale a BIP-driven fleet',
 'goal': 'Deploy the reference warehouse with 2 robots on the simulator, follow one delivery from the order to the drop area, then deploy 4, 6 and 8 robots and explain how the figures change.',
 'pdfName': '1.0-tp1-deploy-and-scale', 'time': '2 h', 'solutionNote': 'answers with the measured values',
 'facts': [{'label': 'Version', 'value': '1.0 (also works with 2.0 and 3.0)'}, {'label': 'You use', 'value': 'the wizard, the editor, Run BRAIN-IoT System, the BIP Execution and PlantUML Live Simulation views'}, {'label': 'You hand in', 'value': 'the filled table and your answers'}],
 'before': 'Install the tool and create no project yet: see <a href="./start.html">Getting started</a>. In version 1.0 two editor pages have French names: <em>Configuration de la Surface</em> (floor plan) and <em>Configuration Sc&eacute;nario</em> (robots and endpoints). In 2.0 and 3.0 they are called <em>Floor Plan</em> and <em>Configuration / Scenario</em>.',
 'tasks': [
  {'title': 'Create the project', 'text': '<em>File &gt; New &gt; BRAIN-IoT Robot Project</em>, name <code>tp1</code>, choose <em>BIP-driven warehouse example</em> and <em>2 robots, 2 carts, 4 orders</em>. In the <em>Project Explorer</em>, open <code>src/tp1.brainiot</code> and find <code>src-gen/tp1.bip</code>.'},
  {'title': 'Read the warehouse', 'text': 'On the floor plan page, find the two halls, the two doors, the six shelves (S1 to S6), the two chargers and the two drop areas. On the <em>Warehouse</em> page, list the 4 delivery requests: product, quantity and drop area. Note the battery thresholds of the robots. Check that the validation line reads <em>0 error(s)</em>.'},
  {'title': 'Generate and run', 'text': 'Click <em>Generate BIP Model</em>, then <em>Run BRAIN-IoT System</em> and choose <em>Simulated robots</em>. Watch the floor plan until the run ends. Write down the outcome and the simulated time.'},
  {'title': 'Follow one delivery', 'text': 'Run again and click <em>Pause</em> when rb1 has a cart. Open the <em>BIP Execution</em> view (<em>Window &gt; Show View &gt; Other... &gt; BRAIN-IoT</em>): note the place of rb1, the cart it holds and the order it serves. Resume. When the run is over, open the <em>PlantUML Live Simulation</em> view and read the sequence diagram of rb1: list, in order, the resources it asked for (cart, goods, door, drop area, charger).'},
  {'title': 'Scale the fleet', 'text': 'Create three more projects from the examples with 4, 6 and 8 robots and run each of them on the simulator. For each run, note the outcome and the simulated time at the end of the run, and count the door crossings of rb1 in its sequence diagram. Fill the first columns of the table below.'},
  {'title': 'Complete with the published runs', 'text': 'Copy the deliveries per minute, conflicts, door crossings and charging sessions of each fleet from the <a href="./demos.html#fleets">fleet demonstrations</a> (measured by the same simulator), and check that your simulated times match them. The simulation is deterministic (virtual time, sequential robot updates): with the same version you get the same figures.'}],
 'table': {'type': 'table', 'title': 'Table to fill (one line per fleet)', 'head': ['Robots', 'Orders', 'Outcome', 'Sim. time (s)', 'Door crossings of rb1', 'Deliveries/min', 'Conflicts', 'Door crossings (all)', 'Charges'],
           'rows': [[str(n), str(F1[n]['requests']), '', '', '', '', '', '', ''] for n in (2, 4, 6, 8)]},
 'questions': ['With 4 times more robots (2 to 8), by how much do the deliveries per minute grow? Why not by 4?',
   'What is a conflict here, and why does their number grow faster than the number of robots?',
   'Who decides which robot serves which order: the robot, the runtime or the BIP engine? Where do you see it in the trace?',
   'What would the run report if two robots each held a resource the other needs? Which outcome names exist?'],
 'solution': {'title': "Teacher's answers for TP 1", 'intro': 'Values measured with version 1.0 on 2 December 2026 (embedded simulator, 100 ms per tick). Versions 2.0 and 3.0 give the same figures for 2 and 4 robots; for 6 and 8 robots they differ slightly because robots that start under their battery threshold charge first (see the <a href="./demos.html#fleets">fleet demonstrations</a>).',
   'answers': ['Deliveries per minute go from %s (2 robots) to %s (8 robots), %.1f times more for 4 times more robots. The robots share the same doors, carts (6 carts for 8 robots), shelves and drop areas, so they wait more: utilisation falls from %s to %s and the mean wait goes from %s s to %s s.' % (r[2]['deliveriesPerMin'], r[8]['deliveriesPerMin'], float(r[8]['deliveriesPerMin']) / float(r[2]['deliveriesPerMin']), r[2]['utilisation'], r[8]['utilisation'], r[2]['meanWait'], r[8]['meanWait']),
     'A conflict is a request for a resource (door, cart, shelf, drop area, charger) that BIP could not grant at once because another robot held it. Conflicts go from %d to %d: each new robot can conflict with every other one, so they grow faster than the fleet.' % (r[2]['conflicts'], r[8]['conflicts']),
     'The BIP engine. The <code>Assign</code> connector between a robot (port <code>receive</code>) and an order fires only for a free robot with enough battery; the robot and the runtime only execute. In the sequence diagram every robot operation follows the BIP interaction that started it.',
     'A DEADLOCK report that names which robot holds which resource. The outcomes are COMPLETED (every order delivered, every robot home), DEADLOCK (no interaction possible) and STALLED (interactions still possible but nothing progresses).']},
}
tps['v1-tp2'] = {
 'version': '1.0', 'code': 'TP 2', 'eyebrow': 'Labs &middot; Version 1.0 and later &middot; TP 2 &middot; about 1.5 hours',
 'title': 'Read the generated BIP model and the execution trace',
 'goal': 'Find in the generated BIP model the components, connectors and priorities that make the robots share doors and carts safely, and connect them to what the trace shows.',
 'pdfName': '1.0-tp2-bip-model', 'time': '1.5 h', 'solutionNote': 'answers',
 'facts': [{'label': 'Version', 'value': '1.0 (also works with 2.0 and 3.0)'}, {'label': 'You read', 'value': 'src-gen/&lt;name&gt;.bip, the PlantUML Live Simulation view'}, {'label': 'You hand in', 'value': 'your answers'}],
 'before': 'Do <a href="./tp.html?id=v1-tp1">TP 1</a> first. You can also read the 4-robot model of version 1.0 online: <a href="./v1/assets/bip/warehouse4.bip">warehouse4.bip</a>, and the <a href="./v1/bip.html">BIP model and traces</a> page.',
 'tasks': [
  {'title': 'Atom types', 'text': 'Open <code>src-gen/&lt;name&gt;.bip</code> of the 4-robot project. List every <code>atom type</code>: what warehouse element does each one represent?'},
  {'title': 'The robot atom', 'text': 'Find <code>atom type Robot(...)</code>. Write down its parameters and the line <code>component Robot rb1(...)</code>. Find its <code>initial</code> transition and the transition <code>on receive from IDLE to ORDERED</code> with its guard.'},
  {'title': 'The door', 'text': 'Find <code>atom type Door</code>: list its places in order and the port that moves it from OPEN to CROSSING. Then find the connectors <code>request_d_door1_rb1</code> and the <code>DoorHolder</code> connectors of door1. Explain how two robots can never cross door1 at the same time.'},
  {'title': 'Size of the model', 'text': 'From the <a href="./demos.html#fleets">fleet demonstrations</a> or the version 1.0 fleet pages, note the number of BIP components and connectors for 2, 4, 6 and 8 robots.'},
  {'title': 'Priorities', 'text': 'Find the <code>priority</code> lines of rb1 (<code>p_work_rb1</code>, <code>p_energy_rb1</code>, ...). For each one, say which interaction wins when both are possible.'},
  {'title': 'Trace', 'text': 'In the <em>PlantUML Live Simulation</em> view, draw the state diagram of door1 for the run of TP 1. Check that each OPEN to CROSSING step is followed by CROSSING to CLOSING before the next robot gets the door.'}],
 'questions': ['How many atom types are there, and which ones?', 'What initial battery does the BIP robot atom use in version 1.0? Is this a problem? (Hint: look at what version 2.0 changed.)',
   'How do the numbers of components and connectors grow with the fleet? Why?', 'What do <code>move &lt; receive</code> and <code>move &lt; needCharge</code> mean for a robot?'],
 'solution': {'title': "Teacher's answers for TP 2", 'intro': 'From the 4-robot model generated by version 1.0 (<a href="./v1/assets/bip/warehouse4.bip">warehouse4.bip</a>).',
   'answers': ['8 atom types: <code>Robot</code>, <code>Order</code> (a delivery request), <code>Stock</code> (a product slot of a shelf), <code>Shelf</code>, <code>Cart</code>, <code>Door</code>, <code>Charger</code> and <code>Area</code> (drop areas and other areas with a capacity). They are linked by 12 connector types (<code>Assign</code>, <code>ReserveGoods</code>, <code>ReserveCart</code>, <code>DoorRequest</code>, <code>DoorHolder</code>, ...).',
     'In version 1.0, <code>Robot(int rid, int homeX, int homeY, int lowBat, int minBat)</code> and its initial transition set <code>battery = 100</code>, whatever the initial battery of the robot. So the guard <code>receive ... provided (battery &gt;= minBat)</code> never sees a low battery before the first move. A Gherkin scenario of version 2.0 found this, and the 2.0 generator passes the real initial battery (<code>bat0</code>).',
     'Components: 33, 40, 48 and 55 for 2, 4, 6 and 8 robots (one per element: they grow linearly). Connectors: 186, 450, 862 and 1322: there is one connector per robot and resource pair, so they grow with robots times resources, faster than linearly.',
     'When a robot could both move and accept an order (<code>receive</code>), accepting the order wins; when it could both move and go to charge (<code>needCharge</code>), charging wins. Priorities only choose among interactions that are possible at the same time.']},
}
# version 2.0 labs: the two student labs, as separate pages
for i, lab in enumerate(d['students']['labs']):
    x = copy.deepcopy(lab)
    tid = 'v2-lab%d' % (i + 1)
    x.update({'version': '2.0', 'code': 'TP %d' % (i + 3), 'eyebrow': 'Labs &middot; Version 2.0 and later &middot; TP %d (%s)' % (i + 3, re.sub(r'&middot;.*', '', lab['eyebrow']).strip()) + ' &middot; ' + lab['eyebrow'].split('&middot;')[-1].strip(),
              'title': lab['title'], 'goal': lab['goal'], 'pdfName': '2.0-tp%d-%s' % (i + 3, ['gherkin-scenarios', 'java-steps'][i]),
              'time': ['2 h', '2 to 3 h'][i], 'solutionNote': 'files and answers, checked with 2.0',
              'before': 'Set up the <code>lab</code> project first (about 15 minutes): <a href="./students.html#setup">setup steps</a>, or import <a href="./assets/projects/lab.zip" download>lab.zip</a> with <em>File &gt; Import &gt; Existing Projects into Workspace &gt; Select archive file</em>. All steps are listed in the <a href="./testing.html#catalogue">step catalogue</a>.'})
    for k in ('id',): x.pop(k, None)
    tps[tid] = x
# version 3.0 labs: the security tutorials
SEC = [('sec-00', '15 min'), ('sec-01', '30 min'), ('sec-02', '40 min'), ('sec-03', '30 min'), ('sec-04', '20 min'), ('sec-05', '45 min'), ('sec-06', '30 min'), ('sec-07', '40 min'), ('sec-08', '60 min')]
for x in tps.values():
    x['pdf'] = {'1.0': './v1/assets/pdf/', '2.0': './v2/assets/pdf/'}[x['version']] + x['pdfName'] + '.pdf'
    x['file'] = {'1.0': './v1/assets/html/', '2.0': './v2/assets/html/'}[x['version']] + x['pdfName'] + '.html'
d['tps'] = tps

def row(tid):
    x = tps[tid]
    return {'code': x['code'], 'title': x['title'], 'goal': x['goal'], 'time': x['time'], 'solution': x['solutionNote'], 'html': './tp.html?id=' + tid, 'pdf': x['pdf'], 'file': x['file']}
def goal(h):
    t = re.sub(r'<[^>]+>', '', h).strip()
    t = t[0].upper() + t[1:]
    if len(t) > 240:
        cut = t[:240].rfind('. ')
        t = t[:cut + 1] if cut > 80 else t[:240].rsplit(' ', 1)[0] + '...'
    return t
secrows = []
for k, (sid, tm) in enumerate(SEC):
    doc = d['docs'][sid]
    secrows.append({'code': 'TP %d' % (k + 5), 'title': doc['title'], 'goal': goal(doc['lead']), 'time': tm, 'solution': 'expected results in the text',
                    'html': './doc.html?d=' + sid, 'pdf': doc['pdf'], 'file': './assets/html/3.0-%s.html' % sid})
# tutorial 0: newer text from the 3.0 thread (update site name of the website)
d['docs']['sec-00']['html'] = d['docs']['sec-00']['html'].replace('and select <code>brainiot-3.0-updatesite.zip</code>.', 'and select the update site of version 3.0 (<code>brainiot-robots-orchestration-updatesite-3.0.zip</code> on the <a href="./download.html">Download</a> page).')
d['labs'] = {
 'eyebrow': 'Labs (TP)', 'title': 'Hands-on labs for every version',
 'lead': '13 labs, from the first deployment to writing your own attack technique. Each one can be read online, downloaded as PDF or as an offline HTML file. New to Eclipse? Start with <a href="./start.html">Getting started</a>.',
 'actions': [{'label': 'Getting started', 'href': './start.html', 'primary': True}, {'label': 'Version 1.0 labs', 'href': '#labs-1'}, {'label': 'Version 2.0 labs', 'href': '#labs-2'}, {'label': 'Version 3.0 labs', 'href': '#labs-3'}],
 'how': {'title': 'Same structure in every lab', 'text': 'Each lab states its goal, its duration and what you hand in, then gives numbered tasks, questions, and the answers or the expected results.',
   'items': [{'title': 'Order', 'text': 'Do the labs in order: TP 1 and 2 (deployment, BIP), TP 3 and 4 (behaviour tests), TP 5 to 13 (security). A lab of an older version also works with the newer versions.'},
             {'title': 'Version to install', 'text': 'Install version 3.0: it runs every lab. Install an older version only to reproduce its exact figures.'},
             {'title': 'Projects to import', 'text': '<a href="./assets/projects/lab.zip" download>lab.zip</a> for TP 3 and 4, <a href="./assets/projects/warehouse-under-attack.zip" download>warehouse-under-attack.zip</a> for TP 5 to 13. TP 1 and 2 start from the wizard.'},
             {'title': 'Teachers', 'text': 'On the web page, the answers of TP 1 to 4 are in a folded <em>Teacher\'s answers</em> block; in the PDF and the offline HTML file they are printed at the end, after the questions. The security labs give the expected result of each step in the text. <a href="./assets/projects/lab-solution.zip" download>lab-solution.zip</a> holds the solutions of TP 3 and 4.'}]},
 'versions': [
  {'id': 'labs-1', 'eyebrow': 'Version 1.0', 'title': 'Deployment and BIP', 'intro': 'No programming. You use the editor, the simulator and the trace views.', 'items': [row('v1-tp1'), row('v1-tp2')]},
  {'id': 'labs-2', 'eyebrow': 'Version 2.0', 'title': 'Behaviour tests with Gherkin', 'intro': 'TP 3 needs no programming (Gherkin only); TP 4 asks for a little Java.', 'items': [row('v2-lab1'), row('v2-lab2')]},
  {'id': 'labs-3', 'eyebrow': 'Version 3.0', 'title': 'Security: STRIDE attackers and defences', 'intro': 'One lab per STRIDE threat on the "Warehouse under attack" project, then combined attacks and a technique written in Java. All figures in them come from runs of 3.0.', 'items': secrows}]}

# ------------------------------------------------------------------ Getting started (beginner guide)
G = [
 ['BIP', 'Behavior, Interaction, Priority: the component framework from Verimag (Grenoble) that the tool generates and executes.'],
 ['Atom', 'A BIP component with places (states), transitions and data, for example the robot <code>rb1</code> or the door <code>d_door1</code>.'],
 ['Port, connector, interaction', 'An atom offers ports; a connector joins ports of several atoms; an interaction is one firing of a connector, in which all its atoms move together.'],
 ['Priority', 'A rule that chooses between two interactions possible at the same time.'],
 ['BIP engine', 'The program that executes the model: at each step it chooses one possible interaction. In this tool it is the only decision maker.'],
 ['PDM, PIM, PSM', 'Platform-description, platform-independent and platform-specific models: the scenario (<code>.brainiot</code>), the BIP model (<code>.bip</code>) and the bindings to the robots (<code>.psm.json</code>).'],
 ['<code>src/*.brainiot</code>', 'The scenario you edit: floor plan, robots, carts, shelves and stock, doors, chargers, areas, orders (and attackers in 3.0).'],
 ['<code>src-gen/</code>', 'Files generated from the scenario: never edit them by hand, click <em>Generate BIP Model</em> instead.'],
 ['Robotnik RB-1', 'The mobile robot of the BRAIN-IoT warehouse use case, driven through its REST API. The tool embeds a simulator of it.'],
 ['Tick', 'One control period of the simulation: 100 ms of simulated time.'],
 ['Outcome', 'How a run ends: COMPLETED (all orders delivered, robots home), DEADLOCK (nothing can happen) or STALLED (nothing progresses).'],
 ['Gherkin', 'A plain-English format for tests: <em>Given</em> a context, <em>When</em> an action, <em>Then</em> an expected result (version 2.0 and later).'],
 ['Feature, scenario, step', 'A <code>.feature</code> file holds scenarios; each scenario is a list of steps; each step is checked against the run.'],
 ['Cucumber', 'The engine that runs Gherkin scenarios (Cucumber-JVM 8.1).'],
 ['STRIDE', 'Six classes of threats: Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege (version 3.0).'],
 ['Attacker, technique, strike', 'An attacker uses one technique against a target; each try is a strike.'],
 ['Defence, verdict', 'A security mechanism you switch on; each strike is LANDED (worked), BLOCKED (prevented) or DETECTED (noticed, attacker caught).']]
FAQ = [
 {'title': 'I cannot find <em>BRAIN-IoT Robot Project</em> in File &gt; New', 'text': 'The plug-ins are not installed or Eclipse was not restarted. Check <em>Help &gt; About Eclipse IDE &gt; Installation Details</em>: the BRAIN-IoT feature must be listed. Otherwise install again (step 3) and restart.'},
 {'title': 'The installation stops with "missing requirement" (Xtext, EMF)', 'text': 'Use the package <em>Eclipse IDE for Java and DSL Developers</em>, or stay online with <em>Contact all update sites during install to find required software</em> checked, so that Eclipse fetches Xtext from its 2024-06 release site.'},
 {'title': '"No Java compiler available" in the Scenarios tab', 'text': 'Eclipse runs on a JRE without a compiler. Install a JDK 17 or later and start Eclipse with it (or keep the JRE shipped inside the Eclipse package).'},
 {'title': '"Unbound classpath container: BRAIN-IoT BIP runtime"', 'text': 'The imported project needs version 2.0 (build of 7 December 2026) or 3.0. Install it, then right-click the project and choose <em>Refresh</em>.'},
 {'title': 'Nothing moves after <em>Run BRAIN-IoT System</em>', 'text': 'Choose <em>Simulated robots</em> unless real robots answer on the configured host and port. Check that the validation line reads <em>0 error(s)</em> and that <em>Generate BIP Model</em> was run.'},
 {'title': 'The editor says <code>src-gen</code> is stale or edited', 'text': 'The scenario changed after the last generation, or someone edited the generated file. Click <em>Generate BIP Model</em>; an edited file is kept as <code>.bak</code>.'},
 {'title': 'Validation of 6 and 8 robots takes long', 'text': 'Scenarios tagged <code>@long</code> take more than a minute each; <em>Validate all</em> skips them unless <em>Include @long</em> is checked.'},
 {'title': 'This website shows an empty page on my computer', 'text': 'The pages read <code>data/site.json</code>, which browsers refuse to load from a file. Serve the folder with a web server, for example <code>python3 -m http.server</code> in the site folder, then open <code>http://localhost:8000/</code>.'}]
d['start'] = {
 'eyebrow': 'Getting started', 'title': 'New to the tool? Start here',
 'lead': 'Everything a beginner needs: what the tool does, what to install and how, your first fleet in ten minutes, the Eclipse basics, the words used everywhere on this site, the order of the labs and the answers to common problems.',
 'actions': [{'label': 'Install', 'href': '#install', 'primary': True}, {'label': 'First run in 10 minutes', 'href': '#first-run'}, {'label': 'Learning path', 'href': '#path'}, {'label': 'Glossary', 'href': '#glossary'}, {'label': 'Download as PDF', 'href': './assets/pdf/3.0-getting-started.pdf', 'download': True}],
 'toc': [{'id': 'what', 'label': 'What the tool does'}, {'id': 'choose', 'label': 'Which version'}, {'id': 'install', 'label': 'Install'}, {'id': 'first-run', 'label': 'First run'}, {'id': 'eclipse', 'label': 'Eclipse basics'}, {'id': 'path', 'label': 'Learning path'}, {'id': 'glossary', 'label': 'Glossary'}, {'id': 'faq', 'label': 'Problems'}, {'id': 'sources', 'label': 'Build from source'}],
 'sections': [
  {'id': 'what', 'eyebrow': 'In two minutes', 'title': 'What the tool does', 'intro': 'You describe a warehouse; the tool turns it into a BIP model and runs a fleet of Robotnik RB-1 robots under that model, on a simulator or on real robots.',
   'blocks': [{'type': 'steps', 'items': [
     {'title': 'You draw the warehouse', 'text': 'Floor plan, robots, carts, shelves with their stock, doors, chargers, drop areas and the orders to deliver. You never tell a robot what to do.'},
     {'title': 'The tool generates a BIP model', 'text': 'One component per element, connectors for every robot and resource pair. It is a normal text file in <code>src-gen/</code> that you can read.'},
     {'title': 'The BIP engine runs the fleet', 'text': 'It decides which robot serves which order and who may use each cart, door or charger. You watch the robots on the floor plan and read the trace.'},
     {'title': 'You check it (2.0) and attack it (3.0)', 'text': 'Version 2.0 checks the behaviour with tests written in plain English (Gherkin). Version 3.0 adds attackers and defences (STRIDE) and checks that every attack is stopped.'}]},
    {'type': 'notice', 'title': 'What you need to know', 'text': 'Nothing for TP 1 and 2: you click and read. Gherkin is learnt in TP 3 (it is plain English). A little Java helps for TP 4 and TP 13 only.'}]},
  {'id': 'choose', 'eyebrow': 'Versions', 'title': 'Which version should I install?', 'intro': 'Install <b>version 3.0</b>: it contains everything of 1.0 and 2.0 and runs every lab. The older versions are kept to show how the tool evolved and to reproduce their figures.',
   'blocks': [{'type': 'table', 'head': ['Version', 'Adds', 'Labs', 'Site'], 'rows': [
     ['3.0 (current)', 'STRIDE attackers, 14 techniques, 10 defences, security scenarios', 'TP 1 to TP 13', '<a href="./index.html">this site</a>'],
     ['2.0', 'Gherkin behaviour tests, Scenarios tab, Java steps', 'TP 1 to TP 4', '<a href="./v2/index.html">site 2.0</a>'],
     ['1.0', 'BIP-driven deployment of 2 to 8 robots, simulator, PlantUML traces', 'TP 1 and TP 2', '<a href="./v1/index.html">site 1.0</a>']]}]},
  {'id': 'install', 'eyebrow': 'Step by step', 'title': 'Install in about 20 minutes', 'intro': 'Windows, macOS or Linux. You need about 2 GB of disk space and, for the first installation, an internet connection.',
   'blocks': [{'type': 'steps', 'items': [
     {'title': 'Install a Java JDK 17 or later', 'text': 'For example Eclipse Temurin 17 or 21 from <a href="https://adoptium.net/" target="_blank" rel="noopener">adoptium.net</a> (choose the JDK, not the JRE). Check in a terminal: <code>java -version</code> must print 17 or more. A JDK is needed for the Java steps of TP 4 and TP 13.'},
     {'title': 'Install Eclipse 2024-06', 'text': 'From <a href="https://www.eclipse.org/downloads/packages/release/2024-06/r" target="_blank" rel="noopener">eclipse.org, release 2024-06</a>, take <em>Eclipse IDE for Java and DSL Developers</em> (it already contains Xtext, which the tool needs). Unzip it and start <code>eclipse</code>. Choose a workspace folder, for example <code>brainiot-workspace</code>.'},
     {'title': 'Get the update site', 'text': 'Contact the maintainer, then download <code>brainiot-robots-orchestration-updatesite-3.0.zip</code> from <a href="./download.html">Download</a>. Do not unzip it.'},
     {'title': 'Install the BRAIN-IoT plug-ins', 'text': '<em>Help &gt; Install New Software... &gt; Add... &gt; Archive...</em>, select the zip, give it a name (BRAIN-IoT 3.0), click <em>Add</em>. Check the BRAIN-IoT feature, keep <em>Contact all update sites during install</em> checked, click <em>Next</em>, accept the licence, <em>Finish</em>. If Eclipse warns about unsigned content, accept it, then restart Eclipse.'},
     {'title': 'Check the installation', 'text': '<em>File &gt; New &gt; Project...</em> must show a <em>BRAIN-IoT</em> folder with <em>BRAIN-IoT Robot Project</em>. If not, see <a href="#faq">Problems</a>.'}]}]},
  {'id': 'first-run', 'eyebrow': 'Ten minutes', 'title': 'Your first fleet', 'intro': 'Two robots deliver four orders on the simulator.',
   'blocks': [{'type': 'steps', 'items': [
     {'title': 'Create the project', 'text': '<em>File &gt; New &gt; Project... &gt; BRAIN-IoT &gt; BRAIN-IoT Robot Project</em>, name <code>first</code>, choose <em>BIP-driven warehouse example</em>, then <em>2 robots, 2 carts, 4 orders</em>, <em>Finish</em>.'},
     {'title': 'Open the scenario', 'text': 'In the <em>Project Explorer</em> (left), open <code>first/src/first.brainiot</code>. The editor has several tabs at the bottom: <em>Configuration / Scenario</em>, <em>Floor Plan</em>, <em>Warehouse</em>, ... Open <em>Floor Plan</em>: you see the two halls, the doors, shelves, chargers and the two robots.'},
     {'title': 'Generate the BIP model', 'text': 'Click <em>Generate BIP Model</em> in the toolbar. <code>src-gen/first.bip</code> is written; open it if you are curious.'},
     {'title': 'Run it', 'text': 'Click <em>Run BRAIN-IoT System</em> and choose <em>Simulated robots</em>. The robots fetch carts, collect goods, wait at the doors, deliver and come back. After about 386 simulated seconds the run ends with <b>COMPLETED</b>.'},
     {'title': 'Look closer', 'text': 'Run again, click <em>Pause</em>, open <em>Window &gt; Show View &gt; Other... &gt; BRAIN-IoT &gt; BIP Execution</em> to see every component. After the run, the <em>PlantUML Live Simulation</em> view draws the sequence diagram of a robot. With 2.0 or 3.0, open the <em>Scenarios</em> tab and click <em>Validate all</em>.'}]},
    {'type': 'notice', 'title': 'Next', 'text': 'Do <a href="./tp.html?id=v1-tp1">TP 1</a>, then follow the <a href="#path">learning path</a>. The full deployment tutorial is <a href="./tutorial.html">here</a>.'}]},
  {'id': 'eclipse', 'eyebrow': 'Eclipse basics', 'title': 'The five things to know about Eclipse', 'blocks': [{'type': 'list', 'items': [
     {'title': 'Workspace', 'text': 'The folder chosen at start-up; every project you create or import lives in it.'},
     {'title': 'Project Explorer', 'text': 'The tree on the left. Double-click a file to open it. If it is missing: <em>Window &gt; Show View &gt; Project Explorer</em>.'},
     {'title': 'Import a project zip', 'text': '<em>File &gt; Import... &gt; General &gt; Existing Projects into Workspace</em>, <em>Select archive file</em>, choose the zip, <em>Finish</em>. Do not unzip it first.'},
     {'title': 'Save and editor tabs', 'text': 'Ctrl+S (Cmd+S on macOS) saves; a star in a tab title means unsaved changes. The <code>.brainiot</code> editor has its pages as tabs at the bottom.'},
     {'title': 'Lost a window?', 'text': '<em>Window &gt; Perspective &gt; Reset Perspective...</em> puts every view back in place. Error messages are in <em>Window &gt; Show View &gt; Problems</em> and <em>Error Log</em>.'}]}]},
  {'id': 'path', 'eyebrow': 'Learning path', 'title': 'Three steps, 13 labs', 'intro': 'About 3 days in total. Each lab exists as a web page, a PDF and an offline HTML file on <a href="./labs.html">Labs (TP)</a>.',
   'blocks': [{'type': 'table', 'head': ['Step', 'Read first', 'Labs', 'Time'], 'rows': [
     ['1. Deploy a fleet (version 1.0 and later)', '<a href="./tutorial.html">Deployment tutorial</a>, <a href="./demos.html#fleets">fleet demonstrations</a>, <a href="./bip.html">BIP model and traces</a>', '<a href="./tp.html?id=v1-tp1">TP 1</a>, <a href="./tp.html?id=v1-tp2">TP 2</a>', 'half a day'],
     ['2. Test the behaviour (2.0 and later)', '<a href="./testing.html">Testing with Gherkin</a>', '<a href="./tp.html?id=v2-lab1">TP 3</a>, <a href="./tp.html?id=v2-lab2">TP 4</a>', '1 day'],
     ['3. Attack and defend (3.0)', '<a href="./security.html">Security</a>, <a href="./attacks.html">Attacks</a>', '<a href="./labs.html#labs-3">TP 5 to TP 13</a>', '1 to 1.5 days']]}]},
  {'id': 'glossary', 'eyebrow': 'Words', 'title': 'Glossary', 'blocks': [{'type': 'table', 'head': ['Word', 'Meaning'], 'rows': G}]},
  {'id': 'faq', 'eyebrow': 'Help', 'title': 'Common problems', 'blocks': [{'type': 'list', 'items': FAQ}]},
  {'id': 'sources', 'eyebrow': 'Advanced', 'title': 'Build the tool from its Eclipse sources', 'intro': 'Optional: for those who want to read or change the tool. Each version has its source archive on <a href="./download.html">Download</a>.',
   'blocks': [{'type': 'steps', 'items': [
     {'title': 'Requirements', 'text': 'JDK 17, Apache Maven 3.9, an internet connection for the first build (Tycho downloads Eclipse 2024-06 and Xtext). On Linux without a screen, the UI tests need <code>xvfb-run</code>.'},
     {'title': 'Build', 'text': 'Unzip the source archive, go to its framework folder (<code>brainiot-framework</code> or <code>brainiot-framework-3.0</code>) and run <code>mvn verify -DskipMwe2=true</code>. The update site is written to <code>releng/org.verimag.brainiot.updatesite/target/</code>.'},
     {'title': 'Open in Eclipse', 'text': '<em>File &gt; Import... &gt; General &gt; Existing Projects into Workspace</em>, select the framework folder and check <em>Search for nested projects</em>. The plug-ins are in <code>bundles/</code>, the tests in <code>tests/</code>.'}]}]}]}

# ------------------------------------------------------------------ navigation and versions lists
d['nav'] = [n for n in d['nav'] if n.get('href') not in ('./start.html', './labs.html', './students.html')]
d['nav'].insert(1, {'label': 'Getting started', 'href': './start.html'})
d['nav'].insert(3, {'label': 'Labs (TP)', 'href': './labs.html'})
acts = d['home']['actions']
if not any(a['href'] == './start.html' for a in acts):
    acts.insert(0, {'label': 'Getting started', 'href': './start.html'}); acts[1].pop('primary', None); acts[0]['primary'] = True
    acts.insert(2, {'label': 'Labs (TP)', 'href': './labs.html'})
for site, data, pre in (('', d, './'), ('v1', v1, '../'), ('v2', v2, '../')):
    if site:
        data['nav'] = [n for n in data['nav'] if n.get('href') not in ('../start.html', '../labs.html')]
        data['nav'].insert(1, {'label': 'Getting started', 'href': '../start.html'})
        data['nav'].insert(len(data['nav']) - 2, {'label': 'Labs (TP)', 'href': '../labs.html'})
    for v in data['site']['versions']:
        v['docs'] = [t for t in v['docs'] if 'tp.html' not in t['html'] and 'start.html' not in t['html']]
        extra = []
        if v['id'] == '3.0': extra.append(('Getting started (beginner guide)', 'start.html', './assets/pdf/3.0-getting-started.pdf', './assets/html/3.0-getting-started.html'))
        ids = {'1.0': ['v1-tp1', 'v1-tp2'], '2.0': ['v2-lab1', 'v2-lab2'], '3.0': []}[v['id']]
        for tid in ids: extra.append(('%s: %s' % (tps[tid]['code'], tps[tid]['title']), 'tp.html?id=' + tid, tps[tid]['pdf'], tps[tid]['file']))
        def rr(p): return pre + p[2:] if p.startswith('./') else pre + p
        add = [{'title': t, 'html': rr('./' + h), 'pdf': rr(p), 'file': rr(f)} for t, h, p, f in extra]
        if site == '':
            add = [{'title': t, 'html': './' + h, 'pdf': p, 'file': f} for t, h, p, f in extra]
        v['docs'] = add + v['docs']
save('data/site.json', d); save('v1/data/site.json', v1); save('v2/data/site.json', v2)
# documents to print: page url -> pdf and offline html (paths from the site root)
todo = [{'url': 'start.html', 'pdf': 'assets/pdf/3.0-getting-started.pdf', 'html': 'assets/html/3.0-getting-started.html', 'title': 'Getting started'},
        {'url': 'labs.html', 'pdf': 'assets/pdf/3.0-labs.pdf', 'html': 'assets/html/3.0-labs.html', 'title': 'Labs (TP)'}]
for tid, x in tps.items():
    todo.append({'url': 'tp.html?id=' + tid, 'pdf': x['pdf'][2:], 'html': x['file'][2:], 'title': x['code'] + ': ' + x['title']})
json.dump(todo, open(os.path.join(SITE, 'tools', 'new-docs.json'), 'w'), indent=1)
print('ok', len(tps), [n['label'] for n in d['nav']])
