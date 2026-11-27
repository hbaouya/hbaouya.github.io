import Annotated from '../components/Annotated.jsx';
import Code from '../components/Code.jsx';
import { Note, Toc, Menu } from '../components/Steps.jsx';
import { asset } from '../data.js';
import { href } from '../route.js';

const SG = `
import <'../libs/cwe.vml'>

system SmartGateway {
	component User { PortDataReqUW OUT, PortDataRespUW IN };
	component Website { PortDataReqWU IN, PortDataRespWU OUT, PortDataReqWD OUT, PortDataRespWD IN };
	component Database { PortDataReqDW IN, PortDataRespDW OUT };

	connector UWReqConnector : User.PortDataReqUW -> Website.PortDataReqWU;
	connector UWRespConnector : Website.PortDataRespWU -> User.PortDataRespUW;
	connector WDReqConnector : Website.PortDataReqWD -> Database.PortDataReqDW size 2 rate 1;
	connector WDRespConnector : Database.PortDataRespDW -> Website.PortDataRespWD;
}

vulnerabilities {
	vulnerability CWE.confidentiality.CWE_200_PayloadExposure(UWReqConnector);
	vulnerability CWE.authentication.CWE_287_SenderSpoofing(UWReqConnector);
	vulnerability CWE.authorization.CWE_732_IncorrectPermissionAssignment(Database);
	vulnerability CWE.repudiation.CWE_269_BadPrivilegeManagement(Database);
	vulnerability CWE.denialOfService.CWE_400_ConnectorBufferLimitedRate(UWReqConnector);
	vulnerability CWE.denialOfService.CWE_772_UnreleasedBuffer(UWReqConnector);
}`;

const SG_SECURE = `
secReq {
	secReq SC.authentication.SenderIsAuthentic(UWReqConnector);
	secReq SC.authorization.InjectInterceptRequireAuthorization(Database);
	secReq SC.repudiation.PrivilegeAssignmentsAreLogged(Database);
	secReq SC.denialOfService.DropInjectWhenNoSlot(UWReqConnector);
	secReq SC.denialOfService.NotKeepingMessages(UWReqConnector);
}`;

const OTHERS = [
  {
    id: 'e-health',
    title: 'E-health: remote patient monitoring',
    text: 'A sensor worn by the patient sends vital signs to a phone over Bluetooth, which forwards them to the hospital cloud. The cloud stores them in the medical record and alerts the doctor’s dashboard.',
    files: 'architectures/monitoring.vml, monitoring_secure.vml',
    result: 'Insecure design: CWE-732, CWE-269 and CWE-400 vulnerable (3 of 6). Secure design: none of 6.',
    shots: [['ex-e-health-1.png', 'Architecture diagram'], ['ex-e-health-report.png', 'Verification report']],
  },
  {
    id: 'online-banking',
    title: 'Online banking',
    text: 'The customer’s browser talks to the web front end, which queries the core banking system for accounts and the payment gateway for transfers. The core system logs every operation.',
    files: 'architectures/banking.vml, banking_secure.vml',
    result: 'Insecure design: CWE-732 twice, CWE-269 and CWE-400 vulnerable (4 of 7). Secure design: none of 7.',
    shots: [['ex-online-banking-1.png', 'Insecure design'], ['ex-online-banking-2.png', 'Secure design'], ['ex-online-banking-report.png', 'Verification report']],
  },
  {
    id: 'smart-home',
    title: 'Smart home',
    text: 'A thermostat and a camera report to the home hub, which synchronises with the vendor cloud. The mobile app sends commands through the cloud, and the hub forwards them to the thermostat.',
    files: 'architectures/home.vml, home_secure.vml',
    result: 'Insecure design: CWE-732, CWE-269 and CWE-400 vulnerable (3 of 7). Secure design: none of 7.',
    shots: [['ex-smart-home-1.png', 'Insecure design'], ['ex-smart-home-2.png', 'Secure design'], ['ex-smart-home-report.png', 'Verification report']],
  },
];

const TOC = [
  ['load', 'Load the examples'],
  ['smart-gateway', 'Smart Gateway case study'],
  ...OTHERS.map((o) => [o.id, o.title.split(':')[0]]),
];

