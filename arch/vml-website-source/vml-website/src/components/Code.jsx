import { useState } from 'react';

const KEYWORDS = {
  vml: /\b(import|system|scope|component|connector|size|rate|vulnerabilities|vulnerability|secReq|library|securityRequirement|category|reference|comment|alloy|mitigates|IN|OUT|CONNECTOR|COMPONENT|PORT)\b/g,
  alloy: /\b(module|open|one|sig|extends|fact|pred|fun|assert|check|run|for|but|exactly|and|or|not|no|some|all|lone|in|let|disj)\b/g,
};

function escape(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function highlight(code, lang) {
  const kw = KEYWORDS[lang];
  if (!kw) return escape(code);
  // split comments and strings first so keywords inside them stay plain
  const parts = code.split(/(\/\*[\s\S]*?\*\/|\/\/.*|"[^"\n]*"|'[^'\n]*')/g);
  return parts
    .map((p, i) => {
      if (i % 2 === 1) {
        const cls = p.startsWith('/') ? 'tok-comment' : 'tok-string';
        return `<span class="${cls}">${escape(p)}</span>`;
      }
      return escape(p)
        .replace(kw, '<span class="tok-kw">$1</span>')
        .replace(/\b(\d+)\b/g, '<span class="tok-num">$1</span>');
    })
    .join('');
}

export default function Code({ children, lang = 'vml', title }) {
  const [copied, setCopied] = useState(false);
  const code = String(children).replace(/^\n/, '').replace(/\s+$/, '');
  const copy = () => {
    navigator.clipboard?.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <div className="code">
      <div className="code-bar">
        <span>{title || lang.toUpperCase()}</span>
        <button type="button" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
      </div>
      <pre>
        <code dangerouslySetInnerHTML={{ __html: highlight(code, lang) }} />
      </pre>
    </div>
  );
}
