import { useState } from 'react';

function bibtex(p) {
  const key = `${p.authors[0].split(' ').pop()}${p.year}${p.title.split(' ')[0]}`.replace(/[^A-Za-z0-9]/g, '');
  const lines = [
    `@article{${key},`,
    `  author  = {${p.authors.join(' and ')}},`,
    `  title   = {${p.title}},`,
    `  journal = {${p.venue}},`,
    `  volume  = {${p.volume}},`,
    p.pages ? `  pages   = {${p.pages.replace('–', '--')}},` : null,
    `  year    = {${p.year}},`,
    p.doi ? `  doi     = {${p.doi}},` : null,
    '}',
  ];
  return lines.filter(Boolean).join('\n');
}

function Publication({ p }) {
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);
  const bib = bibtex(p);
  return (
    <li className="card pub">
      <div className="pub-year">{p.year}</div>
      <div>
        <div className="pub-authors">{p.authors.join(', ')}</div>
        <h3 className="pub-title">
          {p.url ? <a href={p.url}>{p.title}</a> : p.title}
        </h3>
        <div className="pub-venue">
          <i>{p.venue}</i> ({p.venueShort}) {p.volume}
          {p.pages ? `: ${p.pages}` : ''} ({p.year})
          {p.doi && (
            <>
              {' · DOI '}
              <a href={`https://doi.org/${p.doi}`}>{p.doi}</a>
            </>
          )}
        </div>
        {p.summary && <p>{p.summary}</p>}
        <div className="pub-actions">
          <button type="button" className="btn small" onClick={() => setShow(!show)}>
            {show ? 'Hide BibTeX' : 'BibTeX'}
          </button>
          {show && (
            <button
              type="button"
              className="btn small"
              onClick={() => navigator.clipboard?.writeText(bib).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
          )}
        </div>
        {show && <pre className="bib">{bib}</pre>}
      </div>
    </li>
  );
}

export default function Publications({ data }) {
  const pubs = [...(data.publications || [])].sort((a, b) => b.year - a.year);
  return (
    <div className="container page narrow">
      <h1>Publications</h1>
      <p className="lead">
        The methodology and the formal models implemented by VML are described in these papers. Please cite
        them when you use the tool in your research.
      </p>
      <ol className="pubs">
        {pubs.map((p) => (
          <Publication key={p.title} p={p} />
        ))}
      </ol>
    </div>
  );
}
