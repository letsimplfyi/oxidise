import { useEffect, useState } from 'preact/hooks';
import { Button, Callout, Textarea } from '@letsimplfyi/brand/components';
import { COMPILERS, megabytes } from './live-config.js';
import { t } from './strings.js';

let runner;
let counter = 0;
const waiting = new Map();

function connect() {
  runner ??= new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.src = '/runner/';
    frame.title = t.live.runner;
    frame.hidden = true;
    addEventListener('message', (e) => {
      if (e.origin !== location.origin || e.source !== frame.contentWindow) return;
      if (e.data?.type === 'hello') return resolve(frame);
      waiting.get(e.data?.id)?.(e.data);
    });
    frame.onerror = () => reject(new Error(t.live.unavailable));
    document.body.append(frame);
    setTimeout(() => reject(new Error(t.live.unavailable)), 10000);
  });
  runner.catch(() => {
    runner = undefined;
  });
  return runner;
}

// Resolves with the final message; progress messages go to onProgress.
async function call(message, onProgress) {
  const frame = await connect();
  const id = ++counter;
  return new Promise((resolve) => {
    waiting.set(id, (data) => {
      if (data.type === 'progress') return onProgress?.(data);
      waiting.delete(id);
      resolve(data);
    });
    frame.contentWindow.postMessage({ ...message, id }, location.origin);
  });
}

const key = (lang) => `oxidise.live.${lang}`;
const agreed = (lang) => {
  try {
    return localStorage.getItem(key(lang)) === '1';
  } catch {
    return false;
  }
};
const remember = (lang) => {
  try {
    localStorage.setItem(key(lang), '1');
  } catch {
    /* ask again next time */
  }
};
const forget = (lang) => {
  try {
    localStorage.removeItem(key(lang));
  } catch {
    /* nothing stored */
  }
};
const mb = (n) => (n / 1e6).toFixed(1);

export function LivePanel({ lang, code }) {
  const c = COMPILERS[lang];
  const [open, setOpen] = useState(false);
  const [consent, setConsent] = useState(() => agreed(lang));
  const [downloaded, setDownloaded] = useState(null);
  const [progress, setProgress] = useState(null);
  const [source, setSource] = useState(code);
  const [stdin, setStdin] = useState('');
  const [busy, setBusy] = useState('');
  const [result, setResult] = useState(null);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    if (!open || !consent) return;
    call({ type: 'state', lang }).then(
      (d) => setDownloaded(d.downloaded),
      (e) => setProblem(e.message),
    );
  }, [open, consent]);

  async function download() {
    remember(lang);
    setConsent(true);
    setProblem('');
    setBusy(t.live.downloading);
    const done = await call({ type: 'download', lang }, (p) => setProgress(p));
    setBusy('');
    setProgress(null);
    if (done.type === 'error') return setProblem(done.message);
    setDownloaded(true);
  }

  async function run() {
    setProblem('');
    setResult(null);
    setBusy(t.live.running);
    const r = await call({ type: 'run', lang, code: source, stdin });
    setBusy('');
    if (r.type === 'error') return setProblem(r.message);
    setResult(r);
  }

  async function remove() {
    await call({ type: 'remove', lang });
    forget(lang);
    setConsent(false);
    setDownloaded(false);
    setResult(null);
    setOpen(false);
  }

  if (!open) return <Button onClick={() => setOpen(true)}>{t.live.open}</Button>;

  return (
    <section class="ls-live" aria-label={t.live.title}>
      <h3>{t.live.title}</h3>
      {downloaded !== true && (
        <div>
          <p class="ls-prose">{t.live.explain(c.label, c.tool, c.host, megabytes(lang))}</p>
          <ul class="ls-prose">
            {t.live.terms.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <div class="ls-controls">
            <Button variant="primary" disabled={!!busy} onClick={download}>
              {t.live.download(megabytes(lang))}
            </Button>
            <Button onClick={() => setOpen(false)}>{t.live.later}</Button>
          </div>
          {progress && (
            <p>
              <progress
                class="ls-progress"
                max={progress.total}
                value={progress.loaded}
                aria-label={t.live.downloading}
              />
              <span>
                {mb(progress.loaded)} / {mb(progress.total)} MB
              </span>
            </p>
          )}
        </div>
      )}
      {downloaded === true && (
        <div>
          <label class="ls-field">
            {t.live.code}
            <Textarea
              class="ls-live-code"
              rows="10"
              spellcheck={false}
              maxLength={20000}
              value={source}
              onInput={(e) => setSource(e.currentTarget.value)}
            />
          </label>
          <label class="ls-field">
            {t.live.input}
            <Textarea
              rows="2"
              spellcheck={false}
              maxLength={2000}
              value={stdin}
              onInput={(e) => setStdin(e.currentTarget.value)}
            />
          </label>
          <div class="ls-controls">
            <Button variant="primary" disabled={!!busy} onClick={run}>
              {t.live.run}
            </Button>
            <Button disabled={!!busy} onClick={() => setSource(code)}>
              {t.live.reset}
            </Button>
            <Button disabled={!!busy} onClick={remove}>
              {t.live.remove(megabytes(lang))}
            </Button>
            <Button onClick={() => setOpen(false)}>{t.live.close}</Button>
          </div>
        </div>
      )}
      <div role="status">{busy}</div>
      {problem && <Callout kind="error">{problem}</Callout>}
      {result && <Output r={result} />}
    </section>
  );
}

function Output({ r }) {
  return (
    <div class="ls-live-output">
      {r.phase === 'compile' && <Callout kind="error">{t.live.compileFailed}</Callout>}
      {r.diagnostics && (
        <>
          <h4>{t.live.messages}</h4>
          <pre class="ls-code">{r.diagnostics}</pre>
        </>
      )}
      {r.phase === 'run' && (
        <>
          <h4>{t.live.output}</h4>
          <pre class="ls-code">{r.stdout || t.live.nothing}</pre>
          {r.stderr && (
            <>
              <h4>{t.live.errorOutput}</h4>
              <pre class="ls-code">{r.stderr}</pre>
            </>
          )}
          <p>{r.exit === null ? t.live.trapped : t.live.exit(r.exit)}</p>
        </>
      )}
      <Callout kind="info">{t.live.wasmNote}</Callout>
    </div>
  );
}
