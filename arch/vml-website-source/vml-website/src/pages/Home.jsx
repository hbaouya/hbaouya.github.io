import { asset, updateSiteUrl } from '../data.js';
import { href } from '../route.js';
import CopyField from '../components/CopyField.jsx';

const FEATURES = [
  ['Model as text or diagram', 'Write the architecture in the VML language (Xtext editor with completion, validation and formatting) or draw it with the Sirius diagram editor. Both edit the same .vml file.'],
  ['Component-based', 'Components own typed IN/OUT ports; connectors link an output port to an input port of another component, with an optional buffer size and rate.'],
  ['CWE vulnerabilities', 'Attach CWE weaknesses (200, 287, 732, 269, 400, 772) to components and connectors from a reusable vulnerability library.'],
  ['Security requirements', 'Attach the requirements that mitigate them (authentic sender, authorization, logged privileges, buffer policies…) from a requirement library.'],
  ['Formal verification with Alloy 6', 'One click generates an Alloy module and checks every vulnerability: Vulnerable, Not exhibited or Vacuous, with the embedded Alloy 6 analyzer.'],
  ['Explain the results', 'Report editor, counterexample graph and tree viewer, generation tree from VML to Alloy, HTML and LaTeX reports ready for papers.'],
];

export default function Home({ data }) {
  const p = data.project;
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="eyebrow">Eclipse plugin · version {p.version}</div>
            <h1>{p.name}</h1>
            <p className="lead">{p.tagline}</p>
            <div className="cta">
              <a className="btn primary" href={href('download')}>Install in Eclipse</a>
              <a className="btn" href={href('tutorial')}>Follow the tutorial</a>
            </div>
            <CopyField label="Update site" value={updateSiteUrl(data)} />
          </div>
          <a className="hero-shot" href={href('tutorial', 'step-5')}>
            <img src={asset('screens/ex-smart-gateway-report.png')} alt="VML verification report in Eclipse" />
          </a>
        </div>
      </section>

      <section className="container">
        <h2 className="center">From architecture to formal proof</h2>
        <ol className="pipeline">
          <li><b>Model</b><span>components, ports, connectors</span></li>
          <li><b>Annotate</b><span>CWE vulnerabilities and security requirements</span></li>
          <li><b>Generate</b><span>an Alloy 6 module per architecture</span></li>
          <li><b>Verify</b><span>one check per vulnerability</span></li>
          <li><b>Explain</b><span>reports and counterexamples</span></li>
        </ol>
        <div className="cards">
          {FEATURES.map(([t, d]) => (
            <div className="card" key={t}>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container split">
        <div>
          <h2>Getting started</h2>
          <ol className="plain">
            <li>Install JDK 17 and <a href={data.site.eclipseDownloadUrl}>Eclipse 2024-12 Modeling Tools</a>.</li>
            <li>Add the update site in <i>Help &gt; Install New Software…</i> (<a href={href('download', 'install')}>details</a>).</li>
            <li>Load the examples with <i>File &gt; New &gt; Project… &gt; VML &gt; Example Projects</i>, or start your own with <i>Architecture Project</i>.</li>
            <li>Right-click a <code>.vml</code> file and choose <i>VML &gt; Verify with Alloy</i>.</li>
          </ol>
        </div>
        <div>
          <h2>Research</h2>
          <p>
            VML implements the model-driven formal-methods approach published in the Journal of Systems
            and Software (2025) and the reusable communication models of Future Generation Computer
            Systems (2020).
          </p>
          <a className="btn" href={href('publications')}>See the publications</a>
        </div>
      </section>
    </>
  );
}
