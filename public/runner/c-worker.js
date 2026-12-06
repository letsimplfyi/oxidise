// Classic worker: loads the clang-wasm glue (served by us) and reads compiler files only from the Cache API.
let compiler, base, cacheName;
const realFetch = self.fetch.bind(self);
self.fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (!base || !url.startsWith(base)) return realFetch(input, init);
  const hit = await caches.match(url, { cacheName });
  if (!hit) throw new Error('Compiler file is not downloaded: ' + url.slice(base.length));
  return hit;
};
onmessage = async ({ data }) => {
  try {
    if (data.type === 'init') {
      ({ base, cacheName } = data);
      importScripts(data.glue);
      compiler = await self.clangWasm.createCompiler('c', { baseUrl: base, std: 'gnu17' });
      postMessage({ type: 'ready' });
    } else if (data.type === 'run') {
      const flags = ['-Wall', '-Wextra'];
      // clang-wasm hides warnings from a successful compile. A -Werror pass reports them as errors; if that is all
      // they are, show them as warnings and compile again without -Werror. A clean first pass has already run the program.
      const first = await compiler.run(data.code, data.stdin, { compileArgs: [...flags, '-Werror'] });
      if (first.exitCode !== null)
        return postMessage({
          type: 'result',
          id: data.id,
          ok: first.exitCode === 0,
          phase: 'run',
          exit: first.exitCode,
          stdout: first.stdout,
          stderr: first.stderr,
          diagnostics: '',
        });
      const lines = first.errors.join('\n').replace(/error: (.*\[-Werror,)/g, 'warning: $1');
      const real = first.errors.some((l) => /error:/.test(l) && !/\[-Werror,/.test(l));
      if (real || !/warning:/.test(lines))
        return postMessage({
          type: 'result',
          id: data.id,
          ok: false,
          phase: 'compile',
          diagnostics: lines,
        });
      const second = await compiler.run(data.code, data.stdin, { compileArgs: flags });
      postMessage({
        type: 'result',
        id: data.id,
        ok: second.exitCode === 0,
        phase: second.exitCode === null ? 'compile' : 'run',
        exit: second.exitCode,
        stdout: second.stdout,
        stderr: second.stderr,
        diagnostics: lines,
      });
    }
  } catch (e) {
    postMessage({ type: 'error', id: data.id, message: String((e && e.message) || e) });
  }
};
