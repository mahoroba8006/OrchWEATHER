import { CALENDAR_SLOTS, toggleSlot, type CalendarSlotSelection } from '../../lib/calendarSlots';
import './calendarSlots.css';

// カレンダーを「一日」か「選んだ時間帯」で見る札の列。時間帯は複数選べ、「一日」とは同時に選べない
interface Props {
  value: CalendarSlotSelection;
  onChange: (next: CalendarSlotSelection) => void;
}

export function CalendarSlotPicker({ value, onChange }: Props) {
  const whole = value.length === 0;
  return (
    <div role="group" aria-label="カレンダーで見る時間帯" className="cal-slots">
      <div className="cal-slots__group">
        <button type="button" className="cal-slots__item" aria-pressed={whole} onClick={() => { if (!whole) onChange([]); }}>
          <span className="cal-slots__label">一日</span>
        </button>
      </div>
      <div className="cal-slots__group cal-slots__group--slots">
      {CALENDAR_SLOTS.map((s, i) => (
        <button
          key={s.range}
          type="button"
          className="cal-slots__item"
          aria-pressed={value.includes(i)}
          aria-label={`${s.label} ${s.range.replace('-', '〜')}時`}
          onClick={() => onChange(toggleSlot(value, i))}
        >
          <span className="cal-slots__label">{s.label}</span>
          <span className="cal-slots__range">{s.range}</span>
        </button>
      ))}
      </div>
    </div>
  );
}
