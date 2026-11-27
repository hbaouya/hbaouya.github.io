import Code from '../components/Code.jsx';
import { Note, Toc, Menu } from '../components/Steps.jsx';
import { href } from '../route.js';

const TOC = [
  ['approach', 'The approach'],
  ['concepts', 'Concepts'],
  ['language', 'VML language'],
  ['libraries', 'Libraries'],
  ['catalogue', 'Vulnerabilities and requirements'],
  ['diagram', 'Diagram editor'],
  ['projects', 'Projects and examples'],
  ['commands', 'Commands'],
  ['verification', 'Verification'],
  ['report', 'Report editor'],
  ['instances', 'Counterexample viewer'],
  ['cli', 'Command line'],
  ['source', 'Building from source'],
];

const LIB = `
library vulnerability CWE {
	category authentication {
		vulnerability CWE_287_SenderSpoofing(CONNECTOR con) {
			reference "https://cwe.mitre.org/data/definitions/287.html"
			comment "The receiver on {{ con }} cannot prove that a message comes from its declared sender."
			alloy SenderSpoofing
		}
	}
}

library securityRequirement SC {
	category authentication {
		securityRequirement SenderIsAuthentic(CONNECTOR con) {
			comment "Every message injected into {{ con }} carries its real sender."
			alloy SenderIsAuthentic
			mitigates CWE.authentication.CWE_287_SenderSpoofing
		}
	}
}`;

const GRAMMAR = `
import <'../libs/cwe.vml'>              // one import per library, relative path
import <'../libs/sc.vml'>

system <Name> [scope <n>] {
	component <Name> { <Port> IN|OUT, ... };
	connector <Name> : <Component>.<OUT port> -> <Other component>.<IN port> [size <n>] [rate <n>];
}

vulnerabilities {
	vulnerability <Library>.<category>.<Definition>(<target>, ...);
}

secReq {
	secReq <Library>.<category>.<Requirement>(<target>, ...);
}`;

const CATALOGUE = [
  ['confidentiality', 'CWE-200', 'CWE_200_PayloadExposure', 'connector', 'Message exchanges expose sensitive information to an actor that is not explicitly authorized to access it.', 'OnlySenderAndReceiverCanConnect'],
  ['authentication', 'CWE-287', 'CWE_287_SenderSpoofing', 'connector', 'The receiver cannot prove that a message comes from its declared sender.', 'SenderIsAuthentic'],
  ['authorization', 'CWE-732', 'CWE_732_IncorrectPermissionAssignment', 'component', 'The component injects or intercepts messages without holding the corresponding authorization.', 'InjectInterceptRequireAuthorization'],
  ['repudiation', 'CWE-269', 'CWE_269_BadPrivilegeManagement', 'component', 'Privileges of the component are not assigned by another, accountable component.', 'PrivilegeAssignmentsAreLogged'],
  ['denialOfService', 'CWE-400', 'CWE_400_ConnectorBufferLimitedRate', 'connector', 'Messages are injected although the buffer or the sender’s rate is exhausted.', 'DropInjectWhenNoSlot'],
  ['denialOfService', 'CWE-772', 'CWE_772_UnreleasedBuffer', 'connector', 'The connector keeps messages buffered after they have been delivered.', 'NotKeepingMessages'],
];

