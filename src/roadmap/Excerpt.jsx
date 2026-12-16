import { useState } from 'react';
import { excerptOf } from './panelText';
import v from './Views.module.css';

// A long text shown as its first whole sentences (excerptOf: always a prefix of the original) plus a native expander to the
// complete text. The complete text is always in the page: collapsed it sits inside the closed <details>. Nothing is rewritten.
export function Excerpt({ text, label, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const ex = excerptOf(text);
  if (!ex.cut) return <p>{text}</p>;
  return (
    <>
      {!open && <p>{ex.text}{ex.ellipsis ? '…' : ''}</p>}
      <details className={v.expander} open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary>{open ? 'Show less' : `Show the full ${label}`}</summary>
        <p>{text}</p>
      </details>
    </>
  );
}
