import { render } from 'preact';
import { useEffect, useState, useRef } from 'preact/hooks';
import { Button, Check, Icon, OutLink, Textarea } from '@letsimplfyi/brand/components';
import '@letsimplfyi/brand/tokens.css';
import '@letsimplfyi/brand/base.css';
import '@letsimplfyi/brand/components.css';
import './layout.css';
import track from '../content/track.json';
import { grade, solution } from './grader.js';
import { load, save, restore, record, blank } from './store.js';
import { t } from './strings.js';
import { LivePanel } from './live.jsx';
const captures = import.meta.glob('../content/captures/*.txt', {
  eager: true,
  query: '?raw',
  import: 'default',
});
const steps = (l) => l.parts.flatMap((p) => p.steps);
const ids = new Set(track.units.flatMap((u) => u.levels.flatMap((l) => steps(l).map((s) => s.id))));
const initial = load(ids);
const route = () => location.hash.replace(/^#\/?/, '').split('/');
const unitLink = (u) => `#/unit/${u.id}`;
const taskLink = (u, l, i) => `${unitLink(u)}/${l.id}/${i + 1}`;
const sum = (rows, key) => rows.reduce((n, r) => n + r[key], 0);
function Source({ a }) {
  return (
    <footer class="ls-source">
      <span>
        {t.source} {a.author},{' '}
      </span>
      <OutLink href={a.url}>
        {a.title} §{a.step}
      </OutLink>
      <p class="ls-prose">
        {a.changes} <OutLink href={a.license}>{t.license}</OutLink>
      </p>
    </footer>
  );
}
function Note({ kind, children }) {
  return (
    <div class={`ls-callout ls-callout--${kind === 'danger' ? 'error' : kind} ls-fill ls-fill--${kind}`}>
      <Icon name={{ danger: 'error', warning: 'alert', success: 'check', info: 'info' }[kind]} />
      <div>{children}</div>
    </div>
  );
}
function Task({ s, r, act, advance, last, lang }) {
  const read = ['info', 'receipt-demo'].includes(s.type);
  const [value, setValue] = useState(
      s.type === 'reorder' ? s.lines.map((_, i) => i) : s.accepted ? '' : null,
    ),
    [feedback, setFeedback] = useState(null);
  const choose = (v) => {
    setValue(v);
    setFeedback(null);
  };
  const test = () => {
    const f = grade(s, value);
    act(f.ok ? 'correct' : 'wrong');
    setFeedback({ kind: f.ok ? 'success' : 'danger', text: `${f.ok ? t.correct : t.wrong}. ${f.why}` });
  };
  const move = (i, d) => {
    const v = [...value];
    [v[i], v[i + d]] = [v[i + d], v[i]];
    choose(v);
  };
  const demo = s.type === 'receipt-demo' || (s.type === 'compile-or-not' && (feedback || r.done));
  return (
    <>
      <p class="ls-prose ls-prompt">{s.prompt}</p>
      {(s.code || s.skeleton || s.context) && (
        <pre class="ls-code">{s.code || s.skeleton || s.context}</pre>
      )}
      {s.rows && (
        <table class="ls-compare">
          <tbody>
            {s.rows.map((v, i) => (
              <tr key={v}>
                <th scope="row">{t.rows[i]}</th>
                <td class="ls-prose">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {s.type === 'rewrite' && <p class="ls-hint">{t.untested}</p>}
      {s.accepted && (
        <label class="ls-field">
          {t.gap}
          <Textarea value={value} maxLength={4000} onInput={(e) => choose(e.currentTarget.value)} />
        </label>
      )}
      {(s.options || s.type === 'spot-bug') && (
        <fieldset>
          <legend class="ls-vh">{t.answer}</legend>
          {(s.options?.map((o) => o.label) ?? s.lines).map((opt, i) => (
            <label class="ls-check" key={i}>
              <input type="radio" name={s.id} checked={value === i} onChange={() => choose(i)} />
              <span>
                {s.lines ? `${i + 1}. ` : ''}
                {opt}
              </span>
            </label>
          ))}
        </fieldset>
      )}
      {s.type === 'reorder' && (
        <ol>
          {value.map((n, i) => (
            <li key={n}>
              <code>{s.lines[n]}</code>
              <div class="ls-controls">
                {[-1, 1].map((d) => (
                  <Button
                    small
                    disabled={i + d < 0 || i + d >= value.length}
                    aria-label={`${d < 0 ? t.up : t.down}: ${s.lines[n]}`}
                    onClick={() => move(i, d)}
                  >
                    {d < 0 ? t.up : t.down}
                  </Button>
                ))}
              </div>
            </li>
          ))}
        </ol>
      )}
      <div aria-live="polite">
        {r.hints > 0 && <Note kind="info">{s.hints?.[Math.min(r.hints, s.hints.length) - 1]}</Note>}
        {feedback && <Note kind={feedback.kind}>{feedback.text}</Note>}
      </div>
      {demo && (
        <>
          <p class="ls-hint">{t.native}</p>
          <pre class="ls-code">{captures['../content/' + s.capture]}</pre>
        </>
      )}
      {s.code && lang !== 'compare' && s.type !== 'receipt-demo' && (s.type === 'info' || demo) && (
        <LivePanel key={s.id} lang={lang} code={s.code} />
      )}
      <div class="ls-controls">
        {!read && (
          <Button
            variant={r.done ? 'default' : 'primary'}
            disabled={value === null || value === ''}
            onClick={test}
          >
            {t.check}
          </Button>
        )}
        {!read &&
          !r.done &&
          (r.hints < s.hints.length ? (
            <Button onClick={() => act('hint')}>{t.hint}</Button>
          ) : (
            <Button
              onClick={() => {
                act('reveal');
                setFeedback({
                  kind: 'info',
                  text: `${t.answer}: ${solution(s)}. ${s.why ?? s.options[s.answer].why}`,
                });
              }}
            >
              {t.reveal}
            </Button>
          ))}
        {(read || r.done) && (
          <Button
            variant="primary"
            onClick={() => {
              if (read) act('read');
              advance();
            }}
          >
            {last ? t.finish : t.next}
          </Button>
        )}
      </div>
    </>
  );
}
function Settings({ p, update }) {
  const [msg, setMsg] = useState('');
  function download() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' }));
    a.download = 'oxidise-progress.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function upload(e) {
    const input = e.currentTarget,
      file = input.files[0];
    if (!file) return;
    try {
      if (file.size > 200000) throw Error();
      update(restore(await file.text(), ids));
      setMsg(t.imported);
    } catch {
      setMsg(t.invalid);
    }
    input.value = '';
  }
  return (
    <>
      <h1>{t.settings}</h1>
      {Object.entries(t.prefs).map(([key, label]) => (
        <Check
          checked={p.settings[key]}
          onChange={(e) => update({ ...p, settings: { ...p.settings, [key]: e.currentTarget.checked } })}
        >
          {label}
        </Check>
      ))}
      <h2>{t.data}</h2>
      <p class="ls-prose">{t.replace}</p>
      <Button onClick={download}>{t.export}</Button>
      <label class="ls-field">
        {t.import}
        <input type="file" accept="application/json,.json" onChange={upload} />
      </label>
      <p role="status">{msg}</p>
    </>
  );
}
function App() {
  const [path, go] = useState(route),
    [p, setP] = useState(initial.progress),
    [bad, setBad] = useState(initial.unavailable),
    [notice, setNotice] = useState('');
  const main = useRef();
  useEffect(() => {
    const onHash = () => go(route());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    main.current.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [path]);
  useEffect(() => {
    for (const [k, v] of Object.entries({ text: 'large', contrast: 'high', colour: 'reduced' })) {
      if (p.settings[k]) document.documentElement.dataset[k] = v;
      else delete document.documentElement.dataset[k];
    }
  }, [p.settings]);
  useEffect(() => {
    if (import.meta.env.PROD && 'serviceWorker' in navigator)
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          const waiting = () => {
            if (reg.waiting && navigator.serviceWorker.controller) setNotice(t.update);
          };
          waiting();
          reg.addEventListener('updatefound', () =>
            reg.installing?.addEventListener('statechange', waiting),
          );
        })
        .catch(() => setNotice(t.offlineFail));
  }, []);
  const update = (v) => {
    setP(v);
    setBad(!save(v));
  };
  const u = path[0] === 'unit' && track.units.find((u) => u.id === path[1] && u.levels.length),
    l = u && u.levels.find((l) => l.id === path[2]);
  const list = l ? steps(l) : [],
    ix = Number(path[3]) - 1,
    s = list[ix],
    part = l?.parts?.find((part) => part.steps.includes(s)),
    results = list.map((s) => p.steps[s.id] ?? blank());
  function state(l) {
    const a = steps(l).map((s) => p.steps[s.id]);
    return a.every((r) => r?.done)
      ? steps(l)
          .filter((s) => s.hints)
          .every((s) => p.steps[s.id]?.xp === 10)
        ? 3
        : 2
      : a.some(Boolean)
        ? 1
        : 0;
  }
  const first = (l) =>
    Math.max(
      0,
      steps(l).findIndex((s) => !p.steps[s.id]?.done),
    );
  const receipt = l && path[3] === 'receipt' && state(l) >= 2;
  return (
    <div class="ls-shell">
      <a
        href="#content"
        class="ls-skip"
        onClick={(e) => {
          e.preventDefault();
          main.current.focus();
        }}
      >
        {t.skip}
      </a>
      <header>
        <strong>{t.name}</strong>
        <span>
          {sum(Object.values(p.steps), 'xp')} {t.xp}
        </span>
      </header>
      <nav class="ls-controls">
        <a href="#/">{t.map}</a>
        <a href="#/settings">{t.settings}</a>
      </nav>
      <main id="content" ref={main} tabIndex="-1">
        {path[0] === 'settings' ? (
          <Settings p={p} update={update} />
        ) : s ? (
          <>
            <a href={unitLink(u)}>{u.title}</a>
            <h1>
              {l.boss && `${t.boss}: `}
              {l.title}
            </h1>
            <p class="ls-hint">
              {t.part[part.id]} · {t.step} {ix + 1} / {list.length}
            </p>
            <Task
              key={s.id}
              s={{ ...s, context: s.options && part.id === 'c' ? part.steps[0].code : null }}
              r={results[ix]}
              act={(e) => update(record(p, s.id, e))}
              last={ix === list.length - 1}
              lang={part.id}
              advance={() => {
                const missing = list.findIndex((v, i) => i !== ix && !p.steps[v.id]?.done);
                location.hash =
                  ix + 1 < list.length
                    ? taskLink(u, l, ix + 1)
                    : missing >= 0
                      ? taskLink(u, l, missing)
                      : `${unitLink(u)}/${l.id}/receipt`;
              }}
            />
            <Source a={l.source} />
          </>
        ) : receipt ? (
          <>
            <h1>{t.receipt}</h1>
            <div class="ls-level-receipt ls-card">
              <strong>{l.title}</strong>
              <p>
                {t.steps}: {list.length}
                <br />
                {t.hints}: {sum(results, 'hints')}
                <br />
                {t.xp}: {sum(results, 'xp')}
              </p>
            </div>
            <div class="ls-controls">
              {u.levels[u.levels.indexOf(l) + 1] && (
                <Button variant="primary" href={taskLink(u, u.levels[u.levels.indexOf(l) + 1], 0)}>
                  {t.nextLevel}
                </Button>
              )}
              <Button href={unitLink(u)}>{t.levels}</Button>
            </div>
            <Source a={l.source} />
          </>
        ) : u ? (
          <>
            <h1>{u.title}</h1>
            <p class="ls-prose">{t.recommended}</p>
            <ol class="ls-list">
              {u.levels.map((v, i) => (
                <li>
                  <div>
                    {t.level} {i + 1} {v.boss && <b class="ls-tag">{t.boss}</b>}
                  </div>
                  <h3>{v.title}</h3>
                  <div class="ls-controls">
                    <Button href={taskLink(u, v, first(v))}>
                      {[t.start, t.resume, t.again, t.again][state(v)]}
                    </Button>
                    <span>{t.states[state(v)]}</span>
                  </div>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <>
            <h1>{t.map}</h1>
            <p>
              {t.track}: {track.title}
            </p>
            <ol class="ls-list">
              {track.units.map((v, i) => (
                <li>
                  <span class="ls-hint">
                    {t.unit} {i + 1}
                  </span>
                  <h3>{v.title}</h3>
                  {v.levels.length ? (
                    <Button variant="primary" href={unitLink(v)}>
                      {t.open}
                    </Button>
                  ) : (
                    <span>{t.missing}</span>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
      </main>
      <aside role="status">
        {bad && <Note kind="warning">{t.temporary}</Note>}
        {notice}
      </aside>
      <footer>
        <a href="/notices/CREDITS.md">{t.credits}</a> ·{' '}
        <OutLink href="https://github.com/letsimplfyi/oxidise">{t.code}</OutLink>
      </footer>
    </div>
  );
}
render(<App />, document.getElementById('app'));
