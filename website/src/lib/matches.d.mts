import type { ScoreboardIncident } from "./scoreboard-incidents.mjs";
export interface League { id: string; name: string }
export interface MatchTeam { name: string; score: number | null; logo?: string }
export interface Match { id: string; league: string; date: string; home: MatchTeam; away: MatchTeam; state: 'live' | 'scheduled' | 'finished' | 'other'; detail: string; venue: string; incidents?: ScoreboardIncident[] }
export interface ScoreboardResult { id: string; matches: Match[]; updated: string; cache: 'HIT' | 'MISS' | 'STALE'; stale: boolean; diagnostic?: string }
export const LEAGUES: League[];
export const MATCH_SOURCES: Record<'espn' | 'sportsdb', { id: 'espn' | 'sportsdb'; name: string; url: string }>;
export function sourceForLeague(leagueId: string): { id: 'espn' | 'sportsdb'; name: string; url: string } | null;
export const TIME_ZONES: { id: string; name: string }[];
export const DIAGNOSTIC_LABELS: Record<string, string>;
export function moroccoTimeZoneWarning(zone: string, date?: Date | string | number): boolean;
export function dayInZone(date: Date, zone: string): string;
export function shiftDay(day: string, offset: number): string;
export function weekDays(today: string): string[];
export function dayLabel(day: string, options?: Intl.DateTimeFormatOptions): string;
export function kickoff(date: string, zone: string): string;
export function scoreboardDates(day: string): string;
export function upstreamScoreboardUrl(league: string, day: string): string;
export function scoreboardUrl(league: string, day: string): string;
export function describeDiagnostic(code: string): string;
export function diagnosticError(code: string, message?: string): Error & { code: string };
export function classifyFetchError(error: unknown): string;
export function readScoreboardResponse(response: Response, league: League, now?: number): Promise<ScoreboardResult>;
export function parseScoreboard(data: unknown, league: League): Match[];
export function hasCompleteScore(home: unknown, away: unknown): boolean;
export function matchesForDay(matches: Match[], day: string, zone: string): Match[];
