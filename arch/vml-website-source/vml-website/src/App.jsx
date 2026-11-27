import { useState } from 'react';
import { useSiteData, asset } from './data.js';
import { useRoute, href } from './route.js';
import Home from './pages/Home.jsx';
import Download from './pages/Download.jsx';
import Tutorial from './pages/Tutorial.jsx';
import Guide from './pages/Guide.jsx';
import Examples from './pages/Examples.jsx';
import Publications from './pages/Publications.jsx';
import About from './pages/About.jsx';
import Source from './pages/Source.jsx';

const PAGES = [
  ['home', 'Home', Home],
  ['download', 'Download', Download],
  ['tutorial', 'Tutorial', Tutorial],
  ['guide', 'User guide', Guide],
  ['examples', 'Examples', Examples],
  ['source', 'Source code', Source],
  ['publications', 'Publications', Publications],
  ['about', 'About', About],
];

export default function App() {
  const { data, error } = useSiteData();
  const route = useRoute(Boolean(data));
  const [open, setOpen] = useState(false);
  const entry = PAGES.find(([id]) => id === route.page) || PAGES[0];
  const Page = entry[2];

  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href={href('home')} onClick={() => setOpen(false)}>
          <img src={asset('favicon.svg')} alt="" width="30" height="30" />
          <span>
            <b>VML</b> <span className="brand-sub">Vulnerability By Design</span>
          </span>
        </a>
        <button
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-label="Menu"
          onClick={() => setOpen(!open)}
        >
          ☰
        </button>
        <nav className={`nav${open ? ' open' : ''}`}>
          {PAGES.slice(1).map(([id, label]) => (
            <a
              key={id}
              href={href(id)}
              className={route.page === id ? 'active' : ''}
              onClick={() => setOpen(false)}
            >
              {label}
            </a>
          ))}
        </nav>
      </header>

      <main>
        {error && (
          <div className="container">
            <div className="note note-warn">
              Could not load <code>data.json</code> ({String(error.message || error)}). Check that it is
              deployed next to <code>index.html</code>.
            </div>
          </div>
        )}
        {!data && !error && <div className="loading">Loading…</div>}
        {data && <Page data={data} section={route.section} />}
      </main>

      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <b>{data?.project?.name || 'Vulnerability By Design'}</b>
            {data && <> · version {data.project.version}</>}
            <div className="muted">Component-based architecture modeling and Alloy verification for Eclipse.</div>
          </div>
          {data?.maintainer && (
            <div>
              <div className="muted small">Maintainer and developer</div>
              <a href={href('about')}>{data.maintainer.name}</a>
              {data.maintainer.email && (
                <>
                  {' · '}
                  <a href={`mailto:${data.maintainer.email}`}>{data.maintainer.email}</a>
                </>
              )}
            </div>
          )}
          <div>
            <a href={href('download')}>Download</a> · <a href={href('tutorial')}>Tutorial</a> ·{' '}
            <a href={href('publications')}>Publications</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
