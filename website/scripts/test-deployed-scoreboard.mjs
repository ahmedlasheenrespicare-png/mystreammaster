import test from 'node:test';
import assert from 'node:assert/strict';
import { LEAGUES } from '../src/lib/matches.mjs';
import { probeDeployedScoreboard } from './probe-deployed-scoreboard.mjs';

function jsonResponse(payload, status = 400) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

test('deployed allowlist probe accepts only INVALID_DATES for each configured league without reaching upstream', async () => {
  const requested = [];
  const result = await probeDeployedScoreboard({
    origin: 'https://example.test',
    probeId: 'run-test',
    leagues: LEAGUES.slice(0, 2),
    fetchImpl: async (input, options) => {
      requested.push({ url: new URL(input), options });
      return jsonResponse({ ok: false, code: 'INVALID_DATES' });
    },
  });

  assert.deepEqual(result, { checked: 2, failures: [], ok: true });
  assert.equal(requested.length, 2);
  assert.deepEqual(requested.map(({ url }) => url.searchParams.get('league')), LEAGUES.slice(0, 2).map(({ id }) => id));
  for (const { url, options } of requested) {
    assert.equal(url.pathname, '/scoreboard.php');
    assert.equal(url.searchParams.get('dates'), 'not-a-date');
    assert.equal(url.searchParams.get('deploy_probe'), 'run-test');
    assert.equal(options.cache, 'no-store');
  }
});

test('deployed allowlist probe fails when a league is not accepted', async () => {
  const result = await probeDeployedScoreboard({
    origin: 'https://example.test',
    leagues: [{ id: 'new.league', name: 'بطولة جديدة' }],
    fetchImpl: async () => jsonResponse({ ok: false, code: 'INVALID_LEAGUE' }),
  });

  assert.equal(result.ok, false);
  assert.equal(result.checked, 1);
  assert.deepEqual(result.failures, ['new.league (بطولة جديدة): HTTP 400, code INVALID_LEAGUE']);
});

test('deployed allowlist probe rejects upstream failures instead of mistaking them for allowlist success', async () => {
  const result = await probeDeployedScoreboard({
    origin: 'https://example.test',
    leagues: [{ id: 'eng.1', name: 'الدوري الإنجليزي' }],
    fetchImpl: async () => jsonResponse({ ok: false, code: 'UPSTREAM_HTTP_403' }, 502),
  });

  assert.equal(result.ok, false);
  assert.deepEqual(result.failures, ['eng.1 (الدوري الإنجليزي): HTTP 502, code UPSTREAM_HTTP_403']);
});
