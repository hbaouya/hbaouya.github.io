import { href } from '../route.js';

export default function About({ data }) {
  const m = data.maintainer;
  return (
    <div className="container page narrow">
      <h1>About</h1>
      <p className="lead">
        {data.project.name} ({data.project.shortName}) is an Eclipse tool to design secure software
        architectures: model components and connectors, attach CWE vulnerabilities and security
        requirements, and verify them with the Alloy Analyzer.
      </p>

      <h2 id="maintainer">Maintainer</h2>
      <div className="card person">
        <div className="avatar" aria-hidden="true">
          {m.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}
        </div>
        <div>
          <h3>{m.name}</h3>
          <div className="muted">{m.role}</div>
          {m.email && <div><a href={`mailto:${m.email}`}>{m.email}</a></div>}
          {m.url && <div><a href={m.url}>{m.url}</a></div>}
        </div>
      </div>

      <h2>Version</h2>
      <p>
        Version {data.project.version}
        {data.project.releaseDate ? `, released ${data.project.releaseDate}` : ''}. Built for Eclipse 2024-12 on
        JDK 17 with Xtext 2.37, Sirius 7.4 and Alloy 6.0.0.
      </p>

      <h2>Research background</h2>
      <p>
        The approach and the reusable Alloy communication models come from the work of Quentin Rouland,
        Brahim Hamid and Jason Jaskolka (<a href={href('publications')}>publications</a>).
      </p>

      <h2>Links</h2>
      <ul>
        <li><a href={href('source')}>Source code of the Eclipse plugin</a></li>
        {data.site.alloyLibraryUrl && <li><a href={data.site.alloyLibraryUrl}>CWE Alloy library</a></li>}
        <li><a href={href('download')}>Download and update site</a></li>
      </ul>
    </div>
  );
}
