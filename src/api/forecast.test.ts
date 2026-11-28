import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/weatherFetch', () => ({
  weatherFetchJson: vi.fn(),
  weatherDataError: () => new Error('data'),
}));

import { fetchForecast } from './forecast';
import { weatherFetchJson } from '../lib/weatherFetch';

afterEach(() => { vi.useRealTimers(); vi.mocked(weatherFetchJson).mockReset(); });

// 11/1 0時〜11/3 23時の時間別。時刻 h の値: 気温=h、雨量=0.1×h、確率=h、天気=11/2 の朝(4〜7時)だけ雨(61)
function raw() {
  const time: string[] = [];
  for (const d of ['2026-11-01', '2026-11-02', '2026-11-03']) {
    for (let h = 0; h < 24; h++) time.push(`${d}T${String(h).padStart(2, '0')}:00`);
  }
  const hr = (t: string) => parseInt(t.slice(11, 13), 10);
  return {
    hourly: {
      time,
      temperature_2m: time.map(hr),
      precipitation: time.map(t => hr(t) / 10),
      precipitation_probability: time.map(hr),
      weather_code: time.map(t => (t.startsWith('2026-11-02') && hr(t) >= 4 && hr(t) < 8 ? 61 : 0)),
    },
    daily: { time: ['2026-11-01', '2026-11-02', '2026-11-03'], temperature_2m_max: [20, 20, 20], temperature_2m_min: [5, 5, 5] },
  };
}

describe('fetchForecast の区切り（slots）', () => {
  it('日ごとに4時間ずつ5つ。夜は20〜23時と翌日0〜3時', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-02T03:00:00Z')); // 日本時間 11/2 12時
    vi.mocked(weatherFetchJson).mockResolvedValue(raw());
    const data = await fetchForecast(35, 139);
    const d = data.daily.find(x => x.date === '2026-11-02')!;
    expect(d.slots).toHaveLength(5);
    const [dawn, morning, , , night] = d.slots!;
    expect(dawn).toMatchObject({ codes: [61, 61, 61, 61], precipProbMax: 7, tempMax: 7, tempMin: 4 });
    expect(dawn.precipSum).toBeCloseTo(0.4 + 0.5 + 0.6 + 0.7, 5);
    expect(morning).toMatchObject({ codes: [0, 0, 0, 0], tempMax: 11, tempMin: 8 });
    // 夜: 11/2 の 20〜23時＋11/3 の 0〜3時
    expect(night.codes).toHaveLength(8);
    expect(night).toMatchObject({ tempMax: 23, tempMin: 0, precipProbMax: 23 });
    expect(night.precipSum).toBeCloseTo(2 + 2.1 + 2.2 + 2.3 + 0 + 0.1 + 0.2 + 0.3, 5);
    // 過去側の日にも区切りが付く
    expect(data.pastDaily.find(x => x.date === '2026-11-01')!.slots![0].codes).toEqual([0, 0, 0, 0]);
  });
});
