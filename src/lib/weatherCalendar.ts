import type { DailyForecastData, DaySlot } from '../api/forecast';
import type { CalendarSlotSelection } from './calendarSlots';
import { addDays } from './dateUtils';
import { selectCode, type WeatherCodeMode } from './wmoSeverity';

// 空もようのカレンダー（前週の日曜〜下の日別の表の最終日・日曜始まり）のマス
export type CalendarStatus = 'past' | 'today' | 'future';

export interface CalendarDay {
  date: string;
  status: CalendarStatus;
  far: boolean;              // 8日目以降（予報の当たりやすさが下がる）
  code: number | null;
  tempMax: number | null;
  tempMin: number | null;
  precipProb: number | null; // 過去の日は出さない
  precipSum: number | null;
  pickable: boolean;         // 下の日別の表にある日と、データのある過ぎた日（空しらべへ）
}

const FAR_FROM = 8;

/** 下の日別の表で午前・午後・夜間の予報が出る最後の日（無ければ今日） */
function lastForecastDate(daily: DailyForecastData[], today: string): string {
  const days = daily.filter(d => !d.isPlaceholder && d.amCodes.length > 0 && d.pmCodes.length > 0 && d.nightCodes.length > 0);
  return days.reduce((last, d) => (d.date > last ? d.date : last), today);
}

/** マスの並び。過去側は前週の日曜から、これから側は下の日別の表の最終日まで天気を埋め、その週の土曜までは日付だけ */
export function calendarRange(today: string, daily: DailyForecastData[]): { first: string; last: string; gridEnd: string } {
  const dow = (s: string) => new Date(`${s}T00:00:00Z`).getUTCDay();
  const last = lastForecastDate(daily, today);
  return { first: addDays(today, -7 - dow(today)), last, gridEnd: addDays(last, 6 - dow(last)) };
}

const sum3 = (d: DailyForecastData) =>
  d.amPrecipSum === null || d.pmPrecipSum === null || d.nightPrecipSum === null
    ? d.precipSum
    : d.amPrecipSum + d.pmPrecipSum + d.nightPrecipSum;

type CellValues = Pick<CalendarDay, 'code' | 'tempMax' | 'tempMin' | 'precipProb' | 'precipSum'>;

/** 1日=4時〜翌4時（午前・午後・夜間の合計）。ただし概況は外で作業する午前・午後（4〜20時）だけで決める。
 *  時間別が無い日は日別の値で補う */
function wholeDay(d: DailyForecastData, mode: WeatherCodeMode): CellValues {
  const codes = mode === 'frequency' ? [...d.amCodes, ...d.pmCodes] : [...d.amCodes, ...d.pmCodes, ...d.nightCodes];
  const probs = [d.amPrecipProb, d.pmPrecipProb, d.nightPrecipProb].filter((p): p is number => p !== null);
  return {
    code: codes.length > 0 ? selectCode(codes, mode) : d.weatherCode,
    tempMax: d.tempMax,
    tempMin: d.tempMin,
    precipProb: probs.length > 0 ? Math.max(...probs) : d.precipProbMax,
    precipSum: sum3(d),
  };
}

/** 選んだ区切りだけで集計（おおむね・ねんのためとも選んだ時刻すべてで決める）。データのある区切りが無ければ空 */
function pickedSlots(slots: DaySlot[], selection: readonly number[], mode: WeatherCodeMode): CellValues {
  const picked = selection.map(i => slots[i]).filter((s): s is DaySlot => !!s && s.codes.length > 0);
  if (picked.length === 0) return { code: null, tempMax: null, tempMin: null, precipProb: null, precipSum: null };
  const nums = (xs: (number | null)[]) => xs.filter((x): x is number => x !== null);
  const maxs = nums(picked.map(s => s.tempMax));
  const mins = nums(picked.map(s => s.tempMin));
  const probs = nums(picked.map(s => s.precipProbMax));
  return {
    code: selectCode(picked.flatMap(s => s.codes), mode),
    tempMax: maxs.length > 0 ? Math.max(...maxs) : null,
    tempMin: mins.length > 0 ? Math.min(...mins) : null,
    precipProb: probs.length > 0 ? Math.max(...probs) : null,
    precipSum: picked.reduce((a, s) => a + s.precipSum, 0),
  };
}

