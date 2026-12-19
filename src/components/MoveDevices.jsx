import { useEffect, useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import { useAppState } from '../AppState.jsx';
import { QR_MAX_URL, buildPlanPayload, encodeTransfer, transferUrl } from '../lib/planTransfer.js';
import CopyButton from './CopyButton.jsx';
import { Button, Card, SectionLabel } from './ui.jsx';

export function planFileName(planId) {
  return `change-gps-plan-${planId.slice(0, 8)}.json`;
}

function qrSvg(text) {
  const qr = qrcode(0, 'L');
  qr.addData(text, 'Byte');
  qr.make();
  return qr.createSvgTag({ cellSize: 4, margin: 4, scalable: true });
}

/**
 * "Move to another device": a QR code or link that carries the plan in its
 * #fragment, or the plan file sent through the phone's share sheet. Nothing is
 * uploaded; the other device decodes the plan itself.
 */
export default function MoveDevices({ onDownload }) {
  const { state } = useAppState();
  const [url, setUrl] = useState(null);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const count = Object.keys(state.savedPlan).length;
  const empty = count === 0 && !state.currentDiagnosis;

  // Any change to the plan makes an open code stale; rebuild it.
  useEffect(() => {
    if (!open || empty) { setUrl(null); return undefined; }
    let live = true;
    encodeTransfer(buildPlanPayload(state)).then((code) => { if (live) setUrl(transferUrl(window.location.origin, code)); });
    return () => { live = false; };
  }, [open, empty, state.savedPlan, state.currentDiagnosis, state.reflection, state.planId, state.role]); // eslint-disable-line react-hooks/exhaustive-deps

  const tooBig = url && url.length > QR_MAX_URL;
  const svg = useMemo(() => (url && !tooBig ? qrSvg(url) : null), [url, tooBig]);

  const canShareFiles = typeof navigator !== 'undefined' && typeof navigator.canShare === 'function'
    && navigator.canShare({ files: [new File(['{}'], 'x.json', { type: 'application/json' })] });
  const shareFile = async () => {
    const text = JSON.stringify(buildPlanPayload(state), null, 2);
    const file = new File([text], planFileName(state.planId), { type: 'application/json' });
    try {
      await navigator.share({ files: [file], title: 'My Change GPS plan' });
      setNote('Sent. On the other device, open Change GPS, go to Plan Builder and choose Import JSON.');
    } catch (e) {
      if (e?.name !== 'AbortError') setNote("Couldn't open the share sheet. Download the file instead.");
    }
  };

  return (
    <Card className="no-print mt-8" id="move">
      <SectionLabel as="h2">Move to another device</SectionLabel>
      <p className="mt-1 text-sm text-slate-700">
        Take your plan and diagnosis to your phone or another computer. Scan a QR code, send yourself a link, or send the file. Nothing is uploaded: the plan travels inside the code, link or file itself.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="secondary" disabled={empty} aria-expanded={open} aria-controls="move-qr" onClick={() => setOpen((o) => !o)}>
          {open ? 'Hide QR code' : 'Show QR code'}
        </Button>
        {canShareFiles && <Button variant="secondary" disabled={empty} onClick={shareFile}>Send file…</Button>}
        <Button variant="secondary" disabled={empty} onClick={() => { onDownload(); setNote('Downloaded. Open it on the other device with Import JSON on the Plan page.'); }}>Download file</Button>
      </div>
      {empty && <p className="mt-2 text-sm text-slate-500">Save something to your plan or run a diagnosis first.</p>}
      <p className="mt-2 text-sm text-teal-700" aria-live="polite">{note}</p>
      {open && !empty && (
        <div id="move-qr" className="mt-4 flex flex-wrap items-start gap-5">
          {svg && (
            <div className="w-56 shrink-0 rounded-xl border border-slate-200 bg-white p-2" role="img" aria-label="QR code that opens your plan on another device"
              data-testid="move-qr" dangerouslySetInnerHTML={{ __html: svg }} />
          )}
          <div className="min-w-0 flex-1 text-sm text-slate-700">
            {!url && <p>Making your code…</p>}
            {svg && <p>Point your other device's camera at this code and open the link. Change GPS will ask before adding anything.</p>}
            {tooBig && <p className="font-semibold text-amber-800">Your plan is too big for a QR code. Copy the link and send it to yourself, or use the file.</p>}
            {url && (
              <>
                <div className="mt-3"><CopyButton text={url} label="Copy link" copiedLabel="Link copied" /></div>
                <p className="mt-3 text-xs text-slate-500">
                  The link contains your plan, so anyone you send it to can read it. Send it only to yourself, through something private. It isn't stored anywhere online.
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
