import React from 'react';
import { Download, Lock } from 'lucide-react';
import { Button } from './ui/Button';
import type { CompareTarget } from '../hooks/useWeather';
import type { WeatherData } from '../api/weather';
import { useAppStore } from '../store';
import { dailyGdd, gddLabel } from '../lib/gdd';
import { calcVPD, SHOW_VPD_IN_COMPARE } from '../lib/vpd';
import { accumulate } from '../lib/accum';

interface DailyRawTableProps {
  targets: CompareTarget[];
  weatherData: Record<string, WeatherData>;
  getLocationName: (id: string) => string;
  accumStartDates: { precip: string; sunshine: string; radiation: string; gdd: string };
  baseTempSettings: [number, number];
  gddUpperTemps: [number | null, number | null];
}

interface AccumRow {
  accumPrecip:    number | null;
  accumRadiation: number | null;
  accumSunshine:  number | null;
  dailyGdd1:  number | null;
  accumGdd1:  number | null;
  dailyGdd2:  number | null;
  accumGdd2:  number | null;
}

interface DayRow {
  tempMax: number;
  tempMin: number;
  tempMean: number;
  precipSum: number;
  radiation: number;
  sunshineDuration: number;
  humidMax: number;
  humidMin: number;
  vpdMax: number;
  vpdMin: number;
}

const METRICS: { label: string; key: keyof DayRow; fixed: number }[] = [
  { label: '最高気温(℃)',   key: 'tempMax',          fixed: 1 },
  { label: '最低気温(℃)',   key: 'tempMin',          fixed: 1 },
  { label: '平均気温(℃)',   key: 'tempMean',         fixed: 1 },
  { label: '降水量(mm)',     key: 'precipSum',        fixed: 1 },
  { label: '日射量(MJ/m²)', key: 'radiation',        fixed: 2 },
  { label: '日照時間(h)',    key: 'sunshineDuration', fixed: 1 },
  { label: '最高湿度(%)',    key: 'humidMax',         fixed: 1 },
  { label: '最低湿度(%)',    key: 'humidMin',         fixed: 1 },
  ...(SHOW_VPD_IN_COMPARE ? [
    { label: '最高飽差(g/m³)', key: 'vpdMax' as const, fixed: 2 },
    { label: '最低飽差(g/m³)', key: 'vpdMin' as const, fixed: 2 },
  ] : []),
];

