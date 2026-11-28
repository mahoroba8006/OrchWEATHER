// 空もようのカレンダーを「時間帯」で見るときの区切り（4時間ずつ5つ）と、選んだ区切りの保持。
// 区切りの境目（4・8・12・16・20時）は日別の表の午前・午後・夜間の境目とそろえる。

// 名前は天気予報で聞く言葉（昼まえ・昼すぎ）に。「午前・午後」は日別の表の 4〜12時・12〜20時だけに使い、
// 同じ言葉で範囲が違う（札の 8-12 と表の 4-12）ことを避ける。昼まえ・昼すぎはひらがなで同じ3文字にそろえる
export const CALENDAR_SLOTS = [
  { label: '朝',     range: '4-8' },
  { label: '昼まえ', range: '8-12' },
  { label: '昼すぎ', range: '12-16' },
  { label: '夕',     range: '16-20' },
  { label: '夜',     range: '20-4' },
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

// 選んだ区切りは、アプリを開いている間だけ覚える（タブを切り替えても残る）。開き直すと「一日」。
// 端末には保存しない: 時間帯の絞り込みを付けたままだと、マスを1日の天気と読み違えるため
let current: CalendarSlotSelection = [];

export function getCalendarSlots(): CalendarSlotSelection {
  return current;
}

export function setCalendarSlots(selection: CalendarSlotSelection): void {
  current = selection;
}
