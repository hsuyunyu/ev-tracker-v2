import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Receipt, Search, X } from 'lucide-react';
import { buildTypeMap, resolveTypes } from '../typeConfig';
import { fmtInt, pad2, longDateWeekday } from '../format';
import MonthCalendar, { prevMonth, nextMonth } from './MonthCalendar';
import { RecordDetail } from './RecordDetailSheet';
import RecordRow from './RecordRow';
import {
  Chip, Empty, FilterMenu, MonthArrows, PageHeader, Segmented, SORT_OPTIONS, sortRecords,
} from './ui';

/**
 * 明細頁，版面同罐罐帳：搜尋＋清單／月曆＋排序 → 篩選 → 黏頂的月份列 → 依日期分組的記錄。
 * 寬螢幕左邊是清單、右邊是單筆內容。
 */
export default function RecordsPage({
  records, vehicles, settings,
  calYear, calMonth, selectedDay, onSelectDay, onChangeMonth,
  wide, openId, onOpenRecord, onEdit, onDelete,
}) {
  const [view, setView]                   = useState('list');   // 'list' | 'calendar'
  const [filterTypes, setFilterTypes]     = useState([]);
  const [filterUsers, setFilterUsers]     = useState([]);
  const [filterVehicle, setFilterVehicle] = useState('');
  const [search, setSearch]               = useState('');
  const [sortMode, setSortMode]           = useState('date_desc');
  const [showSplit, setShowSplit]         = useState(false);

  const types   = resolveTypes(settings.definedTypes);
  const typeMap = buildTypeMap(settings.definedTypes);
  const members = settings.definedUsers;
  const monthStr = `${calYear}-${pad2(calMonth)}`;

  const extraFiltering =
    filterTypes.length > 0 || filterUsers.length > 0 || !!filterVehicle || !!selectedDay || !!search;

  const clearFilters = () => {
    setFilterTypes([]); setFilterUsers([]); setFilterVehicle(''); setSearch(''); onSelectDay('');
  };

  // 類型 / 成員 / 車輛篩選（成員：主要支出人 OR 金額 > 0 的分攤參與者）
  const matchesChips = (r) => {
    if (filterTypes.length && !filterTypes.includes(r.type)) return false;
    if (filterVehicle && r.vehicleId !== filterVehicle) return false;
    if (filterUsers.length) {
      const main  = filterUsers.includes(r.user);
      const split = (r.splitEntries || []).some(e => filterUsers.includes(e.user) && e.amount > 0);
      if (!main && !split) return false;
    }
    return true;
  };

  // 月曆上的小計套用 chips 篩選，但不受選定日與搜尋影響
  const calendarRecords = useMemo(
    () => records.filter(matchesChips),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [records, filterTypes, filterUsers, filterVehicle]
  );

  const display = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = calendarRecords.filter(r => {
      if (!r.date?.startsWith(monthStr)) return false;
      if (selectedDay && !r.date.startsWith(selectedDay)) return false;
      if (q) {
        const hit = (r.vendor || '').toLowerCase().includes(q)
          || (r.note || '').toLowerCase().includes(q)
          || String(Math.trunc(r.cost || 0)).includes(q);
        if (!hit) return false;
      }
      return true;
    });
    return sortRecords(filtered, sortMode, typeMap);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calendarRecords, monthStr, selectedDay, search, sortMode]);

  // 依日期排序時按天分組，其他排序直接列出（日期寫在金額下面）
  const byDay = sortMode.startsWith('date');
  const days = [];
  if (byDay) {
    for (const r of display) {
      const day = String(r.date).slice(0, 10);
      if (days.at(-1)?.day !== day) days.push({ day, list: [] });
      days.at(-1).list.push(r);
    }
  }
  const total = display.reduce((s, r) => s + (r.cost || 0), 0);
  const isThisYear = calYear === new Date().getFullYear();

  // 寬螢幕右邊顯示的那一筆：點過的，沒點過就是清單第一筆
  const shown = wide ? (display.find(r => r.id === openId) ?? display[0]) : null;
  const row = (r) => (
    <RecordRow key={r.id} record={r} type={typeMap[r.type]} detail={showSplit} showDate={!byDay}
      selected={shown?.id === r.id} onClick={() => onOpenRecord(r)} />
  );
  const pad = wide ? 'px-5' : '';

  const list = (
    <div className={wide ? 'h-full w-[420px] shrink-0 overflow-y-auto border-r border-ww-line pb-10' : ''}>
      <div className={pad}>
        <PageHeader title="明細" />
        <div className="flex items-center gap-2">
          <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-ww-sm bg-ww-card px-3">
            <Search size={17} className="shrink-0 text-ww-sub" aria-hidden />
            <input
              type="search" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="搜尋商家、備註" aria-label="搜尋商家、備註或金額" enterKeyHint="search"
              className="min-w-0 flex-1 bg-transparent text-[15px] text-ww-ink outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} aria-label="清除搜尋" className="-m-1 p-1 text-ww-sub"><X size={16} /></button>
            )}
          </label>
          <Segmented options={[['list', '清單'], ['calendar', '月曆']]} value={view}
            onChange={v => { setView(v); if (v === 'list') onSelectDay(''); }} />
          <FilterMenu
            align="right" options={SORT_OPTIONS} value={sortMode} onChange={setSortMode}
            trigger={
              <span aria-label="排序" className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                sortMode === 'date_desc' ? 'bg-ww-seg text-ww-ink2' : 'bg-ww-ink text-ww-bg'}`}>
                <ArrowUpDown size={17} aria-hidden />
              </span>
            }
          />
        </div>

        {/* 篩選：換行排列，下拉選單才不會被橫向捲動的框切掉 */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Chip active={!extraFiltering} onClick={clearFilters} className="!text-[13px]">全部</Chip>
          <FilterMenu
            label="類型" allLabel="全部類型" multi
            options={types.map(t => ({ value: t.id, label: t.label }))}
            value={filterTypes} onChange={setFilterTypes}
          />
          <FilterMenu
            label="成員" allLabel="全部成員" multi
            options={members.map(u => ({ value: u, label: u }))}
            value={filterUsers} onChange={setFilterUsers}
          />
          {vehicles.length > 1 && (
            <FilterMenu
              label="車輛" allLabel="全部車輛"
              options={vehicles.map(v => ({ value: v.id, label: v.name || v.licensePlate }))}
              value={filterVehicle} onChange={setFilterVehicle}
            />
          )}
          <Chip active={showSplit} onClick={() => setShowSplit(v => !v)} className="!text-[13px]">分攤細節</Chip>
        </div>
      </div>

      {/* 月份列：捲動時黏在上面 */}
      <div className={`sticky top-0 z-10 mt-3 flex items-center justify-between border-b border-ww-line bg-ww-bg py-2 ${wide ? 'px-5' : '-mx-5 px-5 md:mx-0 md:px-0'}`}>
        <MonthArrows className="gap-1.5"
          onPrev={() => onChangeMonth(...prevMonth(calYear, calMonth))}
          onNext={() => onChangeMonth(...nextMonth(calYear, calMonth))}>
          <span className="text-[16px] font-semibold tabular-nums">{!isThisYear && `${calYear} 年 `}{calMonth} 月</span>
        </MonthArrows>
        <span className="text-[13px] tabular-nums text-ww-sub">{display.length} 筆・共 {fmtInt(total)}</span>
      </div>

      <div className={pad}>
        {view === 'calendar' && (
          <div className="mt-3">
            <MonthCalendar
              records={calendarRecords} year={calYear} month={calMonth}
              selectedDate={selectedDay} onSelectDate={onSelectDay} onChangeMonth={onChangeMonth}
            />
          </div>
        )}

        {display.length === 0 ? (
          <Empty icon={extraFiltering ? Search : Receipt} title={extraFiltering ? '找不到符合的記錄' : '這個月還沒有記錄'}>
            {extraFiltering && <button type="button" onClick={clearFilters} className="text-ww-brand">清除篩選</button>}
          </Empty>
        ) : byDay ? days.map(({ day, list: items }) => (
          <section key={day} className="pt-3">
            <div className="flex items-baseline justify-between px-1 pb-0.5 text-[13px]">
              <h2 className="font-semibold">{longDateWeekday(day)}</h2>
              <span className="tabular-nums text-ww-sub">{fmtInt(items.reduce((s, r) => s + (r.cost || 0), 0))}</span>
            </div>
            {items.map(row)}
          </section>
        )) : <div className="pt-2">{display.map(row)}</div>}
      </div>
    </div>
  );

  if (!wide) return list;
  return (
    <div className="flex h-full">
      {list}
      <div className="min-w-0 flex-1 overflow-y-auto px-8 pb-10 pt-7">
        {shown && (
          <div className="mx-auto max-w-lg">
            <RecordDetail record={shown} type={typeMap[shown.type]} onEdit={onEdit} onDelete={onDelete} />
          </div>
        )}
      </div>
    </div>
  );
}