export default function Examples() {
  return (
    <div className="container page with-toc">
      <Toc items={TOC} page="examples" />
      <article>
        <h1>Example projects</h1>
        <p className="lead">
          Four complete Sirius modeling projects. Each has the libraries, an insecure and a secure design,
          their diagrams, and reference reports produced by Alloy.
        </p>

        <section id="load">
          <h2>Load the examples</h2>
          <p>
            The four examples ship inside the plugin: no separate download is needed. Open the{' '}
            <b>VML Example Projects</b> wizard in one of three ways:
          </p>
          <ul>
            <li><Menu>File &gt; New &gt; Project…</Menu>, expand <b>VML (Vulnerability By Design)</b>, select <b>Example Projects</b>;</li>
            <li><Menu>File &gt; New &gt; Example…</Menu>, then <b>Example Projects</b> (shown directly when VML is the only example provider, otherwise under <i>VML (Vulnerability By Design)</i>);</li>
            <li>the link <i>Start from one of the example projects</i> on the second page of the <i>Architecture Project</i> wizard.</li>
          </ul>
          <div className="pair">
            <Annotated
              src="12-new-project-vml-examples.png"
              alt="New Project dialog with the VML category expanded"
              caption="File > New > Project…"
              notes={[
                { x: 29, y: 34, title: 'VML (Vulnerability By Design)', text: 'category.' },
                { x: 30, y: 41.3, title: 'Example Projects', text: 'loads the examples; Architecture Project starts an empty one (see the tutorial).' },
                { x: 57, y: 90.3, title: 'Next', text: 'opens the example wizard.' },
              ]}
            />
            <Annotated
              src="13-new-example-vml.png"
              alt="New Example dialog"
              caption="File > New > Example…"
              notes={[
                { x: 27, y: 21.9, title: 'Example Projects,', text: 'listed directly because VML is the only example provider here.' },
                { x: 59.8, y: 90.9, title: 'Next', text: 'opens the example wizard.' },
              ]}
            />
          </div>
          <Annotated
            src="14-wizard-example-projects.png"
            alt="VML Example Projects wizard"
            width="760px"
            caption="The VML Example Projects wizard."
            notes={[
              { x: 3, y: 18.4, title: 'Tick the examples', text: 'to load. Each becomes a project with the name of the Project column.' },
              { x: 70, y: 14, title: 'Architectures', text: 'of each example: an insecure and a secure design.' },
              { x: 92.3, y: 17, title: 'Select All / Deselect All.', text: '' },
              { x: 16, y: 41, title: 'Description', text: 'of the selected example, its architectures and the expected Alloy results.' },
              { x: 3, y: 74.3, title: 'Open the README and the diagram', text: 'of the first example after loading.' },
              { x: 90.4, y: 85, title: 'Finish', text: 'copies the checked examples into the workspace.' },
            ]}
          />
          <Annotated
            src="15-example-imported.png"
            alt="Workbench after loading the examples"
            caption="After Finish: the four projects are in the workspace and the Smart Gateway diagram is open."
            notes={[
              { x: 12, y: 19.5, title: 'The four projects', text: 'e-health, online-banking, smart-gateway and smart-home.' },
              { x: 33, y: 8.7, title: 'README.md', text: 'of the first example.' },
              { x: 63, y: 24, title: 'SmartGateway architecture', text: 'diagram, ready to verify.' },
            ]}
          />
          <p>
            In each project, expand <code>representations.aird</code> and double-click a diagram, or open an{' '}
            <code>architectures/*.vml</code> file; right-click it and choose <Menu>VML &gt; Verify with Alloy</Menu>.
            The examples are also available as <a href={asset('downloads/vml-examples.zip')}>vml-examples.zip</a> for{' '}
            <Menu>File &gt; Import… &gt; Existing Projects into Workspace</Menu>.
          </p>
        </section>

        <section id="smart-gateway">
          <h2>Smart Gateway case study</h2>
          <p>
            A user reaches a website that reads and writes a database. The insecure design attaches six CWE
            vulnerabilities to the request connector of the user and to the database:
          </p>
          <Code title="smart-gateway/architectures/design.vml">{SG}</Code>
          <Annotated
            src="ex-smart-gateway-1.png"
            alt="Smart Gateway insecure design diagram"
            caption="SmartGateway architecture (design.vml) in the Sirius editor."
            notes={[
              { x: 7, y: 19.5, title: 'Six vulnerability instances', text: 'from the CWE library (red boxes).' },
              { x: 51.4, y: 39.5, title: 'Four of them target UWReqConnector,', text: 'the request connector from User to Website (dashed red links).' },
              { x: 74, y: 30.5, title: 'CWE-732 and CWE-269', text: 'target the Database component.' },
              { x: 67.7, y: 13.4, title: 'Database', text: 'and its ports.' },
              { x: 51.5, y: 25, title: 'WDReqConnector [size 2, rate 1]:', text: 'a bounded connector.' },
              { x: 56, y: 47.5, title: 'User', text: 'with its output port PortDataReqUW and input port PortDataRespUW.' },
              { x: 92.4, y: 22.5, title: 'Architecture tools', text: 'of the palette.' },
              { x: 92.4, y: 36, title: 'Security tools', text: 'of the palette.' },
            ]}
          />
          <Annotated
            src="ex-smart-gateway-report.png"
            alt="Smart Gateway verification report"
            caption="Verify with Alloy on design.vml: three vulnerabilities found."
            notes={[
              { x: 9, y: 21.3, title: 'Model Explorer', text: 'with the four examples (and the tutorial project).' },
              { x: 36, y: 22, title: 'Summary:', text: '3 vulnerable, 3 not exhibited.' },
              { x: 29, y: 53.5, title: 'CWE-732, CWE-269 (Database) and CWE-400 (UWReqConnector) are Vulnerable.', text: 'UWReqConnector has no size or rate, so injections are not bounded.' },
              { x: 88.5, y: 47.8, title: 'Counterexample, Show in Alloy, CWE Reference, Generation Tree', text: 'for the selected row.' },
              { x: 34, y: 61, title: 'Vulnerability Report / Alloy Files', text: 'pages.' },
              { x: 16, y: 80.5, title: 'Alloy Generation Tree:', text: 'components, connectors, requirements and the verification commands generated from the model.' },
              { x: 60, y: 87, title: 'Console', text: 'with the verdict of each instance and the path of the report.' },
            ]}
          />
          <p>The secure design keeps the same architecture and vulnerabilities, and adds five security requirements:</p>
          <Code title="smart-gateway/architectures/design_secure.vml (secReq block)">{SG_SECURE}</Code>
          <Annotated
            src="ex-smart-gateway-2.png"
            alt="Smart Gateway secure design diagram"
            caption="SmartGatewaySecure: requirements are green boxes linked to their targets."
            notes={[
              { x: 34, y: 18.5, title: 'Requirements on UWReqConnector:', text: 'SenderIsAuthentic, DropInjectWhenNoSlot, NotKeepingMessages.' },
              { x: 63.7, y: 26, title: 'Requirements on Database:', text: 'InjectInterceptRequireAuthorization and PrivilegeAssignmentsAreLogged.' },
              { x: 44, y: 24, title: 'Green dashed links', text: 'connect each requirement to its target.' },
            ]}
          />
          <p>
            Verified with Alloy, <code>design_secure.vml</code> exhibits none of the six vulnerabilities, and
            no check is vacuous. <code>OnlySenderAndReceiverCanConnect</code> (CWE-200) is deliberately left out:
            on a concrete connector it would forbid every message and make the checks vacuous.
          </p>
          <Note>
            Expected results (checked by the plugin’s tests): <code>design.vml</code> CWE-732, CWE-269 and
            CWE-400 vulnerable (3 of 6); <code>design_secure.vml</code> none of 6. Reference reports are in{' '}
            <code>reports/</code>. Imports are relative (<code>import &lt;'../libs/cwe.vml'&gt;</code>): keep{' '}
            <code>libs/</code> next to <code>architectures/</code>.
          </Note>
        </section>

        {OTHERS.map((o) => (
          <section id={o.id} key={o.id}>
            <h2>{o.title}</h2>
            <p>{o.text}</p>
            <p className="muted">Files: <code>{o.files}</code></p>
            <p><b>Results.</b> {o.result}</p>
            <div className={o.shots.length > 2 ? 'gallery three' : 'gallery'}>
              {o.shots.map(([src, cap]) => (
                <Annotated key={src} src={src} alt={`${o.title}: ${cap}`} caption={cap} />
              ))}
            </div>
          </section>
        ))}

        <p>
          New to the tool? Start with the <a href={href('tutorial')}>tutorial</a>.
        </p>
      </article>
    </div>
  );
}
