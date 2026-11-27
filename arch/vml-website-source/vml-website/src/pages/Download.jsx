import { asset, updateSiteUrl } from '../data.js';
import CopyField from '../components/CopyField.jsx';
import { Note, Menu } from '../components/Steps.jsx';
import { href } from '../route.js';

export default function Download({ data }) {
  const url = updateSiteUrl(data);
  return (
    <div className="container page">
      <h1>Download and install</h1>
      <p className="lead">
        VML {data.project.version} is an Eclipse plugin. Install it from the update site below, or
        download the offline archive.
      </p>

      <h2>Requirements</h2>
      <ul>
        {data.project.requirements.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <Note>
        Eclipse 2024-12 is the last Eclipse release that runs on Java 17 (2025-03 and later need Java
        21). Download the <a href={data.site.eclipseDownloadUrl}>Eclipse Modeling Tools 2024-12 package</a>{' '}
        and start it with JDK 17. The Alloy 6 analyzer is embedded in the plugin: nothing else to install.
      </Note>

      <h2 id="install">Install from the update site (recommended)</h2>
      <CopyField label="Update site URL" value={url} />
      <ol className="plain steps-list">
        <li>In Eclipse, open <Menu>Help &gt; Install New Software…</Menu></li>
        <li>Click <Menu>Add…</Menu>, enter the name <i>VML</i> and paste the URL above as <i>Location</i>, then <Menu>Add</Menu>.</li>
        <li>Tick <b>Vulnerability By Design</b> (feature <i>Vulnerability By Design (VML, Sirius, Alloy)</i>).</li>
        <li>Keep <i>Contact all update sites during install to find required software</i> ticked: Xtext 2.37 and Sirius 7.4 come from the 2024-12 release site, which the update site references.</li>
        <li><Menu>Next</Menu>, accept the license, <Menu>Finish</Menu>, trust the unsigned content when asked, and restart Eclipse.</li>
      </ol>
      <p>
        After the restart, <Menu>File &gt; New &gt; Project…</Menu> lists a <b>VML (Vulnerability By Design)</b> category.
        Continue with the <a href={href('tutorial')}>tutorial</a>.
      </p>

      <h2 id="files">Downloads</h2>
      <div className="downloads">
        {data.downloads.map((d) => (
          <div className="card download" key={d.file}>
            <h3>{d.title}</h3>
            <p>{d.description}</p>
            <a className="btn primary" href={asset(d.file)} download>
              Download {d.file.split('/').pop()} {d.size && <span className="muted">({d.size})</span>}
            </a>
          </div>
        ))}
        {data.source && (
          <div className="card download">
            <h3>{data.source.title}</h3>
            <p>
              {data.source.description} <a href={href('source')}>What each project does</a>.
            </p>
            <a className="btn primary" href={asset(data.source.file)} download>
              Download {data.source.file.split('/').pop()} {data.source.size && <span className="muted">({data.source.size})</span>}
            </a>
          </div>
        )}
      </div>

      <h2 id="offline">Offline installation</h2>
      <ol className="plain steps-list">
        <li>Download the update site archive above.</li>
        <li><Menu>Help &gt; Install New Software… &gt; Add… &gt; Archive…</Menu> and choose the zip.</li>
        <li>Continue as for the online update site. Eclipse still needs access to <code>{data.site.eclipseReleaseSite}</code> for Xtext and Sirius unless they are already installed.</li>
      </ol>

      <h2 id="examples">Example projects</h2>
      <p>
        The examples are bundled in the plugin: <Menu>File &gt; New &gt; Project… &gt; VML (Vulnerability By Design) &gt; Example Projects</Menu>{' '}
        (or <Menu>File &gt; New &gt; Example…</Menu>) loads them into your workspace (see <a href={href('examples', 'load')}>Examples</a>). The
        archive above is only needed to import them by hand.
      </p>

      <h2 id="troubleshooting">Troubleshooting</h2>
      <dl className="faq">
        <dt>“Cannot complete the install because one or more required items could not be found”</dt>
        <dd>Xtext or Sirius could not be resolved. Tick <i>Contact all update sites during install</i>, or add <code>{data.site.eclipseReleaseSite}</code> as an update site first.</dd>
        <dt>The <i>VulnerabilityDesign</i> viewpoint is missing</dt>
        <dd>Use Eclipse 2024-12 (Sirius 7.4). Right-click the project, <Menu>Viewpoints Selection</Menu>, and tick <i>VulnerabilityDesign</i>.</dd>
        <dt><code>UnsupportedClassVersionError</code></dt>
        <dd>Eclipse runs on a JRE older than 17, or a newer Eclipse brings bundles built for Java 21. Start Eclipse 2024-12 with JDK 17 (<code>-vm</code> in <code>eclipse.ini</code>).</dd>
      </dl>
    </div>
  );
}
