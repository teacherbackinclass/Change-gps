import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Download, X } from 'lucide-react';
import { FOCUS } from './ui.jsx';

const DISMISS_KEY = 'change_gps_install_dismissed';

/** Offers to reload when a new version has been downloaded. Never reloads on its own. */
export function UpdateBanner() {
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Check for a new version hourly while the app stays open.
      if (reg) setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    },
  });
  if (!needRefresh) return null;
  return (
    <div className="no-print border-b border-indigo-200 bg-indigo-50" role="status">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 text-sm text-indigo-900">
        <span>A new version of Change GPS is ready.</span>
        <span className="flex gap-2">
          <button type="button" onClick={() => updateServiceWorker(true)} className={`rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 sm:text-sm ${FOCUS}`}>Reload</button>
          <button type="button" onClick={() => setNeedRefresh(false)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold hover:bg-indigo-100 sm:text-sm ${FOCUS}`}>Later</button>
        </span>
      </div>
    </div>
  );
}

const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/**
 * "Install app" in the header. Chrome, Edge and Android fire
 * beforeinstallprompt, so we can show the browser's own install dialog. Safari
 * on iPhone and iPad doesn't, so we explain Share → Add to Home Screen.
 */
export function InstallButton() {
  const [prompt, setPrompt] = useState(null);
  const [showIosHelp, setShowIosHelp] = useState(false);
  const [hidden, setHidden] = useState(() => {
    try { return isStandalone() || localStorage.getItem(DISMISS_KEY) === '1'; } catch { return isStandalone(); }
  });

  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); setPrompt(e); };
    const onInstalled = () => { setPrompt(null); setHidden(true); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);

  if (hidden || (!prompt && !isIos())) return null;

  const dismiss = () => { setHidden(true); try { localStorage.setItem(DISMISS_KEY, '1'); } catch { /* ignore */ } };
  const onClick = async () => {
    if (prompt) {
      prompt.prompt();
      const { outcome } = await prompt.userChoice;
      setPrompt(null);
      if (outcome === 'accepted') setHidden(true);
    } else {
      setShowIosHelp((v) => !v);
    }
  };

  return (
    <div className="relative">
      <button type="button" onClick={onClick} aria-expanded={prompt ? undefined : showIosHelp}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 sm:text-sm ${FOCUS}`}>
        <Download className="h-3.5 w-3.5" aria-hidden="true" /> Install app
      </button>
      {showIosHelp && (
        <div className="absolute right-0 z-40 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-lg" role="dialog" aria-label="Install on iPhone or iPad">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-slate-900">Add Change GPS to your Home Screen</p>
            <button type="button" aria-label="Close" onClick={() => setShowIosHelp(false)} className={`rounded p-0.5 text-slate-400 hover:text-slate-700 ${FOCUS}`}><X className="h-4 w-4" aria-hidden="true" /></button>
          </div>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>In Safari, tap the Share button.</li>
            <li>Tap <span className="font-semibold">Add to Home Screen</span>.</li>
            <li>Tap <span className="font-semibold">Add</span>.</li>
          </ol>
          <p className="mt-2 text-xs text-slate-500">It then opens full screen and works without a connection.</p>
          <button type="button" onClick={dismiss} className={`mt-3 text-xs font-semibold text-indigo-700 underline ${FOCUS}`}>Don't show Install app again</button>
        </div>
      )}
    </div>
  );
}
