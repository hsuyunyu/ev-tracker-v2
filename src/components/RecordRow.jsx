import React from 'react';
import { hasSplit } from '../split';
import { fmtInt, shortDate, splitMethodLabel } from '../format';
import { TypeTile } from './ui';

/** 一筆記錄（首頁的最近記錄、記錄頁、分析頁共用），版面同罐罐帳的 RecordRow。detail：列出每個人分多少 */
export default function RecordRow({ record: r, type: t, onClick, detail = false, showDate = false, selected = false }) {
  const split = hasSplit(r);
  const label = t?.label ?? r.type;
  const payer = r.paidBy || r.user;
  const sub = [r.vendor && label, r.note, payer && `${payer} 付`, split && splitMethodLabel(r.splitMethod)].filter(Boolean).join('・');

  return (
    <>
      <button type="button" onClick={onClick} aria-current={selected || undefined}
        className={`flex w-full items-center gap-3 rounded-ww-sm py-2 text-left active:bg-ww-seg/60 ${
          selected ? 'bg-ww-card px-2 ring-[1.5px] ring-inset ring-ww-brand' : 'px-1'}`}>
        <TypeTile type={t} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium text-ww-ink">{r.vendor || label}</span>
          <span className="block truncate text-[12px] text-ww-sub">{sub}</span>
        </span>
        <span className="shrink-0 text-right text-[15px] font-semibold tabular-nums text-ww-ink">
          {fmtInt(r.cost)}
          {showDate && <span className="block text-[12px] font-normal text-ww-sub">{shortDate(r.date)}</span>}
        </span>
      </button>
      {detail && split && (
        <div className="mb-2 ml-[56px] mr-1 space-y-1 rounded-xl bg-ww-seg/60 px-3 py-2 text-[13px] text-ww-ink2">
          {r.splitEntries.filter(e => e.amount > 0).map(e => (
            <div key={e.id || e.user} className="flex justify-between tabular-nums">
              <span>{e.user}{e.user === r.paidBy && <span className="ml-1.5 text-[12px] text-ww-sub">代墊 {fmtInt(r.cost)}</span>}</span>
              <span>{fmtInt(e.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
