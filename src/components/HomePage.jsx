import React, { useState } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowLeftRight, CalendarClock, ChevronRight, SquarePen } from 'lucide-react';
import { buildTypeMap, resolveTypes } from '../typeConfig';
import { normalizeDue } from '../recurring';
import { displayMileage } from '../mileage';
import { fmtInt, fmtNum, pad2, daysFromToday } from '../format';
import BrandMark from './BrandMark';
import RecordRow from './RecordRow';
import { CARD, MonthArrows, PageHeader, TypeTile } from './ui';

/**
 * 首頁，版面同罐罐帳的首頁：
 * 月份切換 → 本月支出大卡 → 支出趨勢 → 待處理（深色卡）→ 車輛 → 快速記一筆 → 最近的記錄。
 * 寬螢幕分兩欄，右欄放待處理、車輛、快速記一筆與花在哪。
 */

function greetingText(name) {
  const h = new Date().getHours();
  const g = h < 5 ? '夜深了' : h < 11 ? '早安' : h < 14 ? '午安' : h < 18 ? '下午好' : '晚安';
  return name ? `${g}，${name}` : g;
}

const sumCost = (list) => list.reduce((s, r) => s + (r.cost || 0), 0);
const dayOf = (r) => Number(String(r.date).slice(8, 10)) || 1;

