import { useState } from 'react';

export default function CopyField({ value, label }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="copyfield">
      {label && <span className="copyfield-label">{label}</span>}
      <code>{value}</code>
      <button
        type="button"
        onClick={() =>
          navigator.clipboard?.writeText(value).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          })
        }
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );
}
