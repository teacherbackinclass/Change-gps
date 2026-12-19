import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from './ui.jsx';

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand?.('copy');
    ta.remove();
    return !!ok;
  }
}

export default function CopyButton({ text, label = 'Copy', copiedLabel = 'Copied', variant = 'secondary', className = '' }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button variant={variant} className={`px-3 py-1.5 text-xs ${className}`} onClick={async () => { if (await copyText(text)) { setCopied(true); setTimeout(() => setCopied(false), 1500); } }}>
      {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </Button>
  );
}
