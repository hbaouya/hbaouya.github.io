import { useState } from 'react';
import { asset } from '../data.js';
import SIZES from '../screens.json';

/**
 * A screenshot with numbered callouts. Each note is { x, y, title, text } where x and y are
 * percentages of the image width and height. Hovering a callout or its legend entry highlights
 * both; clicking the image opens it full size.
 */
export default function Annotated({ src, alt, caption, notes = [], width }) {
  const [active, setActive] = useState(null);
  const [zoom, setZoom] = useState(false);
  return (
    <figure className="shot">
      <div className="shot-frame" style={width ? { maxWidth: width } : undefined}>
        <img
          src={asset(`screens/${src}`)}
          alt={alt}
          width={SIZES[src]?.[0]}
          height={SIZES[src]?.[1]}
          loading="lazy"
          onClick={() => setZoom(true)}
        />
        {notes.map((n, i) => (
          <button
            key={i}
            type="button"
            className={`callout${active === i ? ' on' : ''}`}
            style={{ left: `${n.x}%`, top: `${n.y}%` }}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            aria-label={`${i + 1}: ${n.title}`}
          >
            {i + 1}
          </button>
        ))}
      </div>
      {caption && <figcaption>{caption}</figcaption>}
      {notes.length > 0 && (
        <ol className="legend">
          {notes.map((n, i) => (
            <li
              key={i}
              className={active === i ? 'on' : ''}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
            >
              <span className="num">{i + 1}</span>
              <span>
                <b>{n.title}</b>
                {n.text ? <> {n.text}</> : null}
              </span>
            </li>
          ))}
        </ol>
      )}
      {zoom && (
        <div className="lightbox" role="dialog" aria-label={alt} onClick={() => setZoom(false)}>
          <img src={asset(`screens/${src}`)} alt={alt} />
          <span className="lightbox-hint">Click anywhere to close</span>
        </div>
      )}
    </figure>
  );
}
