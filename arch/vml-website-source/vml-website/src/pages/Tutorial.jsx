import Annotated from '../components/Annotated.jsx';
import Code from '../components/Code.jsx';
import { Step, Note, Toc, Menu } from '../components/Steps.jsx';
import { href } from '../route.js';

const ARCH = `
import <'../libs/cwe.vml'>
import <'../libs/sc.vml'>

system TravelBooking scope 6 {
	component Client { RequestOut OUT, ResponseIn IN };
	component Server { RequestIn IN, ResponseOut OUT, QueryOut OUT, ResultIn IN };
	component Database { QueryIn IN, ResultOut OUT };

	connector ClientRequest : Client.RequestOut -> Server.RequestIn size 2 rate 1;
	connector ServerResponse : Server.ResponseOut -> Client.ResponseIn;
	connector ServerQuery : Server.QueryOut -> Database.QueryIn;
	connector DatabaseResult : Database.ResultOut -> Server.ResultIn;
}

vulnerabilities {
	vulnerability CWE.authentication.CWE_287_SenderSpoofing(ClientRequest);
	vulnerability CWE.authorization.CWE_732_IncorrectPermissionAssignment(Database);
	vulnerability CWE.denialOfService.CWE_400_ConnectorBufferLimitedRate(ClientRequest);
}

secReq {
	// Uncomment the requirements one by one and verify again to see the vulnerabilities disappear.
	// secReq SC.authentication.SenderIsAuthentic(ClientRequest);
	// secReq SC.authorization.InjectInterceptRequireAuthorization(Database);
	// secReq SC.denialOfService.DropInjectWhenNoSlot(ClientRequest);
}`;

const SECURE = `
secReq {
	secReq SC.authentication.SenderIsAuthentic(ClientRequest);
	secReq SC.authorization.InjectInterceptRequireAuthorization(Database);
	secReq SC.denialOfService.DropInjectWhenNoSlot(ClientRequest);
}`;

const ALLOY = `
module travel_booking

open Architecture/cbsemetamodel
open Architecture/connectorMPS
open Architecture/constraint
open Architecture/property
open cwe

/* Components */
one sig Client, Server, Database extends Component {}
fact ClosedArchitecture { Component = Client + Server + Database }

/* Ports */
one sig Client_RequestOut extends DataPort {} { ownedBy = Client and kind = OUTPUT }
one sig Server_RequestIn extends DataPort {} { ownedBy = Server and kind = INPUT }
...`;

const TOC = [
  ['step-1', '1. Create the project'],
  ['step-2', '2. Tour of the project'],
  ['step-3', '3. Model the architecture in VML'],
  ['step-4', '4. Generate the Alloy module'],
  ['step-5', '5. Verify with Alloy'],
  ['step-6', '6. Inspect the Alloy files'],
  ['step-7', '7. Read the counterexample'],
  ['step-8', '8. Add security requirements'],
  ['step-9', '9. Share the results'],
];

