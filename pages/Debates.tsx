import React, { useEffect, useState } from 'react';
import { useProfileData } from '../profileDataContext';
import { DebateItem } from '../types';

/** Splits the opinion text into paragraphs (blank lines or single line breaks). */
const paragraphsOf = (text?: string) =>
  (text || '')
    .split(/\n\s*\n|\n/)
    .map((p) => p.trim())
    .filter(Boolean);

const PREVIEW_PARAGRAPHS = 3;

type Viewer = { photos: string[]; index: number } | null;

const Article: React.FC<{
  item: DebateItem;
  defaultAuthor: string;
  onOpenPhoto: (photos: string[], index: number) => void;
}> = ({ item, defaultAuthor, onOpenPhoto }) => {
  const [expanded, setExpanded] = useState(false);
  const paras = paragraphsOf(item.opinion);
  const visible = expanded ? paras : paras.slice(0, PREVIEW_PARAGRAPHS);
  const photos = item.photos || [];
  const [lead, ...more] = photos;
  // Put the pull quote after the first paragraph, as in a printed column
  const quoteAfter = 0;

  return (
    <article className="py-10 first:pt-6">
      {/* Kicker */}
      <p className="font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500 mb-3">
        {item.type || 'Opinion'}
      </p>

      {/* Headline */}
      <h3 className="font-display text-3xl md:text-[2.4rem] font-bold leading-[1.1] text-slate-950 mb-3">
        {item.title}
      </h3>

      {/* Dek */}
      {item.description && (
        <p className="font-serif text-lg md:text-xl italic text-slate-600 leading-snug mb-4">{item.description}</p>
      )}

      {/* Byline */}
      <p className="font-sans text-xs text-slate-500 mb-6">
        By <span className="font-bold uppercase tracking-wider text-slate-800">{item.author || defaultAuthor}</span>
        {item.date && <span className="before:content-['·'] before:mx-2">{item.date}</span>}
      </p>

      {/* Lead photo */}
      {lead && (
        <figure className="mb-7">
          <button
            type="button"
            onClick={() => onOpenPhoto(photos, 0)}
            className="block w-full focus:outline-none focus:ring-2 focus:ring-slate-400"
            aria-label={`Enlarge photo of ${item.title}`}
          >
            <img
              src={lead}
              alt={item.photoCaption || item.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="w-full max-h-[460px] object-cover"
            />
          </button>
          {item.photoCaption && (
            <figcaption className="font-sans text-xs text-slate-500 mt-2 leading-snug">{item.photoCaption}</figcaption>
          )}
        </figure>
      )}

      {/* Body */}
      {visible.length > 0 && (
        <div className="flow-root font-serif text-[1.05rem] leading-[1.75] text-slate-800 max-w-[680px] space-y-5">
          {visible.map((p, idx) => (
            <React.Fragment key={idx}>
              <p
                className={
                  idx === 0 && p.length > 140
                    ? 'first-letter:font-display first-letter:float-left first-letter:text-[3.6rem] first-letter:leading-[0.8] first-letter:font-bold first-letter:mr-2 first-letter:mt-1.5'
                    : ''
                }
              >
                {p}
              </p>
              {item.quote && idx === quoteAfter && (
                <blockquote className="clear-both my-8 border-y border-slate-900 py-5 text-center">
                  <p className="font-display italic text-2xl leading-snug text-slate-900">{item.quote}</p>
                </blockquote>
              )}
            </React.Fragment>
          ))}
          {paras.length > PREVIEW_PARAGRAPHS && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="clear-both block font-sans text-xs font-bold uppercase tracking-widest text-slate-900 border-b-2 border-slate-900 pb-0.5 hover:text-slate-600 hover:border-slate-600"
            >
              {expanded ? 'Show less' : 'Continue reading'}
            </button>
          )}
        </div>
      )}

      {/* Quote with no text around it */}
      {item.quote && visible.length === 0 && (
        <blockquote className="my-6 border-y border-slate-900 py-5 text-center max-w-[680px]">
          <p className="font-display italic text-2xl leading-snug text-slate-900">{item.quote}</p>
        </blockquote>
      )}

      {/* More photos */}
      {more.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-7">
          {more.map((src, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onOpenPhoto(photos, idx + 1)}
              className="block overflow-hidden focus:outline-none focus:ring-2 focus:ring-slate-400"
              aria-label={`Enlarge photo ${idx + 2} of ${item.title}`}
            >
              <img
                src={src}
                alt={`${item.title}, photo ${idx + 2}`}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-40 object-cover hover:opacity-90 transition-opacity"
              />
            </button>
          ))}
        </div>
      )}

      {item.link && (
        <a
          href={item.link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 mt-6 font-sans text-xs font-bold uppercase tracking-widest text-slate-900 hover:text-primary"
        >
          Read more <i className="fas fa-arrow-up-right-from-square text-[10px]" aria-hidden="true"></i>
        </a>
      )}
    </article>
  );
};

