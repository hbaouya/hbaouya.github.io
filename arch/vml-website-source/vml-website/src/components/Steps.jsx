// Numbered walkthrough step with an anchor id so it can be linked (#/tutorial/step-3).
export function Step({ n, id, title, children }) {
  return (
    <section className="step" id={id || `step-${n}`}>
      <h2>
        <span className="step-n">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function Note({ kind = 'info', children }) {
  return <div className={`note note-${kind}`}>{children}</div>;
}

export function Toc({ items, page }) {
  return (
    <nav className="toc" aria-label="On this page">
      <div className="toc-title">On this page</div>
      <ul>
        {items.map(([id, label]) => (
          <li key={id}>
            <a href={`#/${page}/${id}`}>{label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export const Menu = ({ children }) => <span className="menu">{children}</span>;