export default function HomePage({
  records, vehicles, mileageLogs, dueItems, balance, settings,
  displayName, defaultVehicleId, wide,
  onOpenSettlement, onOpenRecurring, onOpenMileage,
  onQuickAdd, onOpenRecord, onSeeAllRecords,
}) {
  const [monthOffset, setMonthOffset] = useState(0);

  const now  = new Date();
  const base = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const last = new Date(base.getFullYear(), base.getMonth() - 1, 1);
  const inMonth = (d) => records.filter(r => r.date?.startsWith(`${d.getFullYear()}-${pad2(d.getMonth() + 1)}`));
  const isThisMonth = monthOffset === 0;
  const monthName = `${base.getMonth() + 1} 月`;

  const typeMap = buildTypeMap(settings.definedTypes);
  const types   = resolveTypes(settings.definedTypes);

  const monthRecords = inMonth(base);
  const lastRecords  = inMonth(last);
  const monthCost = sumCost(monthRecords);
  const monthKwh  = monthRecords.reduce((s, r) => s + (r.kwh || 0), 0);
  // 平均電價只計充電費用，避免保險等非充電支出灌水
  const chargingCost = sumCost(monthRecords.filter(r => (r.kwh || 0) > 0));
  const avgPrice = monthKwh > 0 ? chargingCost / monthKwh : 0;

  // 這個月還沒過完，只跟上個月同一天為止比
  const lastCost = sumCost(isThisMonth ? lastRecords.filter(r => dayOf(r) <= now.getDate()) : lastRecords);
  const diff = monthCost - lastCost;

  const byType = types
    .map(t => ({ type: t, total: sumCost(monthRecords.filter(r => r.type === t.id)) }))
    .filter(x => x.total > 0)
    .sort((a, b) => b.total - a.total);

  const recent = records.slice(0, wide ? 7 : 4);
  const vehicle = vehicles.find(v => v.id === defaultVehicleId) ?? vehicles[0];
  const latestMileage = displayMileage(records, mileageLogs, vehicle?.id, defaultVehicleId);
  const name = displayName || settings.definedUsers?.[0] || '';

  const arrows = (
    <MonthArrows onPrev={() => setMonthOffset(o => o - 1)} onNext={() => setMonthOffset(o => o + 1)}
      nextDisabled={monthOffset >= 0} className="justify-between md:gap-2">
      <span className="text-[14px] font-medium tabular-nums md:min-w-[88px] md:text-center">
        {base.getFullYear() === now.getFullYear() ? monthName : `${base.getFullYear()} 年 ${monthName}`}
      </span>
    </MonthArrows>
  );

  const summary = (
    <section className="rounded-ww-lg bg-ww-greenbg p-5">
      <p className="text-[14px] text-ww-greentitle">{isThisMonth ? '本月支出' : `${monthName}支出`}</p>
      <p className="mt-0.5 text-[34px] font-bold leading-tight tracking-tight tabular-nums text-ww-ink">NT$ {fmtInt(monthCost)}</p>
      <p className="text-[13px] text-ww-greentitle">
        比{isThisMonth ? '上個月同一天' : ` ${last.getMonth() + 1} 月`}{' '}
        {Math.round(diff) === 0 ? '一樣' : (
          <b className={`font-semibold tabular-nums ${diff > 0 ? 'text-ww-danger' : 'text-ww-brand'}`}>
            {diff > 0 ? '多' : '少'} NT$ {fmtInt(Math.abs(diff))}
          </b>
        )}
      </p>
      {byType.length > 0 && (
        <div className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full" role="img"
          aria-label={byType.map(x => `${x.type.label} ${fmtInt(x.total)} 元`).join('、')}>
          {byType.map(x => <span key={x.type.id} style={{ flex: `${x.total} 0 4px`, backgroundColor: x.type.color }} />)}
        </div>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <StatCell label="充電度數" value={fmtNum(monthKwh)} unit=" 度" />
        <StatCell label="平均電價" value={monthKwh > 0 ? avgPrice.toFixed(1) : '—'} unit={monthKwh > 0 ? ' 元／度' : ''} />
      </div>
    </section>
  );

  const pending = (balance || dueItems.length > 0) && (
    <section className="space-y-2.5 rounded-ww-card bg-ww-deep p-4 text-white">
      {balance && (
        <PendingRow icon={ArrowLeftRight} title={`${balance.debtor}要給${balance.creditor}`}
          value={`NT$ ${fmtInt(balance.amount)}`} action="去結算" onClick={onOpenSettlement} />
      )}
      {dueItems.length > 0 && (
        <PendingRow icon={CalendarClock} title={dueWhen(dueItems[0])}
          value={`${dueItems[0].vendor || (typeMap[dueItems[0].type]?.label ?? dueItems[0].type)} NT$ ${fmtInt(dueItems[0].cost)}`}
          more={dueItems.length - 1} action="查看" onClick={onOpenRecurring} />
      )}
    </section>
  );

  const car = vehicle && (
    <button type="button" onClick={onOpenMileage}
      className={`flex w-full items-center gap-3 p-4 text-left active:bg-ww-seg/50 ${CARD} !rounded-ww-card`}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-ww-inner bg-ww-greenbg"><BrandMark size={26} /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium">{vehicle.name || vehicle.licensePlate || '車輛'}</span>
        {vehicle.name && vehicle.licensePlate && <span className="block truncate text-[12px] text-ww-sub">{vehicle.licensePlate}</span>}
      </span>
      <span className="shrink-0 text-right">
        <span className="flex items-center justify-end gap-1.5 text-[17px] font-semibold tabular-nums">
          {latestMileage}<SquarePen size={14} className="text-ww-sub" aria-hidden />
        </span>
        <span className="block text-[12px] text-ww-sub">目前里程 km</span>
      </span>
    </button>
  );

  const quick = (
    <section className={`p-4 ${CARD}`}>
      <h2 className="font-semibold">快速記一筆</h2>
      <div className="mt-3 grid grid-cols-4 gap-y-3">
        {types.filter(t => t.id !== 'other').map(t => (
          <button key={t.id} type="button" onClick={() => onQuickAdd(t.id)}
            className="flex min-w-0 flex-col items-center gap-1.5 active:opacity-70">
            <TypeTile type={t} size={48} />
            <span className="w-full truncate text-center text-[12px] text-ww-ink2">{t.label}</span>
          </button>
        ))}
      </div>
    </section>
  );

  const latest = (
    <section className={`p-4 ${CARD}`}>
      <div className="mb-1 flex items-center justify-between">
        <h2 className="font-semibold">最近的記錄</h2>
        <button type="button" onClick={onSeeAllRecords} className="-m-2 flex items-center p-2 text-[14px] text-ww-brand">
          全部明細<ChevronRight size={16} aria-hidden />
        </button>
      </div>
      {recent.length === 0
        ? <p className="py-7 text-center text-[14px] text-ww-sub">還沒有記錄</p>
        : recent.map(r => <RecordRow key={r.id} record={r} type={typeMap[r.type]} showDate onClick={() => onOpenRecord(r)} />)}
    </section>
  );

  const where = byType.length > 0 && (
    <section className={`p-4 ${CARD}`}>
      <h2 className="font-semibold">花在哪</h2>
      <div className="mt-2 space-y-2.5">
        {byType.map(x => (
          <div key={x.type.id} className="flex items-center gap-2.5 text-[14px]">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: x.type.color }} />
            <span className="min-w-0 flex-1 truncate">{x.type.label}</span>
            <span className="text-[12px] tabular-nums text-ww-sub">{Math.round(x.total / monthCost * 100)}%</span>
            <span className="w-16 text-right font-semibold tabular-nums">{fmtInt(x.total)}</span>
          </div>
        ))}
      </div>
    </section>
  );

  const trend = <TrendCard records={monthRecords} lastRecords={lastRecords} base={base} last={last} today={isThisMonth ? now.getDate() : null} />;

  return (
    <div>
      <PageHeader title={greetingText(name)}><div className="ml-auto">{arrows}</div></PageHeader>
      <div className="pb-3 md:hidden">{arrows}</div>
      {wide ? (
        <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-5">
          <div className="space-y-5">{summary}{trend}{latest}</div>
          <div className="space-y-5">{pending}{car}{quick}{where}</div>
        </div>
      ) : (
        <div className="space-y-4">{summary}{trend}{pending}{car}{quick}{latest}</div>
      )}
    </div>
  );
}

