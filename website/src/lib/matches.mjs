import { scoreboardIncidents } from "./scoreboard-incidents.mjs";
// Public scoreboard via same-origin PHP proxy: no API secrets, fabricated fixtures, or inferred live scores.
/* ترتيب القائمة هو ترتيب العرض نفسه: أقسام جدول المواعيد وخيارات التصفية
   تُبنى منه مباشرة بلا قائمة ثانية. ويجب أن يطابق `ALLOWED_LEAGUES` في
   scoreboard.php عنصراً بعنصر وبنفس الترتيب — يحرس المطابقة اختبار
   «scoreboard.php whitelist» في scripts/test-matches.mjs.
   الترتيب يجمع بطولات البلد الواحد معاً: كأسا إنجلترا يتبعان دوريها مباشرة.
   البطولات المضافة (القارية caf.* و afc.* والكؤوس الإنجليزية eng.fa و
   eng.league_cup) مثبتة بمسبار مسجّل في
   `website/docs/matches-probe-report.json`: المعرّف كما يردّده المصدر نفسه
   وعيّنة مباريات فعلية، لا الاكتفاء بتطابق ما أرسلناه. وإن توقّف المصدر عن
   خدمة معرّف، تظهر البطولة برسالة «تعذر تحديث…» ورمز تشخيص صريح بدل جدول
   فارغ صامت. */
export const LEAGUES = [
  { id: 'eng.1', name: 'الدوري الإنجليزي' },
  { id: 'eng.league_cup', name: 'كأس الرابطة الإنجليزية' },
  { id: 'eng.fa', name: 'كأس الاتحاد الإنجليزي' },
  { id: 'esp.1', name: 'الدوري الإسباني' },
  { id: 'ita.1', name: 'الدوري الإيطالي' },
  { id: 'ger.1', name: 'الدوري الألماني' },
  { id: 'fra.1', name: 'الدوري الفرنسي' },
  { id: 'sau.1', name: 'الدوري السعودي' },
  { id: 'egy.1', name: 'الدوري المصري' },
  /* كأس الرابطة المصرية تتبع دوريها مباشرة — ومصدرها TheSportsDB لا ESPN،
     فهي مُسجّلة في ROUND_LEAGUES بـ php-lib/sportsdb_source.php أيضاً. */
  { id: 'egy.league_cup', name: 'كأس الرابطة المصرية' },
  { id: 'tur.1', name: 'الدوري التركي' },
  { id: 'uefa.champions', name: 'دوري أبطال أوروبا' },
  { id: 'uefa.europa', name: 'الدوري الأوروبي' },
  { id: 'uefa.europa.conf', name: 'دوري المؤتمر الأوروبي' },
  { id: 'caf.champions', name: 'دوري أبطال أفريقيا' },
  { id: 'caf.confed', name: 'كأس الكونفدرالية الأفريقية' },
  { id: 'afc.champions', name: 'دوري أبطال آسيا للنخبة' },
  /* دوري الأمم مسابقة منتخبات لا أندية، فوُضع على حدّ الكتلة القارية مباشرة
     قبل مسابقات المنتخبات الدولية (التصفيات والوديات) لا داخل مجموعة بطولات
     الأندية الأوروبية. */
  { id: 'uefa.nations', name: 'دوري الأمم الأوروبية' },
  /* دوري أمم كونكاكاف نظيرُه الأوروبي في الاسم والنوع: مسابقة منتخبات
     بصيغة دوري، فجاء بعده مباشرة ليقترن دوريّا الأمم في الجدول. */
  { id: 'concacaf.nations.league', name: 'دوري أمم كونكاكاف' },
  /* تصفيات أمم أفريقيا مسابقة منتخبات كدوري الأمم، فوُضعت معها، ومجاورةً
     لتصفيات كأس العالم الأفريقية حتى تتجاور مسابقات القارّة الواحدة. */
  { id: 'caf.nations_qual', name: 'تصفيات كأس أمم أفريقيا' },
  { id: 'fifa.worldq.caf', name: 'تصفيات كأس العالم — أفريقيا' },
  { id: 'fifa.worldq.uefa', name: 'تصفيات كأس العالم — أوروبا' },
  { id: 'fifa.friendly', name: 'مباريات دولية ودية' },
];

/* مسار المصدر الفعلي في scoreboard.php: تُوجَّه طلبات هذه البطولات الثلاث
   إلى TheSportsDB عبر eventsround.php؛ بقية القائمة تُطلب من ESPN. هذا
   توثيق لمسار الكود لا ضمان لاكتمال تغطية أي موسم. يحرس الاختبار تطابقه
   مع ROUND_LEAGUES حتى تبقى واجهة «عن البيانات» دقيقة. */