/** カレンダーのマス。selection（区切りの番号）が空なら1日、あれば選んだ時間帯だけで天気・気温・降水確率・雨量を出す。
 *  区切りを持たない日（古い保存データ）は1日の値。日別の表の最終日より先のマスは null */
export function buildCalendar(
  pastDaily: DailyForecastData[], daily: DailyForecastData[], today: string, mode: WeatherCodeMode,
  selection: readonly number[] = [],
): (CalendarDay | null)[] {
  const byDate = new Map([...pastDaily, ...daily].map(d => [d.date, d]));
  const tableDates = new Set(daily.filter(d => !d.isPlaceholder).map(d => d.date));
  const { first, last, gridEnd } = calendarRange(today, daily);
  const cells: (CalendarDay | null)[] = [];
  for (let date = first; date <= gridEnd; date = addDays(date, 1)) {
    if (date > last) { cells.push(null); continue; }
    const d = byDate.get(date);
    const status: CalendarStatus = date < today ? 'past' : date === today ? 'today' : 'future';
    const has = !!d && !d.isPlaceholder;
    const v: CellValues = !has
      ? { code: null, tempMax: null, tempMin: null, precipProb: null, precipSum: null }
      : selection.length > 0 && d.slots ? pickedSlots(d.slots, selection, mode) : wholeDay(d, mode);
    cells.push({
      date,
      status,
      far: date >= addDays(today, FAR_FROM),
      ...v,
      precipProb: status === 'past' ? null : v.precipProb,
      pickable: tableDates.has(date) || (status === 'past' && has),
    });
  }
  return cells;
}

/** マスの地の色の系統。マークに太陽が描かれる「晴れ時々曇り」（2）までは晴れ */
export type SkyKind = 'thunder' | 'snow' | 'rain' | 'cloud' | 'clear';
export function skyKind(code: number): SkyKind {
  if (code >= 95) return 'thunder';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 51) return 'rain';
  if (code >= 3) return 'cloud';
  return 'clear';
}

/** 今の時間帯（午前4〜12時・午後12〜20時・夜間20〜翌4時）の始まり "YYYY-MM-DDTHH:00"。0〜4時は前日の夜間 */
export function currentPeriodStart(now: Date = new Date()): string {
  const jst = new Date(now.getTime() + 9 * 3600000);
  const date = jst.toISOString().slice(0, 10);
  const h = jst.getUTCHours();
  if (h < 4) return `${addDays(date, -1)}T20:00`;
  return `${date}T${h >= 20 ? '20' : h >= 12 ? '12' : '04'}:00`;
}

/**
 * カレンダーの日付を押したとき、時間別の表の左端に出す時刻 "YYYY-MM-DDTHH:00"。
 * 選んだ時間帯（複数なら早いほう）の始まり。「一日」は朝4時。
 * 今日は、もう終わった時間帯を飛ばす。「一日」や、選んだ時間帯がすべて終わっているときは今の時間帯の始まり
 */
export function hourlyStartFor(date: string, slots: CalendarSlotSelection, now: Date = new Date()): string {
  const jst = new Date(now.getTime() + 9 * 3600000);
  const isToday = date === jst.toISOString().slice(0, 10);
  const starts = slots.map(i => 4 + i * 4);
  const start = isToday ? starts.find(h => jst.getUTCHours() < h + 4) : starts[0] ?? 4;
  return start === undefined ? currentPeriodStart(now) : `${date}T${String(start).padStart(2, '0')}:00`;
}
