import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CalendarSlotPicker } from './CalendarSlotPicker';

afterEach(cleanup);

const pressed = (c: HTMLElement) =>
  [...c.querySelectorAll('button')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.textContent);

describe('CalendarSlotPicker', () => {
  it('一日＋5つの時間帯。空なら一日が選ばれている', () => {
    const { container } = render(<CalendarSlotPicker value={[]} onChange={vi.fn()} />);
    expect([...container.querySelectorAll('button')].map(b => b.textContent))
      .toEqual(['一日', '朝4-8', '昼まえ8-12', '昼すぎ12-16', '夕16-20', '夜20-4']);
    expect(pressed(container)).toEqual(['一日']);
  });

  it('時間帯を押すと足し、選んだ時間帯を押すと外す。一日を押すと空', () => {
    const onChange = vi.fn();
    const { getByRole, container } = render(<CalendarSlotPicker value={[0]} onChange={onChange} />);
    expect(pressed(container)).toEqual(['朝4-8']);
    fireEvent.click(getByRole('button', { name: '夕 16〜20時' }));
    expect(onChange).toHaveBeenLastCalledWith([0, 3]);
    fireEvent.click(getByRole('button', { name: '朝 4〜8時' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
    fireEvent.click(getByRole('button', { name: '一日' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it('一日を選んでいるときに一日を押しても何もしない', () => {
    const onChange = vi.fn();
    const { getByRole } = render(<CalendarSlotPicker value={[]} onChange={onChange} />);
    fireEvent.click(getByRole('button', { name: '一日' }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
