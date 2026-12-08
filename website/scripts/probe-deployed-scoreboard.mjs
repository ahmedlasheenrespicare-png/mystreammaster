import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEAGUES } from '../src/lib/matches.mjs';

/**
 * يفحص القائمة البيضاء على الموقع بعد الرفع.
 * نرسل تاريخاً غير صالح عمداً: يتحقق scoreboard.php من معرّف البطولة أولاً،
 * ثم يرفض التاريخ قبل أي اتصال بـ ESPN أو TheSportsDB.
 */
export async function probeDeployedScoreboard({
  origin,
  leagues = LEAGUES,
  fetchImpl = globalThis.fetch,
  probeId = `local-${Date.now()}`,
  timeoutMs = 12_000,
} = {}) {
  if (typeof origin !== 'string' || origin.trim() === '') {
    throw new TypeError('A deployed scoreboard origin is required');
  }
  if (typeof fetchImpl !== 'function') {
    throw new TypeError('A fetch implementation is required');
  }

  const failures = [];
  for (const league of leagues) {
    const url = new URL('/scoreboard.php', origin);
    url.searchParams.set('league', league.id);
    url.searchParams.set('dates', 'not-a-date');
    url.searchParams.set('deploy_probe', probeId);

    try {
      const response = await fetchImpl(url, {
        headers: {
          Accept: 'application/json',
          'Cache-Control': 'no-cache',
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(timeoutMs),
      });
      let payload = null;
      try {
        payload = await response.json();
      } catch {
        // يُسجّل الرد غير JSON كفشل أدناه، من دون تسريب محتوى الصفحة إلى السجل.
      }

      if (response.status !== 400 || payload?.code !== 'INVALID_DATES') {
        failures.push(`${league.id} (${league.name}): HTTP ${response.status}, code ${payload?.code ?? 'NON_JSON'}`);
      }
    } catch (error) {
      failures.push(`${league.id} (${league.name}): request failed (${error?.name ?? 'Error'})`);
    }
  }

  return { checked: leagues.length, failures, ok: failures.length === 0 };
}

const isMain = process.argv[1]
  && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMain) {
  const origin = process.env.SCOREBOARD_ORIGIN || 'https://streammasterstore.com';
  const probeId = process.env.SCOREBOARD_PROBE_ID
    || `${process.env.GITHUB_RUN_ID ?? 'local'}-${process.env.GITHUB_RUN_ATTEMPT ?? Date.now()}`;
  try {
    const result = await probeDeployedScoreboard({ origin, probeId });
    if (!result.ok) {
      console.error('فشل فحص القائمة البيضاء لملف scoreboard.php المنشور:');
      for (const failure of result.failures) console.error(`- ${failure}`);
      process.exitCode = 1;
    } else {
      console.log(`تم التحقق من قبول ${result.checked} معرّف بطولة بواسطة scoreboard.php المنشور (دون الاتصال بمصادر المباريات).`);
    }
  } catch (error) {
    console.error(`تعذر تشغيل فحص scoreboard.php المنشور: ${error?.message ?? 'Unknown error'}`);
    process.exitCode = 1;
  }
}