export default function Guide({ data }) {
  return (
    <div className="container page with-toc">
      <Toc items={TOC} page="guide" />
      <article>
        <h1>User guide</h1>
        <p className="lead">
          How to model a software architecture with a component-based approach in VML, attach
          vulnerabilities and security requirements, and verify them with Alloy.
        </p>

        <section id="approach">
          <h2>The approach</h2>
          <p>
            VML follows the model-driven formal-methods approach of Rouland, Hamid and Jaskolka
            (<a href={href('publications')}>publications</a>). Security is handled at design time, on the
            architecture, before any code exists:
          </p>
          <ol>
            <li><b>Architecture.</b> The system is a set of components that communicate only through ports and connectors, which are asynchronous message-passing channels.</li>
            <li><b>Vulnerabilities.</b> Weaknesses from the CWE catalogue are specified once, formally, as Alloy properties over the reusable communication models, and gathered in a vulnerability library.</li>
            <li><b>Security requirements.</b> Properties that the architecture must enforce are specified the same way in a requirement library; each states which vulnerabilities it mitigates.</li>
            <li><b>Verification.</b> The architecture is translated to Alloy; for each vulnerability attached to an element, the Alloy Analyzer searches, within a bounded scope, for an execution in which it occurs.</li>
            <li><b>Iteration.</b> The designer reads the counterexamples, adds requirements, and verifies again until no vulnerability is exhibited.</li>
          </ol>
        </section>

        <section id="concepts">
          <h2>Concepts</h2>
          <table className="table">
            <thead><tr><th>Element</th><th>Meaning</th><th>Alloy</th></tr></thead>
            <tbody>
              <tr><td>System (architecture)</td><td>A closed set of components and connectors, with an optional Alloy scope.</td><td>one module, <code>ClosedArchitecture</code> fact</td></tr>
              <tr><td>Component</td><td>A unit of computation that owns ports.</td><td><code>one sig … extends Component</code></td></tr>
              <tr><td>Port</td><td>An interaction point of a component, <code>IN</code> or <code>OUT</code>.</td><td><code>DataPort</code> with <code>ownedBy</code> and <code>kind</code></td></tr>
              <tr><td>Connector</td><td>An asynchronous channel from an output port to an input port of another component, optionally with a buffer <code>size</code> and a <code>rate</code>.</td><td>message-passing connector (<code>CChannelMPS</code>)</td></tr>
              <tr><td>Vulnerability instance</td><td>A CWE definition applied to a component, port or connector.</td><td>one <code>check</code> and one witness <code>run</code></td></tr>
              <tr><td>Security requirement instance</td><td>A requirement applied to a component, port or connector.</td><td>a predicate in the <code>SecurityRequirements</code> fact</td></tr>
            </tbody>
          </table>
        </section>

        <section id="language">
          <h2>The VML language</h2>
          <p>A <code>.vml</code> file holds either one architecture or one library. The structure of an architecture:</p>
          <Code title="Syntax">{GRAMMAR}</Code>
          <ul>
            <li>Names must be valid identifiers, unique in their scope, and not Alloy keywords.</li>
            <li>A connector always goes from an <code>OUT</code> port to an <code>IN</code> port of another component. <code>size</code> is the number of buffer slots, <code>rate</code> the number of messages the sender may inject per step.</li>
            <li>Definitions are referenced by qualified name <code>Library.category.Definition</code>; the number and type of the arguments (<code>COMPONENT</code>, <code>PORT</code>, <code>CONNECTOR</code>) are checked.</li>
            <li>The legacy keyword <code>seqRec</code> is still accepted for <code>secReq</code>.</li>
            <li>Comments: <code>// line</code> and <code>/* block */</code>.</li>
          </ul>
          <p>Editor features: syntax highlighting, outline, completion (<Menu>Ctrl+Space</Menu>), hyperlinks to definitions (<Menu>Ctrl+Click</Menu>), quick validation, formatting (<Menu>Ctrl+Shift+F</Menu>, also the layout used when the diagram saves).</p>
        </section>

        <section id="libraries">
          <h2>Libraries</h2>
          <p>
            Vulnerabilities and requirements are defined once in libraries and reused by every architecture.
            Each definition has typed parameters, an optional CWE reference, a comment (<code>{'{{ con }}'}</code> is
            replaced by the argument in reports) and the name of its Alloy signature (vulnerability) or predicate
            (requirement). A requirement lists the vulnerabilities it <code>mitigates</code>.
          </p>
          <Code title="libs/cwe.vml and libs/sc.vml (excerpt)">{LIB}</Code>
          <p>
            The validator checks that the <code>alloy</code> name exists in the CWE Alloy library and that its
            parameter matches. To add a vulnerability, add its Alloy signature to the library (see the{' '}
            <a href={data.site.alloyLibraryUrl}>CWE Alloy library</a>), then a definition in your <code>.vml</code> library.
          </p>
        </section>

        <section id="catalogue">
          <h2>Vulnerabilities and requirements provided</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Category</th><th>CWE</th><th>Definition (target)</th><th>Meaning</th><th>Mitigated by</th></tr></thead>
              <tbody>
                {CATALOGUE.map(([cat, cwe, def, target, text, req]) => (
                  <tr key={def}>
                    <td>{cat}</td>
                    <td><a href={`https://cwe.mitre.org/data/definitions/${cwe.slice(4)}.html`}>{cwe}</a></td>
                    <td><code>{def}</code> ({target})</td>
                    <td>{text}</td>
                    <td><code>{req}</code></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Note>
            <code>OnlySenderAndReceiverCanConnect</code> requires the connector to carry every port of both
            components, so on a concrete connector it forbids any message and the checks become vacuous. The
            secure examples leave it out for that reason. CWE-400 is only exhibited on a connector without a
            bounded <code>size</code>/<code>rate</code> or without <code>DropInjectWhenNoSlot</code>.
          </Note>
        </section>

        <section id="diagram">
          <h2>Diagram editor (Sirius)</h2>
          <p>
            Projects created by the wizard and the examples are modeling projects with the{' '}
            <i>VulnerabilityDesign</i> viewpoint enabled. For an existing project: right-click it,{' '}
            <Menu>Configure &gt; Convert to Modeling Project</Menu>, then <Menu>Viewpoints Selection</Menu> and
            tick <i>VulnerabilityDesign</i>. Expand the <code>.vml</code> file in the Model Explorer, right-click
            the <code>system</code>, <Menu>New Representation &gt; Architecture diagram</Menu>.
          </p>
          <table className="table">
            <thead><tr><th>Palette tool</th><th>Use</th></tr></thead>
            <tbody>
              <tr><td>Component</td><td>Click in the diagram background.</td></tr>
              <tr><td>Input port / Output port</td><td>Click on a component; the port is drawn on its border (green input, orange output).</td></tr>
              <tr><td>Connector</td><td>Drag from an output port to an input port of another component.</td></tr>
              <tr><td>Vulnerability… / Security requirement…</td><td>Pick a definition from the imported libraries; it appears as a red or green box.</td></tr>
              <tr><td>Target</td><td>Link a vulnerability or requirement to the component, port or connector it applies to.</td></tr>
            </tbody>
          </table>
          <p>
            Direct edit (double-click or F2) renames an element. Deleting a component or a port also deletes
            the connectors and instances that would dangle. Every change is written back to the <code>.vml</code>{' '}
            text with the formatter. <i>Validate</i> on the diagram background shows the same problems as the text editor.
          </p>
        </section>

        <section id="projects">
          <h2>Projects and examples</h2>
          <ul>
            <li><Menu>File &gt; New &gt; Project… &gt; VML (Vulnerability By Design) &gt; Architecture Project</Menu> creates a project with the libraries, a first architecture (Client, Server, Database with three vulnerabilities), a README and a diagram (see the <a href={href('tutorial', 'step-1')}>tutorial</a>).</li>
            <li><Menu>File &gt; New &gt; Project… &gt; VML (Vulnerability By Design) &gt; Example Projects</Menu> (also under <Menu>File &gt; New &gt; Example…</Menu>) loads the four example projects (see <a href={href('examples', 'load')}>Examples</a>).</li>
          </ul>
          <p>Layout of a project:</p>
          <table className="table">
            <tbody>
              <tr><td><code>libs/cwe.vml</code>, <code>libs/sc.vml</code></td><td>vulnerability and requirement libraries</td></tr>
              <tr><td><code>architectures/*.vml</code></td><td>the architectures</td></tr>
              <tr><td><code>representations.aird</code></td><td>Sirius diagrams</td></tr>
              <tr><td><code>alloy-gen/&lt;system&gt;/</code></td><td>generated module, CWE library, reports and <code>instances/</code> (regenerated, not versioned)</td></tr>
            </tbody>
          </table>
        </section>

        <section id="commands">
          <h2>Commands</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Command</th><th>Shortcut</th><th>Where</th><th>What it does</th></tr></thead>
              <tbody>
                <tr><td>Generate Alloy</td><td>Ctrl+Alt+V G</td><td>toolbar, <i>VML</i> menu of <code>.vml</code> files, VML editor</td><td>Writes <code>alloy-gen/&lt;system&gt;/&lt;system&gt;.als</code> with the CWE library and opens it.</td></tr>
                <tr><td>Verify with Alloy</td><td>Ctrl+Alt+V V</td><td>same</td><td>Generates, runs every check, writes the reports and opens the report editor.</td></tr>
                <tr><td>Show Alloy Generation Tree</td><td>Ctrl+Alt+V T</td><td>same</td><td>Opens the view that maps each VML element to the Alloy it produced.</td></tr>
                <tr><td>Execute Alloy Commands</td><td>Ctrl+Alt+X A</td><td>Alloy editor, <code>.als</code> files</td><td>Runs every <code>run</code>/<code>check</code> in the background; results in the <i>Alloy Analyzer</i> console.</td></tr>
                <tr><td>Open a counterexample</td><td></td><td>report button, or double-click <code>instances/*.xml</code></td><td>Opens the Alloy Instance Viewer.</td></tr>
              </tbody>
            </table>
          </div>
          <p>The Alloy editor (<code>.als</code>) highlights Alloy 6 and validates with the real Alloy parser and type checker, so its errors are exactly Alloy’s.</p>
        </section>

        <section id="verification">
          <h2>Verification</h2>
          <p>
            For each vulnerability instance the generated module contains a <code>check</code>, which looks for
            a scenario in which the vulnerability occurs, and a witness <code>run</code>, which shows that
            messages can flow on the target. The security requirements are added as a fact. The checks run
            in-process with the embedded Alloy 6 analyzer (SAT4J) within the scope of the system (default 5 when
            no <code>scope</code> is given).
          </p>
          <table className="table">
            <thead><tr><th>Verdict</th><th>Check</th><th>Witness run</th></tr></thead>
            <tbody>
              <tr><td><span className="badge bad">Vulnerable</span></td><td>counterexample found</td><td>any</td></tr>
              <tr><td><span className="badge ok">Not exhibited</span></td><td>no counterexample</td><td>instance found</td></tr>
              <tr><td><span className="badge warn">Vacuous</span></td><td>no counterexample</td><td>no instance: nothing can happen on the target</td></tr>
              <tr><td><span className="badge">Not verified</span></td><td colSpan="2">the definition has no <code>alloy</code> binding</td></tr>
              <tr><td><span className="badge">Inconsistent model</span></td><td colSpan="2">the <code>Consistency</code> run finds no instance at all</td></tr>
            </tbody>
          </table>
          <p>
            A larger scope explores more scenarios but takes longer. Each verification writes{' '}
            <code>&lt;system&gt;.vmlreport</code>, <code>&lt;system&gt;-report.html</code>, <code>&lt;system&gt;-report.tex</code>,
            and in <code>instances/</code> the Alloy XML of every solution and the SVG graph of every counterexample.
          </p>
        </section>

        <section id="report">
          <h2>Report editor</h2>
          <ul>
            <li><b>Vulnerability Report</b> page: summary tiles, a sortable table (verdict, vulnerability, target, CWE, mitigating requirements, time), buttons <i>Show in Alloy</i>, <i>Counterexample</i>, <i>CWE Reference</i>, <i>Generation Tree</i>, and details of the selected instance. The toolbar re-runs the verification, regenerates Alloy, exports LaTeX and opens the HTML report.</li>
            <li><b>Alloy Files</b> page: the generated module and library files with their commands, <i>Open</i>, <i>Execute</i>, and the outcome of the last execution.</li>
          </ul>
          <p>See it step by step in the <a href={href('tutorial', 'step-5')}>tutorial</a>.</p>
        </section>

        <section id="instances">
          <h2>Counterexample viewer (Alloy Instance Viewer)</h2>
          <p>It opens every Alloy solution file (any XML whose root is <code>&lt;alloy&gt;</code>) with three pages:</p>
          <ul>
            <li><b>Graph</b>: one box per atom coloured by kind (components, connectors, messages, authorizations, payloads, properties), one arrow per tuple, integer and enumeration values inside the boxes. The skolem witnesses of the command are drawn in red. <i>Time step</i> projects on one <code>Tick</code>; <i>Ports</i> shows ports as nodes; <i>Library internals</i> shows orderings and private relations. Zoom, click a box for its relations, double-click to find it in the tree, <i>Export SVG…</i>.</li>
            <li><b>Tree</b>: signatures, sub-signatures and atoms with field values, subset signatures, relations with their tuples, skolem witnesses.</li>
            <li><b>XML</b>: the file itself.</li>
          </ul>
        </section>

        <section id="cli">
          <h2>Command line</h2>
          <p>
            <code>semcomdt.swarchitecture.vulnerability.vml.VMLMain [--out dir] file.vml…</code>, with the{' '}
            <code>vml</code> bundle and its dependencies on the classpath, verifies models without Eclipse. Exit code
            0: nothing found; 1: the model has errors; 2: at least one vulnerability found. Useful in continuous
            integration.
          </p>
        </section>

        <section id="source">
          <h2>Building from source</h2>
          <p>
            The source is a Maven/Tycho build of Eclipse plugin projects. With <code>JAVA_HOME</code> pointing to JDK 17
            and Maven 3.9: <code>mvn verify</code> regenerates the EMF and Xtext code, compiles, runs the tests and
            produces the update site in <code>releng/…repository/target/repository</code>. To develop in Eclipse:{' '}
            <Menu>File &gt; Import &gt; Existing Projects into Workspace</Menu> with <i>Search for nested projects</i>,
            set the target platform from <code>releng/…target</code>, then <Menu>Run As &gt; Eclipse Application</Menu>.
            {' '}Download the source and read the role of each project on the <a href={href('source')}>Source code</a> page.
          </p>
        </section>
      </article>
    </div>
  );
}
