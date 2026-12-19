// Move a plan between devices with no server: the plan is compressed into the
// #fragment of a link (browsers never send the fragment to the server), and
// the link can be shown as a QR code to scan with another device's camera.
// Pure functions apart from the browser's CompressionStream, so they run under
// `node --test` (Node 18+ has CompressionStream too).

import { parsePlanImport } from './planItems.js';

export const TRANSFER_PREFIX = 'v1.';
export const IMPORT_PATH = '/import';
// Byte-mode QR codes top out at 2,953 bytes, but codes that dense are hard for
// a phone camera to read off a laptop screen. Past this length we offer the
// link and file instead.
export const QR_MAX_URL = 1600;

/** The plan export payload, shared by the JSON file and the transfer link. */
export function buildPlanPayload(state, now = new Date()) {
  const items = Object.values(state.savedPlan ?? {}).sort((a, b) => (b.saved_at ?? '').localeCompare(a.saved_at ?? ''));
  return {
    format: 'change-gps-plan', format_version: 1, plan_id: state.planId, role: state.role,
    exported_at: now.toISOString(), diagnosis: state.currentDiagnosis ?? null, items, reflection: state.reflection ?? '',
  };
}

function toBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s) {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function pipe(bytes, stream) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}

/** Compress a payload into a URL-safe string. */
export async function encodeTransfer(payload) {
  const json = new TextEncoder().encode(JSON.stringify(payload));
  return TRANSFER_PREFIX + toBase64Url(await pipe(json, new CompressionStream('deflate-raw')));
}

const MAX_DECODED = 2_000_000;

/** Reverse of encodeTransfer, returning parsePlanImport's result. Never throws. */
export async function decodeTransfer(code) {
  const bad = { items: [], diagnosis: null, reflection: '', skipped: 0, error: "This link doesn't contain a readable plan. Ask for a new link or use the file instead." };
  if (typeof code !== 'string' || !code.startsWith(TRANSFER_PREFIX)) return bad;
  try {
    const bytes = await pipe(fromBase64Url(code.slice(TRANSFER_PREFIX.length)), new DecompressionStream('deflate-raw'));
    if (bytes.length > MAX_DECODED) return bad;
    const result = parsePlanImport(new TextDecoder().decode(bytes));
    return result.error ? bad : result;
  } catch {
    return bad;
  }
}

export function transferUrl(origin, code) {
  return `${origin}${IMPORT_PATH}#plan=${code}`;
}

/** Pull the code out of a location hash like "#plan=v1.xxx". */
export function codeFromHash(hash) {
  const m = /(?:^#|&)plan=([^&]+)/.exec(hash ?? '');
  return m ? m[1] : null;
}