const Debates: React.FC = () => {
  const { data } = useProfileData();
  const items = data.debates || [];
  const defaultAuthor = (data.profile.name || '').replace(/^Dr\.?\s+/i, '');
  const [viewer, setViewer] = useState<Viewer>(null);

  // Keyboard controls for the photo viewer
  useEffect(() => {
    if (!viewer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewer(null);
      if (e.key === 'ArrowRight') setViewer((v) => v && { ...v, index: (v.index + 1) % v.photos.length });
      if (e.key === 'ArrowLeft')
        setViewer((v) => v && { ...v, index: (v.index - 1 + v.photos.length) % v.photos.length });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewer]);

  return (
    <section className="bg-white border border-slate-200 px-5 py-8 md:px-12 md:py-10 mb-8 text-slate-900">
      {/* Section masthead */}
      <header className="text-center border-b-4 border-double border-slate-900 pb-4">
        <p className="font-sans text-[10px] font-bold uppercase tracking-[0.3em] text-slate-500 mb-2">
          Ideas · Debates · Interviews
        </p>
        <h2 className="font-display text-4xl md:text-5xl font-black tracking-tight">Debates &amp; Opinion</h2>
      </header>
      <div className="border-b border-slate-900 mt-[3px]"></div>

      {items.length > 0 ? (
        <div className="divide-y divide-slate-300">
          {items.map((item, idx) => (
            <Article
              key={idx}
              item={item}
              defaultAuthor={defaultAuthor}
              onOpenPhoto={(photos, index) => setViewer({ photos, index })}
            />
          ))}
        </div>
      ) : (
        <p className="font-serif italic text-slate-400 text-center py-12">Nothing published yet.</p>
      )}

      {/* Photo viewer */}
      {viewer && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setViewer(null)}
          role="dialog"
          aria-modal="true"
        >
          <img
            src={viewer.photos[viewer.index]}
            alt=""
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[85vh] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            type="button"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 text-white hover:bg-white/20"
            onClick={() => setViewer(null)}
            aria-label="Close"
          >
            <i className="fas fa-xmark"></i>
          </button>
          {viewer.photos.length > 1 && (
            <>
              <button
                type="button"
                className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 text-white hover:bg-white/20"
                onClick={(e) => {
                  e.stopPropagation();
                  setViewer({ ...viewer, index: (viewer.index - 1 + viewer.photos.length) % viewer.photos.length });
                }}
                aria-label="Previous photo"
              >
                <i className="fas fa-chevron-left"></i>
              </button>
              <button
                type="button"
                className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 text-white hover:bg-white/20"
                onClick={(e) => {
                  e.stopPropagation();
                  setViewer({ ...viewer, index: (viewer.index + 1) % viewer.photos.length });
                }}
                aria-label="Next photo"
              >
                <i className="fas fa-chevron-right"></i>
              </button>
              <span className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/80 text-xs">
                {viewer.index + 1} / {viewer.photos.length}
              </span>
            </>
          )}
        </div>
      )}
    </section>
  );
};

export default Debates;