const SPORTSDB_LEAGUES = new Set(['egy.1', 'egy.league_cup', 'sau.1']);
export const MATCH_SOURCES = Object.freeze({
  espn: Object.freeze({ id: 'espn', name: 'ESPN', url: 'https://www.espn.com/soccer/scoreboard' }),
  sportsdb: Object.freeze({ id: 'sportsdb', name: 'TheSportsDB', url: 'https://www.thesportsdb.com/' }),
});
export function sourceForLeague(leagueId) {
  if (!LEAGUES.some(league => league.id === leagueId)) return null;
  return SPORTSDB_LEAGUES.has(leagueId) ? MATCH_SOURCES.sportsdb : MATCH_SOURCES.espn;
}

export const TIME_ZONES = [
  { id: 'Asia/Riyadh', name: 'مكة المكرمة — السعودية' },
  { id: 'Africa/Cairo', name: 'مصر — القاهرة' },
  { id: 'UTC', name: 'التوقيت العالمي UTC' },
  { id: 'Asia/Dubai', name: 'الإمارات — دبي' },
  { id: 'Europe/London', name: 'بريطانيا — لندن' },
  { id: 'Europe/Paris', name: 'فرنسا — باريس' },
  { id: 'America/New_York', name: 'الولايات المتحدة — نيويورك' },
  { id: 'Asia/Tokyo', name: 'اليابان — طوكيو' },
];

/** A score is a pair, never a single visible side; zero is valid. */
export function hasCompleteScore(home, away) {
  const valid = value => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
  return valid(home) && valid(away);
}

export const DIAGNOSTIC_LABELS = {
  PHP_PREVIEW_UNAVAILABLE: 'خادم PHP غير نشط في بيئة المعاينة الثابتة',
  PHP_UNAVAILABLE: 'خادم PHP غير مفعّل أو لم يُنفّذ الملف على الاستضافة',
  PROXY_NOT_FOUND: 'ملف وسيط المباريات (scoreboard.php) غير موجود على الخادم',
  METHOD_NOT_ALLOWED: 'طريقة الطلب غير مدعومة على الخادم',
  INVALID_LEAGUE: 'معرّف البطولة المرسل غير صالح',
  INVALID_DATES: 'نطاق التاريخ المرسل غير صالح',
  RATE_LIMITED: 'تم تجاوز حد الطلبات المؤقت على الخادم',
  HTTP_CLIENT_UNAVAILABLE: 'وسيلة الاتصال الخارجي (cURL) غير مفعّلة في PHP',
  DNS_LOOKUP_FAILED: 'تعذر على الخادم حل اسم نطاق المصدر (DNS)',
  UPSTREAM_TIMEOUT: 'انتهت مهلة انتظار رد المصدر (ESPN) على الخادم',
  UPSTREAM_CONNECT_FAILED: 'تعذر اتصال الخادم بمصدر المباريات (ESPN)',
  UPSTREAM_SSL_ERROR: 'فشل التحقق من شهادة الأمان (SSL) مع المصدر',
  UPSTREAM_NETWORK_ERROR: 'خطأ في اتصال الشبكة بين الخادم والمصدر',
  UPSTREAM_RATE_LIMITED: 'رفض المصدر الطلب مؤقتًا بسبب كثرة الطلبات (HTTP 429)',
  UPSTREAM_INVALID_JSON: 'أعاد المصدر استجابة غير صالحة بدل بيانات المباريات',
  /* أكواد يصدرها الوسيط فعلًا في مسار المباريات؛ غيابها هنا كان يعرض
     «خطأ غير محدد» للمستخدم بدل سبب المشكلة. */
  UPSTREAM_KEY_MISSING: 'مفتاح مصدر الدوري (TheSportsDB) غير مهيأ على الخادم',
  UPSTREAM_TRUNCATED: 'أعاد المصدر بيانات قد تكون مقتطعة فرُفضت حفاظًا على دقة الجدول',
  UPSTREAM_NETWORK: 'تعذر إتمام الاتصال بالمصدر',
  UPSTREAM_UNREACHABLE: 'تعذر الوصول إلى مصدر البيانات',
  UPSTREAM_UNAVAILABLE: 'مصدر البيانات غير متاح مؤقتًا',
  SOURCE_STORE_UNAVAILABLE: 'تعذر الوصول إلى مخزن بيانات المصدر على الخادم',
  INVALID_SCOREBOARD: 'بنية بيانات المباريات المستلمة غير صالحة',
  STALE_CACHE: 'تعذر تحديث المصدر؛ عُرضت آخر نسخة مخبأة على الخادم',
  REQUEST_TIMEOUT: 'انتهت مهلة الطلب من المتصفح (15 ثانية)',
  NETWORK_ERROR: 'تعذر الوصول إلى خادم الموقع أو قُطع الاتصال',
};