function StatCell({ value, unit, label }) {
  return (
    <div className="rounded-ww-sm bg-ww-card/80 px-3 py-2">
      <p className="text-[12px] text-ww-sub">{label}</p>
      <p className="text-[18px] font-semibold tabular-nums text-ww-ink">
        {value}<span className="whitespace-pre text-[12px] font-normal text-ww-sub">{unit}</span>
      </p>
    </div>
  );
}

function PendingRow({ icon: Icon, title, value, more = 0, action, onClick }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-white/10"><Icon size={19} aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12px] text-white/70">{title}{more > 0 && `・還有 ${more} 項`}</span>
        <span className="block truncate text-[16px] font-semibold tabular-nums">{value}</span>
      </span>
      <button type="button" onClick={onClick}
        className="h-11 shrink-0 rounded-ww-inner bg-white px-4 text-[14px] font-semibold text-[#28231C] active:opacity-80">{action}</button>
    </div>
  );
}

/** 支出趨勢：這個月每天累計（實線）和上個月（虛線） */
function TrendCard({ records, lastRecords, base, last, today }) {
  const daysIn = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const cumulative = (list, days) => {
    const daily = Array(days + 1).fill(0);
    for (const r of list) daily[Math.min(dayOf(r), days)] += r.cost || 0;
    for (let i = 1; i <= days; i += 1) daily[i] += daily[i - 1];
    return daily;
  };
  const days = daysIn(base);
  const lastDays = daysIn(last);
  const current = cumulative(records, days);
  const before  = cumulative(lastRecords, lastDays);
  const until = today ?? days;
  const data = Array.from({ length: Math.max(days, lastDays) }, (_, i) => i + 1).map(day => ({
    day,
    current: day <= until ? current[day] : null,
    before: day <= lastDays ? before[day] : null,
  }));
  if (current[days] === 0 && before[lastDays] === 0) return null;

  const names = { current: `${base.getMonth() + 1} 月`, before: `${last.getMonth() + 1} 月` };
  const short = (v) => (v >= 10000 ? `${fmtNum(v / 10000)}萬` : fmtInt(v));
  const tick = { fontSize: 11, fill: 'rgb(var(--ww-sub))' };

  return (
    <section className={`p-4 ${CARD}`}>
      <h2 className="font-semibold">支出趨勢</h2>
      <div className="mt-3 h-[160px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 6, right: 0, left: 6, bottom: 0 }}>
            <CartesianGrid stroke="rgb(var(--ww-line))" vertical={false} />
            <XAxis dataKey="day" ticks={[1, 10, 20, days]} tickFormatter={d => `${d} 日`} tick={tick} axisLine={false} tickLine={false} />
            <YAxis orientation="right" width={42} tickCount={3} tickFormatter={short} tick={tick} axisLine={false} tickLine={false} />
            <Tooltip labelFormatter={d => `到 ${d} 日為止`} formatter={(v, key) => [`NT$ ${fmtInt(v)}`, names[key]]}
              contentStyle={{ backgroundColor: 'rgb(var(--ww-card))', border: '1px solid rgb(var(--ww-line))', borderRadius: 12, fontSize: 12 }} />
            <Line dataKey="before" stroke="rgb(var(--ww-sub))" strokeWidth={1.5} strokeDasharray="4 4" dot={false} isAnimationActive={false} />
            <Area dataKey="current" stroke="rgb(var(--ww-brand))" strokeWidth={2.5} fill="rgb(var(--ww-brand))" fillOpacity={0.1}
              dot={until === 1 ? { r: 3 } : false} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ww-sub">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-ww-brand" />{names.current}{today ? '到今天' : ''}
          <b className="font-semibold tabular-nums text-ww-ink">{fmtInt(current[until])}</b>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-4 border-t-2 border-dashed border-ww-sub" />{names.before}整月
          <b className="font-semibold tabular-nums text-ww-ink">{fmtInt(before[lastDays])}</b>
        </span>
      </div>
    </section>
  );
}

function dueWhen(item) {
  const due = normalizeDue(item.nextDue);
  if (!due) return '到期';
  const days = daysFromToday(due);
  return days < 0 ? `已逾期 ${-days} 天` : days === 0 ? '今天到期' : `${days} 天後到期`;
}