export function DailyRawTable({ targets, weatherData, getLocationName, accumStartDates, baseTempSettings, gddUpperTemps }: DailyRawTableProps) {
  // CSV出力は有料（AI許可）ユーザー限定。未許可は押せないロック表示にする。
  const aiAllowed = useAppStore(s => s.aiAllowed);
  // すべてのターゲットの MM-DD を収集してソート
  const allDates = React.useMemo(() => {
    const dateSet = new Set<string>();
    targets.forEach(t => {
      const wd = weatherData[t.id];
      if (!wd) return;
      wd.daily.forEach(d => dateSet.add(d.date.substring(5)));
    });
    return Array.from(dateSet).sort();
  }, [targets, weatherData]);

  // ターゲットごとの MM-DD → DayRow マップ
  const rowMaps = React.useMemo(() => {
    return targets.map(t => {
      const map = new Map<string, DayRow>();
      const wd = weatherData[t.id];
      if (!wd) return map;
      wd.daily.forEach(d => {
        const mmdd = d.date.substring(5);
        map.set(mmdd, {
          tempMax: d.tempMax,
          tempMin: d.tempMin,
          tempMean: d.tempMean,
          precipSum: d.precipSum,
          radiation: d.radiation,
          sunshineDuration: d.sunshineDuration,
          humidMax: d.humidMax,
          humidMin: d.humidMin,
          vpdMax: calcVPD(d.tempMax, d.humidMin),  // 最高気温+最低湿度 → 最高飽差
          vpdMin: calcVPD(d.tempMin, d.humidMax),  // 最低気温+最高湿度 → 最低飽差
        });
      });
      return map;
    });
  }, [targets, weatherData]);

  // ターゲットごとの累積値マップ（CSV専用）
  const accumMaps = React.useMemo(() => {
    const [b1, b2] = baseTempSettings;
    const [u1, u2] = gddUpperTemps;
    return targets.map(t => {
      const map = new Map<string, AccumRow>();
      const wd = weatherData[t.id];
      if (!wd) return map;
      const precip    = accumulate(wd.daily, accumStartDates.precip,    d => d.precipSum).points;
      const radiation = accumulate(wd.daily, accumStartDates.radiation, d => d.radiation).points;
      const sunshine  = accumulate(wd.daily, accumStartDates.sunshine,  d => d.sunshineDuration).points;
      const gdd1 = accumulate(wd.daily, accumStartDates.gdd, d => dailyGdd(d, b1, u1)).points;
      const gdd2 = accumulate(wd.daily, accumStartDates.gdd, d => dailyGdd(d, b2, u2)).points;
      wd.daily.forEach((d, i) => {
        map.set(d.date.substring(5), {
          accumPrecip:    precip[i].accum,
          accumRadiation: radiation[i].accum,
          accumSunshine:  sunshine[i].accum,
          dailyGdd1: gdd1[i].daily,
          accumGdd1: gdd1[i].accum,
          dailyGdd2: gdd2[i].daily,
          accumGdd2: gdd2[i].accum,
        });
      });
      return map;
    });
  }, [targets, weatherData, accumStartDates, baseTempSettings, gddUpperTemps]);

  const isTwoTargets = targets.length >= 2;

  // ターゲットごとのラベル（地点名+年）
  const targetLabels = targets.map(t => `${getLocationName(t.locationId)}${t.year}年`);

  function formatDate(mmdd: string): string {
    return mmdd.replace('-', '/');
  }

  function formatValue(row: DayRow | undefined, metric: { key: keyof DayRow; fixed: number }): string {
    if (!row) return '-';
    const v = row[metric.key];
    if (v == null || isNaN(v)) return '-';
    return (v as number).toFixed(metric.fixed);
  }

  function handleDownload() {
    const firstTarget = targets[0];
    if (!firstTarget) return;

    const fileName = `weather_${getLocationName(firstTarget.locationId)}_${firstTarget.year}.csv`;
    const [b1, b2] = baseTempSettings;
    const [u1, u2] = gddUpperTemps;

    const ACCUM_COLS: { label: string; key: keyof AccumRow; fixed: number }[] = [
      { label: `累計降水量(mm)`,                    key: 'accumPrecip',    fixed: 1 },
      { label: `累計日射量(MJ/m²)`,                 key: 'accumRadiation', fixed: 2 },
      { label: `累計日照時間(h)`,                    key: 'accumSunshine',  fixed: 1 },
      { label: `有効積算温度_日別(基準${gddLabel(b1, u1)})`, key: 'dailyGdd1',      fixed: 1 },
      { label: `累計積算温度(基準${gddLabel(b1, u1)})`, key: 'accumGdd1',      fixed: 1 },
      { label: `有効積算温度_日別(基準${gddLabel(b2, u2)})`, key: 'dailyGdd2',      fixed: 1 },
      { label: `累計積算温度(基準${gddLabel(b2, u2)})`, key: 'accumGdd2',      fixed: 1 },
    ];

    function formatAccum(row: AccumRow | undefined, col: { key: keyof AccumRow; fixed: number }): string {
      if (!row) return '-';
      const v = row[col.key];
      if (v === null || v === undefined) return '-';
      return (v as number).toFixed(col.fixed);
    }

    // ヘッダー行
    let header: string;
    if (!isTwoTargets) {
      const labels = [
        ...METRICS.map(m => m.label),
        ...ACCUM_COLS.map(c => c.label),
      ];
      header = '日付,' + labels.join(',');
    } else {
      const cols: string[] = ['日付'];
      METRICS.forEach(m => {
        targetLabels.forEach(label => cols.push(`${m.label}_${label}`));
      });
      ACCUM_COLS.forEach(c => {
        targetLabels.forEach(label => cols.push(`${c.label}_${label}`));
      });
      header = cols.join(',');
    }

    const rows: string[] = [header];
    allDates.forEach(mmdd => {
      const cells: string[] = [formatDate(mmdd)];
      if (!isTwoTargets) {
        const row = rowMaps[0]?.get(mmdd);
        METRICS.forEach(m => cells.push(formatValue(row, m)));
        const arow = accumMaps[0]?.get(mmdd);
        ACCUM_COLS.forEach(c => cells.push(formatAccum(arow, c)));
      } else {
        METRICS.forEach(m => {
          rowMaps.forEach(map => cells.push(formatValue(map.get(mmdd), m)));
        });
        ACCUM_COLS.forEach(c => {
          accumMaps.forEach(map => cells.push(formatAccum(map.get(mmdd), c)));
        });
      }
      rows.push(cells.join(','));
    });

    const bom = '﻿';
    const csvContent = bom + rows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 100);
  }

  if (allDates.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {aiAllowed ? (
        <Button
          variant="secondary"
          onClick={handleDownload}
          style={{ alignSelf: 'flex-start', minHeight: 36, padding: '0 0.9rem', fontSize: '0.82rem' }}
        >
          <Download size={14} />
          CSVダウンロード
        </Button>
      ) : (
        <Button
          variant="secondary"
          disabled
          title="CSV出力は有料プラン（予定）の機能です"
          style={{ alignSelf: 'flex-start', minHeight: 36, padding: '0 0.9rem', fontSize: '0.82rem' }}
        >
          <Lock size={14} />
          CSVダウンロード（有料予定）
        </Button>
      )}
      <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--ink-3)', lineHeight: 1.6 }}>
        グラフに表示されているすべての項目（気温・降水・日射・日照・湿度{SHOW_VPD_IN_COMPARE && '・飽差'}・累積値など）を一括で取得できます。※予測値は含まれません
      </p>
    </div>
  );
}
