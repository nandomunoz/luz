// The specs wait for the network through `idle()` (tests/helpers/settle.js), which gives up after 5 seconds. A bare
// `waitForLoadState('networkidle')` waits for the whole test timeout in WebKit, which never reports it against the Vite
// dev server (the weekly run of 2026-11-29: a whole shard went past 30 minutes on it).
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';

const FILES = ['tests', 'tests/helpers'].flatMap((dir) =>
  readdirSync(dir).filter((f) => f.endsWith('.js') && f !== 'no-raw-networkidle.test.js').map((f) => `${dir}/${f}`),
);

describe('the specs never wait for networkidle without a bound', () => {
  it('only tests/helpers/settle.js and the bounded waits call waitForLoadState("networkidle")', () => {
    const bare = FILES.filter((f) => f !== 'tests/helpers/settle.js')
      .flatMap((f) => readFileSync(f, 'utf8').split('\n').map((line, i) => ({ f, line, n: i + 1 })))
      .filter(({ line }) => /waitForLoadState\(\s*['"]networkidle['"]\s*\)/.test(line) && !/^\s*(\/\/|\*)/.test(line));
    expect(bare.map(({ f, n }) => `${f}:${n}`)).toEqual([]);
  });
});
