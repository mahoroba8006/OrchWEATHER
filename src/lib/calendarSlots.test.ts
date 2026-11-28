import { afterEach, describe, expect, it } from 'vitest';
import { loadCalendarSlots, parseCalendarSlots, saveCalendarSlots, slotOfHour, toggleSlot } from './calendarSlots';

afterEach(() => localStorage.clear());

describe('slotOfHour', () => {
  it('4時間ずつ（朝4-8・午前8-12・午後12-16・夕16-20・夜20-4）。0〜3時は前日の夜', () => {
    expect([4, 7, 8, 11, 12, 15, 16, 19, 20, 23].map(h => slotOfHour(h).index)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
    expect(slotOfHour(20).dayOffset).toBe(0);
    expect(slotOfHour(0)).toEqual({ index: 4, dayOffset: -1 });
    expect(slotOfHour(3)).toEqual({ index: 4, dayOffset: -1 });
  });
});

describe('toggleSlot', () => {
  it('足すと昇順、外すと抜け、最後の1つを外すと空（＝一日）', () => {
    expect(toggleSlot([], 3)).toEqual([3]);
    expect(toggleSlot([3], 0)).toEqual([0, 3]);
    expect(toggleSlot([0, 3], 3)).toEqual([0]);
    expect(toggleSlot([0], 0)).toEqual([]);
  });
});

describe('保存と読み込み', () => {
  it('選んだ区切りを保存して読み戻す。一日（空）は消す', () => {
    saveCalendarSlots([0, 1]);
    expect(loadCalendarSlots()).toEqual([0, 1]);
    saveCalendarSlots([]);
    expect(localStorage.getItem('orch.calendarSlots')).toBeNull();
    expect(loadCalendarSlots()).toEqual([]);
  });

  it('壊れた値・範囲外・重複は捨てる', () => {
    expect(parseCalendarSlots('{x')).toEqual([]);
    expect(parseCalendarSlots('"a"')).toEqual([]);
    expect(parseCalendarSlots('[4, 0, 0, 5, -1, 1.5, "2"]')).toEqual([0, 4]);
  });
});
