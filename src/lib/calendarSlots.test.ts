import { describe, expect, it } from 'vitest';
import { getCalendarSlots, setCalendarSlots, slotOfHour, toggleSlot } from './calendarSlots';

describe('slotOfHour', () => {
  it('4時間ずつ（朝4-8・昼まえ8-12・昼すぎ12-16・夕16-20・夜20-4）。0〜3時は前日の夜', () => {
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

describe('選んだ区切りの保持', () => {
  it('開いた直後は一日。選んだ区切りはアプリを開いている間だけ覚え、端末には保存しない', () => {
    expect(getCalendarSlots()).toEqual([]);
    setCalendarSlots([0, 1]);
    expect(getCalendarSlots()).toEqual([0, 1]);
    expect(Object.keys(localStorage).filter(k => k.includes('calendarSlots'))).toEqual([]);
    setCalendarSlots([]);
  });
});
