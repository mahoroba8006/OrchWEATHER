// 空もようのカレンダーを「時間帯」で見るときの区切り（4時間ずつ5つ）と、選んだ区切りの保存。
// 区切りの境目（4・8・12・16・20時）は日別の表の午前・午後・夜間の境目とそろえる。
// 選択は端末ごとの設定（防除などを確かめるのは主にスマホ）なので localStorage にだけ置く。

export const CALENDAR_SLOTS = [
  { label: '朝',   range: '4-8' },
  { label: '午前', range: '8-12' },
  { label: '午後', range: '12-16' },
  { label: '夕',   range: '16-20' },
  { label: '夜',   range: '20-4' },
] as const;

/** 選んだ区切りの番号（0〜4・昇順）。空＝「一日」 */
export type CalendarSlotSelection = number[];

/** 時刻（0〜23時）が入る区切りと、その区切りを載せる日のずれ。0〜3時は前日の夜（20-4）に入る */
export function slotOfHour(hour: number): { index: number; dayOffset: 0 | -1 } {
  if (hour < 4) return { index: 4, dayOffset: -1 };
  if (hour >= 20) return { index: 4, dayOffset: 0 };
  return { index: Math.floor((hour - 4) / 4), dayOffset: 0 };
}

/** 区切りの札を押したとき。選んでいれば外し、選んでいなければ足す（最後の1つを外すと「一日」） */
export function toggleSlot(selection: CalendarSlotSelection, index: number): CalendarSlotSelection {
  return selection.includes(index)
    ? selection.filter(i => i !== index)
    : [...selection, index].sort((a, b) => a - b);
}

const KEY = 'orch.calendarSlots';

export function parseCalendarSlots(raw: string | null): CalendarSlotSelection {
  try {
    const v: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(v)) return [];
    const ok = v.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < CALENDAR_SLOTS.length);
    return [...new Set(ok)].sort((a, b) => a - b);
  } catch {
    return [];
  }
}

export function loadCalendarSlots(): CalendarSlotSelection {
  try {
    return parseCalendarSlots(localStorage.getItem(KEY));
  } catch {
    return [];
  }
}

export function saveCalendarSlots(selection: CalendarSlotSelection): void {
  try {
    if (selection.length === 0) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify(selection));
  } catch { /* localStorage 不可環境は無視 */ }
}