export default function Tutorial() {
  return (
    <div className="container page with-toc">
      <Toc items={TOC} page="tutorial" />
      <article>
        <h1>Tutorial: verify a three-tier booking system</h1>
        <p className="lead">
          This walkthrough builds a concrete component-based architecture, <b>TravelBooking</b> (a client, a
          server and a database), attaches three CWE vulnerabilities, verifies them with Alloy, explains the
          counterexample Alloy finds, and adds the security requirements that remove it. Every screenshot
          comes from Eclipse 2024-12 with VML {`2.1.0`}; hover over or tap the numbered markers.
        </p>
        <Note>
          Before you start, install the plugin (<a href={href('download', 'install')}>Download and install</a>). The
          tutorial takes about 15 minutes. A larger case study with the same steps is the{' '}
          <a href={href('examples', 'smart-gateway')}>Smart Gateway example</a>.
        </Note>

        <Step n={1} title="Create the project with the wizard">
          <p>
            Open <Menu>File &gt; New &gt; Project…</Menu>, expand <b>VML (Vulnerability By Design)</b>, select{' '}
            <b>Architecture Project</b> and click <Menu>Next</Menu>.
          </p>
          <div className="pair">
            <Annotated
              src="01-wizard-project.png"
              alt="Architecture Project wizard, first page"
              caption="First page: the Eclipse project."
              notes={[
                { x: 54, y: 15.5, title: 'Project name.', text: 'The folder created in the workspace, here travel-booking.' },
                { x: 46, y: 26.2, title: 'Location.', text: 'Keep the default workspace location or untick to choose another folder.' },
                { x: 57.6, y: 90.3, title: 'Next', text: 'goes to the system page.' },
              ]}
            />
            <Annotated
              src="02-wizard-system.png"
              alt="Architecture Project wizard, system page"
              caption="Second page: the system and a preview of the files."
              notes={[
                { x: 55, y: 14.7, title: 'System name.', text: 'The name of the architecture (a valid identifier): TravelBooking.' },
                { x: 3, y: 19.2, title: 'Open the diagram', text: 'when the project is created.' },
                { x: 30, y: 36, title: 'Preview', text: 'of everything the wizard writes: libraries, the first architecture, the Sirius representation file.' },
                { x: 90, y: 90.3, title: 'Finish', text: 'creates the project.' },
              ]}
            />
          </div>
          <p>
            The wizard creates a Sirius modeling project with the Xtext nature, copies the CWE library
            (<code>libs/cwe.vml</code>) and the security-requirement library (<code>libs/sc.vml</code>), and
            writes a first architecture with three components and three vulnerabilities.
          </p>
        </Step>

        <Step n={2} title="Tour of the project">
          <p>The architecture diagram opens as soon as the wizard finishes.</p>
          <Annotated
            src="03-new-project-diagram.png"
            alt="New project with its architecture diagram"
            notes={[
              { x: 9, y: 26.3, title: 'Model Explorer.', text: 'architectures/ holds the .vml models, libs/ the libraries, alloy-gen/ the generated Alloy and reports, representations.aird the diagrams.' },
              { x: 60, y: 18, title: 'Components', text: 'are containers: Client, Server and Database.' },
              { x: 55, y: 39.5, title: 'Ports and connectors.', text: 'Output ports are orange, input ports green; a connector is an arrow from an output port to an input port, labelled with its size and rate.' },
              { x: 31, y: 16, title: 'Vulnerability instances', text: 'are red boxes, linked to the component or connector they target by a dashed red line.' },
              { x: 95, y: 27.8, title: 'Palette.', text: 'Architecture tools (component, input port, output port, connector) and Security tools (vulnerability, security requirement, target link).' },
              { x: 48.6, y: 78.3, title: 'Properties.', text: 'Edit the selected element: here the system name and its Alloy scope (6).' },
            ]}
          />
          <p>
            To edit the diagram, pick a tool in the palette and click in the diagram: a component in the
            background, a port on the border of a component, a connector from an output port to an input port
            of another component. Double-click a name to rename it. A vulnerability or requirement is picked
            from the libraries the file imports, then linked to its targets with the <i>Target</i> tool. Every
            change is saved back to the <code>.vml</code> text, and deleting a component also deletes the
            connectors and instances that depended on it.
          </p>
        </Step>

        <Step n={3} title="Model the architecture in VML">
          <p>
            Open <code>architectures/travel_booking.vml</code>. The text editor and the diagram edit the same
            model; use whichever is more convenient. This is the whole architecture:
          </p>
          <Code title="architectures/travel_booking.vml">{ARCH}</Code>
          <ul>
            <li><code>import</code> brings the vulnerability and requirement libraries (paths relative to the file).</li>
            <li><code>system TravelBooking scope 6</code> names the architecture; <code>scope</code> is the Alloy scope of the checks (optional).</li>
            <li>A <code>component</code> declares its ports, each <code>IN</code> or <code>OUT</code>.</li>
            <li>A <code>connector</code> goes from an <code>OUT</code> port to an <code>IN</code> port of another component; <code>size</code> (buffer slots) and <code>rate</code> are optional.</li>
            <li><code>vulnerabilities</code> attaches CWE definitions, referenced as <code>Library.category.Definition</code>, to a component or a connector.</li>
            <li><code>secReq</code> attaches the security requirements (all commented out for now).</li>
          </ul>
          <Annotated
            src="04-vml-editor-generation-tree.png"
            alt="VML text editor with the Alloy generation tree"
            notes={[
              { x: 38, y: 12.5, title: 'Imports', text: 'of the CWE and SC libraries. Ctrl+Click opens a definition.' },
              { x: 41, y: 26.8, title: 'The system', text: 'and its components with typed ports.' },
              { x: 71.5, y: 36.2, title: 'Connector', text: 'with a buffer of 2 slots and a rate of 1.' },
              { x: 37, y: 47.5, title: 'Vulnerability instances.', text: 'Ctrl+Space proposes the definitions of the imported libraries and checks the argument type (COMPONENT, PORT or CONNECTOR).' },
              { x: 35, y: 59.5, title: 'Security requirements', text: 'to uncomment later (step 8).' },
              { x: 14, y: 77.8, title: 'Alloy Generation Tree', text: 'shows which Alloy each VML element produces (step 4).' },
            ]}
          />
          <Note>
            The editor validates as you type: invalid or duplicate names, names reserved by Alloy, a
            connector in the wrong direction, a wrong argument type, an unresolved import or a duplicated
            instance are underlined, with the same messages in the diagram (<i>Validate</i> on its
            background). <Menu>Ctrl+Shift+F</Menu> formats the file.
          </Note>
        </Step>

        <Step n={4} title="Generate the Alloy module">
          <p>
            Right-click the file and choose <Menu>VML &gt; Generate Alloy</Menu> (<Menu>Ctrl+Alt+V G</Menu>). The
            module is written to <code>alloy-gen/travel_booking/travel_booking.als</code>, next to the CWE Alloy
            library, and opens in the Alloy editor. The builder also regenerates it on every save.
          </p>
          <Annotated
            src="05-alloy-editor.png"
            alt="Generated Alloy module in the Alloy editor"
            notes={[
              { x: 17.8, y: 4.8, title: 'Execute Alloy Commands', text: '(Ctrl+Alt+X A) runs every run/check of the file with the embedded Alloy 6 analyzer.' },
              { x: 33, y: 26.7, title: 'Library modules', text: 'opened by every generated module: the component metamodel, connectors and message passing, constraints, properties and the CWE signatures.' },
              { x: 46, y: 36.2, title: 'One signature per component', text: 'and a fact that closes the architecture.' },
              { x: 69, y: 50, title: 'One signature per port', text: 'with its owner and direction; connectors follow.' },
              { x: 12, y: 71, title: 'Generation tree.', text: 'One node per VML element with the Alloy it produced. Double-click jumps to the Alloy line; Show in VML Model goes back to the source.' },
            ]}
          />
          <Code lang="alloy" title="alloy-gen/travel_booking/travel_booking.als (beginning)">{ALLOY}</Code>
          <p>
            For each vulnerability instance the module contains one <code>check</code> (a counterexample is a
            scenario in which the vulnerability occurs) and one witness <code>run</code> (it shows that messages
            can flow on the target at all, so a passing check is not vacuous). A <code>Consistency</code> run
            checks that the architecture and its requirements have an instance.
          </p>
        </Step>

        <Step n={5} title="Verify with Alloy">
          <p>
            Right-click <code>travel_booking.vml</code> and choose <Menu>VML &gt; Verify with Alloy</Menu>{' '}
            (<Menu>Ctrl+Alt+V V</Menu>). VML generates the module, runs every command in the background and
            opens the verification report.
          </p>
          <Annotated
            src="06-report.png"
            alt="Vulnerability report of TravelBooking"
            notes={[
              { x: 37, y: 12.6, title: 'Overall result:', text: 'one vulnerability found by Alloy.' },
              { x: 20, y: 27, title: 'Summary tiles:', text: '1 vulnerable, 2 not exhibited, 0 vacuous, 0 not verified.' },
              { x: 63, y: 27, title: 'Context:', text: 'the model, the Alloy module and scope, the time of the run and the consistency of the architecture.' },
              { x: 33, y: 48.7, title: 'CWE-732 on Database is Vulnerable:', text: 'Alloy found a scenario in which Database injects or intercepts messages without the corresponding authorization.' },
              { x: 9, y: 46, title: 'CWE-287 and CWE-400 on ClientRequest are Not exhibited', text: 'within the scope (ClientRequest has a bounded buffer and rate).' },
              { x: 88.5, y: 44, title: 'Actions on the selected row:', text: 'Show in Alloy, Counterexample, CWE Reference (MITRE page), Generation Tree.' },
              { x: 50, y: 80, title: 'Details', text: 'of the selected instance: verdict, definition, Alloy check and witness, reference.' },
              { x: 88, y: 12.6, title: 'Toolbar:', text: 're-run the verification, regenerate Alloy, show the generation tree, export LaTeX, open the HTML report, refresh.' },
            ]}
          />
          <table className="table">
            <thead>
              <tr><th>Verdict</th><th>Meaning</th></tr>
            </thead>
            <tbody>
              <tr><td><span className="badge bad">Vulnerable</span></td><td>Alloy found a scenario in which the vulnerability occurs; the counterexample is saved.</td></tr>
              <tr><td><span className="badge ok">Not exhibited</span></td><td>No scenario within the scope exhibits the vulnerability.</td></tr>
              <tr><td><span className="badge warn">Vacuous</span></td><td>No message can be exchanged on the target within the scope, so the check proves nothing (usually a requirement that is too strong).</td></tr>
              <tr><td><span className="badge">Not verified</span></td><td>The definition has no Alloy binding.</td></tr>
              <tr><td><span className="badge">Inconsistent model</span></td><td>The architecture and its requirements have no instance at all.</td></tr>
            </tbody>
          </table>
        </Step>

        <Step n={6} title="Inspect the Alloy files">
          <p>The <i>Alloy Files</i> page of the report lists everything the verification wrote, and the outcome of each Alloy command.</p>
          <Annotated
            src="07-alloy-files.png"
            alt="Alloy Files page of the report"
            notes={[
              { x: 17, y: 25.5, title: 'Generated files:', text: 'the module, the CWE library files, the HTML, LaTeX and .vmlreport reports, and the instances/ folder (Alloy XML solutions and SVG graphs). Double-click to open.' },
              { x: 51.5, y: 71.7, title: 'check V2_CWE_732…: counterexample found.', text: 'That is the vulnerable instance; its witness run V2 found an instance, so the result is meaningful.' },
              { x: 60, y: 66.6, title: 'The checks of CWE-287 and CWE-400', text: 'found no counterexample, and their witness runs found instances.' },
              { x: 77, y: 20, title: 'Alloy Analyzer console', text: 'with the outcome and time of each command.' },
              { x: 14, y: 91.7, title: 'Pages', text: 'of the report editor.' },
            ]}
          />
        </Step>

        <Step n={7} title="Read the counterexample">
          <p>
            Select the vulnerable row and click <Menu>Counterexample</Menu>. The <b>Alloy Instance Viewer</b>{' '}
            opens the scenario Alloy found, as a graph, a tree and the raw XML.
          </p>
          <Annotated
            src="08-counterexample-graph.png"
            alt="Counterexample graph for CWE-732"
            notes={[
              { x: 34, y: 13.5, title: 'The command', text: 'whose counterexample this is, with its exact scope (3 components, 8 ports, 4 connectors).' },
              { x: 11, y: 18.7, title: 'Time step:', text: 'all steps, or one Tick (like Alloy’s projection).' },
              { x: 21.5, y: 18.7, title: 'Ports and Library internals', text: 'show the ports as nodes and the private relations of the library.' },
              { x: 41.5, y: 18.7, title: 'Export SVG…', text: 'for papers and slides.' },
              { x: 65.5, y: 79, title: 'The witness BadPrivilegeVerification', text: '(red border) is the skolem the check found: an exchange v on a connector con…' },
              { x: 64.5, y: 59.5, title: '…on DatabaseResult (dashed red arrow con):', text: 'the connector on which Database acts without the matching authorization.' },
              { x: 40, y: 63, title: 'The message exchange MsgExch', text: 'sent at Tick1 with its payload: the concrete action that violates the property.' },
              { x: 53.5, y: 31, title: 'Atoms of the architecture', text: 'with their roles at each Tick (c1 sender, c2 receiver).' },
            ]}
          />
          <div className="pair">
            <Annotated
              src="09-counterexample-graph-ports-step.png"
              alt="Counterexample projected on Tick2 with ports"
              caption="Time step Tick2 with Ports ticked: the connectors point to the ports they connect, each port to its owner."
              notes={[
                { x: 11, y: 18.7, title: 'Projection', text: 'on Tick2.' },
                { x: 50, y: 39, title: 'Ports', text: 'with their kind (INPUT/OUTPUT).' },
                { x: 49.7, y: 30, title: 'Database', text: 'is both c1 and c2 of the property at this step.' },
              ]}
            />
            <Annotated
              src="10-counterexample-tree.png"
              alt="Counterexample tree"
              caption="Tree page: the same solution organised like Alloy’s tree view."
              notes={[
                { x: 9, y: 21.3, title: 'Signatures', text: 'with their atoms and field values.' },
                { x: 11, y: 49.4, title: 'Subset signatures', text: '(the connector kinds).' },
                { x: 9, y: 62.2, title: 'Relations', text: 'with their tuples, e.g. Port <: ownedBy.' },
                { x: 7, y: 91.7, title: 'Graph, Tree, XML', text: 'pages.' },
              ]}
            />
          </div>
          <p>
            Reading it: nothing in the architecture requires Database to hold an authorization before it
            injects or intercepts a message on its connectors, so Alloy builds a run in which it does. That is
            exactly CWE-732, <i>Incorrect Permission Assignment for Critical Resource</i>.
          </p>
        </Step>

        <Step n={8} title="Add security requirements and verify again">
          <p>
            Uncomment the requirements in the <code>secReq</code> block (or add them with the{' '}
            <i>Security requirement</i> tool of the palette, which draws them as green boxes):
          </p>
          <Code title="architectures/travel_booking.vml (secReq block)">{SECURE}</Code>
          <p>
            Each requirement is an Alloy predicate added as a fact of the module, and each one declares the
            vulnerability it <code>mitigates</code>; the report lists it in the <i>Mitigated by</i> column.{' '}
            <code>InjectInterceptRequireAuthorization(Database)</code> requires an authorization for every
            inject or intercept action of Database, which removes the counterexample of step 7. Run{' '}
            <Menu>VML &gt; Verify with Alloy</Menu> again: the report now shows no vulnerable instance, and
            the witness runs still find instances, so the result is not vacuous. The secure Smart Gateway
            design shows the same outcome with six vulnerabilities (<a href={href('examples', 'smart-gateway')}>see it</a>).
          </p>
          <Note kind="warn">
            A requirement that is too strong can forbid every message on a connector. The checks then pass
            for the wrong reason, and the report marks them <b>Vacuous</b> instead of Not exhibited.
          </Note>
        </Step>

        <Step n={9} title="Share the results">
          <p>
            Every verification writes, next to the Alloy module, a <code>.vmlreport</code> (opened by the report
            editor, with relative paths so it can be shared), an HTML report and a LaTeX article. The HTML report
            embeds the graph of each counterexample:
          </p>
          <Annotated
            src="11-html-report-counterexample.png"
            alt="HTML report with a counterexample graph"
            width="760px"
            caption="HTML report of the online-banking example."
            notes={[
              { x: 55.5, y: 27, title: 'Verdict', text: 'per vulnerability instance, with its CWE reference.' },
              { x: 67, y: 33.4, title: 'Counterexample', text: 'link to the Alloy XML (open it in Eclipse or in the Alloy visualizer).' },
              { x: 80.5, y: 46, title: 'Counterexample graph', text: '(SVG), folded under Show the counterexample graph.' },
            ]}
          />
          <p>
            Build the LaTeX report with <code>pdflatex &lt;system&gt;-report.tex</code>; the result table alone is
            between <code>% BEGIN VML TABLE</code> and <code>% END VML TABLE</code>, ready to paste in a paper.
            The toolbar of the report editor exports it too.
          </p>
          <p>
            Next: the <a href={href('guide')}>user guide</a> describes the language and every command, and the{' '}
            <a href={href('examples')}>examples</a> are larger architectures to explore.
          </p>
        </Step>
      </article>
    </div>
  );
}
