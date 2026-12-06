// Compiles trusted, checked-in curriculum only; learner answers never reach this tool.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import track from '../content/track.json' with { type: 'json' };
const cwd = mkdtempSync(join(tmpdir(), 'oxidise-'));
function run(cmd, args) {
  const r = spawnSync(cmd, args, {
    cwd,
    encoding: 'utf8',
    timeout: 20000,
    env: { ...process.env, LC_ALL: 'C', ASAN_OPTIONS: 'detect_leaks=1' },
  });
  if (r.error || r.signal) throw r.error ?? Error(r.signal);
  return { status: r.status, output: r.stdout + r.stderr };
}
try {
  for (const level of track.units.flatMap((u) => u.levels))
    for (const part of level.parts)
      for (const s of part.steps) {
        if (!s.code) continue;
        const rust = part.id === 'rust',
          compiler = rust ? 'rustc' : 'gcc',
          file = rust ? 'lesson.rs' : 'lesson.c';
        const args = [
          ...(rust
            ? ['--edition=2021']
            : ['-Wall', '-Wextra', ...(s.sanitize ? ['-fsanitize=address,undefined', '-g'] : [])]),
          file,
          '-o',
          'lesson',
        ];
        writeFileSync(join(cwd, file), s.code + '\n');
        const build = run(compiler, args);
        if (
          (build.status === 0) !== (s.compiles !== false) ||
          (s.compiles === false && !/error\[E\d+\]/.test(build.output))
        )
          throw Error(s.id + '\n' + build.output);
        let receipt = `Toolchain: ${run(compiler, ['--version']).output.split('\n')[0]}\nDate: ${new Date().toISOString()}\nSource SHA256: ${createHash('sha256').update(s.code).digest('hex')}\n$ ${compiler} ${args.join(' ')}\nExit: ${build.status}\n${build.output}`;
        if (!build.status) {
          const native = run('./lesson', []);
          if (
            s.sanitize
              ? !native.output.includes('LeakSanitizer: detected memory leaks')
              : native.status !== 0
          )
            throw Error(s.id + '\n' + native.output);
          receipt += `$ ./lesson\nExit: ${native.status}\n${native.output}`;
        }
        writeFileSync('content/' + s.capture, receipt);
      }
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