/** Morocco changed its legal time in September 2026 (IANA tzdb 2026c).
 * For instants after the change, a device with older tzdata might still use
 * UTC+1. Do not silently substitute UTC for Casablanca: that would corrupt
 * historical results and mask future changes. Surface a warning and let the
 * visitor choose UTC explicitly if their device needs an update.
 * https://www.timeanddate.com/news/time/morocco-abolish-dst.html
 */
export function moroccoTimeZoneWarning(zone, date = new Date()) {
  if (zone !== 'Africa/Casablanca') return false;
  const instant = new Date(date);
  // The legal change was at 02:00 local summer time, i.e. 01:00 UTC.
  if (!Number.isFinite(instant.getTime()) || instant < new Date('2026-09-20T01:00:00Z')) return false;
  // Probe the requested instant, not just one autumn date: old tzdata might
  // coincidentally report UTC+0 during its predicted Ramadan interval.
  const zoneHour = new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: '2-digit', hourCycle: 'h23' }).format(instant);
  const utcHour = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', hour: '2-digit', hourCycle: 'h23' }).format(instant);
  return zoneHour !== utcHour;
}

export function dayInZone(date, zone) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const part = type => parts.find(p => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function shiftDay(day, offset) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error('Invalid day');
  const date = new Date(`${day}T12:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day) throw new Error('Invalid day');
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}
export function weekDays(today) {
  return Array.from({ length: 15 }, (_, i) => shiftDay(today, i - 7));
}
export function dayLabel(day, options = {}) {
  return new Intl.DateTimeFormat('ar-EG', { timeZone: 'UTC', day: 'numeric', month: 'long', ...options }).format(new Date(`${day}T12:00:00Z`));
}
export function kickoff(date, zone) {
  return new Intl.DateTimeFormat('ar-EG', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(date));
}
export function scoreboardDates(day) {
  // Fetch the neighbouring UTC dates too. Local days may straddle UTC midnight.
  return `${shiftDay(day, -1).replaceAll('-', '')}-${shiftDay(day, 1).replaceAll('-', '')}`;
}
export function upstreamScoreboardUrl(league, day) {
  if (!LEAGUES.some(l => l.id === league)) throw new Error('Unknown league');
  return `https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/scoreboard?dates=${scoreboardDates(day)}&limit=1000`;
}
export function scoreboardUrl(league, day) {
  if (!LEAGUES.some(l => l.id === league)) throw new Error('Unknown league');
  return `/scoreboard.php?league=${encodeURIComponent(league)}&dates=${scoreboardDates(day)}`;
}
export function describeDiagnostic(code) {
  const normalized = String(code || '').trim().toUpperCase();
  if (normalized in DIAGNOSTIC_LABELS) return DIAGNOSTIC_LABELS[normalized];
  const upstreamMatch = /^UPSTREAM_HTTP_(\d{3})$/.exec(normalized);
  if (upstreamMatch) {
    const status = Number(upstreamMatch[1]);
    if (status === 401 || status === 403) return `رفض المصدر الاتصال (HTTP ${status})`;
    if (status === 404) return 'المسار المطلوب غير متوفر لدى المصدر (HTTP 404)';
    if (status === 429) return 'رفض المصدر الطلب مؤقتًا بسبب كثرة الطلبات (HTTP 429)';
    return `خطأ من خادم المصدر (HTTP ${status})`;
  }
  const httpMatch = /^HTTP_(\d{3})$/.exec(normalized);
  if (httpMatch) return `استجاب خادم الموقع برمز HTTP ${httpMatch[1]}`;
  /* كود مصدر جديد لم تُضف له تسمية بعد: نسمّي العائلة صراحةً بدل «غير محدد» */
  if (normalized.startsWith('UPSTREAM_')) return 'خطأ من مصدر البيانات أثناء جلب المباريات';
  return 'خطأ غير محدد أثناء جلب البيانات';
}
export function diagnosticError(code, message) {
  const normalized = String(code || 'UNKNOWN_ERROR').trim().toUpperCase();
  const err = new Error(message || `${normalized}: ${describeDiagnostic(normalized)}`);
  err.code = normalized;
  return err;
}
export function classifyFetchError(error) {
  if (error && typeof error === 'object' && typeof error.code === 'string' && /^[A-Z0-9_]+$/.test(error.code)) {
    return error.code;
  }
  if (error && typeof error === 'object' && error.name === 'AbortError') {
    return 'REQUEST_TIMEOUT';
  }
  return 'NETWORK_ERROR';
}
export async function readScoreboardResponse(response, league, now = Date.now()) {
  const text = await response.text();
  if (text.trimStart().startsWith('<?php')) {
    throw diagnosticError('PHP_UNAVAILABLE');
  }
  let data = null;
  if (text.trim() !== '') {
    try { data = JSON.parse(text); } catch { data = null; }
  }
  const rawHeaderCode = response.headers?.get?.('x-diagnostic-code')?.trim().toUpperCase() || '';
  const headerCode = /^[A-Z0-9_]+$/.test(rawHeaderCode) ? rawHeaderCode : '';
  const bodyCode = data && typeof data === 'object' && typeof data.code === 'string' && /^[A-Z0-9_]+$/.test(data.code.trim().toUpperCase())
    ? data.code.trim().toUpperCase()
    : '';

  if (!response.ok) {
    const fallbackCode = response.status === 501
      ? 'PHP_PREVIEW_UNAVAILABLE'
      : response.status === 404
        ? 'PROXY_NOT_FOUND'
        : response.status === 429
          ? 'RATE_LIMITED'
          : `HTTP_${response.status}`;
    const code = bodyCode || (headerCode && headerCode !== 'OK' ? headerCode : '') || fallbackCode;
    throw diagnosticError(code, data && typeof data.message === 'string' ? data.message : undefined);
  }
  if (data && typeof data === 'object' && data.ok === false) {
    throw diagnosticError(bodyCode || (headerCode && headerCode !== 'OK' ? headerCode : 'INVALID_SCOREBOARD'));
  }
  if (!data || !Array.isArray(data.events)) {
    throw diagnosticError(bodyCode || 'INVALID_SCOREBOARD');
  }
  const matches = parseScoreboard(data, league);
  const rawCache = response.headers?.get?.('x-matches-cache')?.trim().toUpperCase() || 'MISS';
  const cache = rawCache === 'HIT' || rawCache === 'STALE' || rawCache === 'MISS' ? rawCache : 'MISS';
  const rawAge = response.headers?.get?.('x-cache-age')?.trim() || '';
  const ageSeconds = /^\d+$/.test(rawAge) ? Number(rawAge) : 0;
  const updated = new Date(Math.max(0, now - ageSeconds * 1000)).toISOString();
  const stale = cache === 'STALE';
  const diagnostic = stale ? (headerCode && headerCode !== 'OK' ? headerCode : 'STALE_CACHE') : undefined;
  return { id: league.id, matches, updated, cache, stale, diagnostic };
}
function team(value) {
  const name = value?.team?.displayName;
  if (typeof name !== 'string' || !name.trim()) return null;
  const rawScore = value?.score;
  const score = typeof rawScore === 'string' && /^\d+$/.test(rawScore) ? Number(rawScore) : typeof rawScore === 'number' && Number.isFinite(rawScore) ? rawScore : null;
  const logo = typeof value.team.logo === 'string' && value.team.logo.startsWith('https://') ? value.team.logo : undefined;
  return { name, score, logo };
}
export function parseScoreboard(data, league) {
  if (!data || !Array.isArray(data.events)) throw new Error('Invalid scoreboard');
  const seen = new Set();
  return data.events.flatMap(event => {
    const competition = event?.competitions?.[0];
    const home = team(competition?.competitors?.find(c => c?.homeAway === 'home'));
    const away = team(competition?.competitors?.find(c => c?.homeAway === 'away'));
    const date = competition?.date || event?.date;
    const status = competition?.status || event?.status;
    const id = `${league.id}:${event?.id}`;
    if (!event?.id || !home || !away || typeof date !== 'string' || !Number.isFinite(Date.parse(date)) || seen.has(id)) return [];
    seen.add(id);
    const type = status?.type;
    const special = /postpon|cancel|suspend|delay|abandon/i.test(String(type?.name || ''));
    const state = special ? 'other' : type?.completed === true ? 'finished' : type?.state === 'in' ? 'live' : 'scheduled';
    const specialLabels = { STATUS_POSTPONED: 'مؤجلة', STATUS_CANCELED: 'ملغاة', STATUS_CANCELLED: 'ملغاة', STATUS_SUSPENDED: 'متوقفة', STATUS_DELAYED: 'متأخرة', STATUS_ABANDONED: 'أُلغيت بعد بدايتها' };
    const detail = state === 'live' ? String(status?.displayClock || type?.shortDetail || 'مباشر') : state === 'other' ? specialLabels[type?.name] || 'تغيّر موعد المباراة' : state === 'finished' ? 'انتهت' : 'لم تبدأ';
    return [{ id, league: league.id, date, home, away, state, detail, venue: String(competition?.venue?.fullName || ''), incidents: scoreboardIncidents(competition) }];
  });
}
export function matchesForDay(matches, day, zone) {
  return matches.filter(m => dayInZone(new Date(m.date), zone) === day).sort((a, b) => Date.parse(a.date) - Date.parse(b.date) || a.id.localeCompare(b.id));
}
