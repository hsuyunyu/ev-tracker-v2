import React from 'react';
import { Pencil } from 'lucide-react';
import { hasSplit } from '../split';
import { fmtInt, fmtNum, fullDate, splitMethodLabel } from '../format';
import { Button, Divider, Sheet, SheetNav, TypeTile, UserAvatar } from './ui';

/** 單筆費用的內容：手機放在面板裡，寬螢幕放在記錄頁右邊。 */
export function RecordDetail({ record: r, type: t, onEdit, onDelete }) {
  const label = t?.label ?? r.type;
  const card = 'rounded-ww-card bg-ww-card p-4';
  const rows = [
    ['日期', fullDate(r.date)],
    ['付款人', r.paidBy || r.user],
    r.type === 'charging' && r.kwh > 0 && ['充電度數', `${fmtNum(r.kwh)} kWh`],
    r.mileage && ['里程數', `${r.mileage} km`],
    ['備註', r.note || '—'],
  ].filter(Boolean);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3.5 px-0.5 pt-1">
        <TypeTile type={t} size={60} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[20px] font-bold text-ww-ink">{r.vendor || label}</h3>
          <p className="text-[13px] text-ww-sub">{label}</p>
        </div>
      </div>
      <p className="px-0.5 text-[40px] font-bold leading-none tracking-tight tabular-nums text-ww-ink">NT$ {fmtInt(r.cost)}</p>

      <div className={`${card} !py-1`}>
        {rows.map(([name, value], i) => (
          <React.Fragment key={name}>
            {i > 0 && <Divider />}
            <div className="flex items-center justify-between gap-4 py-3 text-[15px]">
              <span className="shrink-0 text-ww-sub">{name}</span>
              <span className="min-w-0 break-words text-right font-medium text-ww-ink">{value}</span>
            </div>
          </React.Fragment>
        ))}
      </div>

      {hasSplit(r) && (
        <div className={`${card} space-y-2.5`}>
          <h4 className="flex items-center font-semibold text-ww-ink">誰負擔多少
            <span className="ml-auto rounded-full bg-ww-greenbg px-2.5 py-0.5 text-[12px] font-medium text-ww-greentitle">
              {splitMethodLabel(r.splitMethod)}
            </span>
          </h4>
          {r.splitEntries.map(e => (
            <div key={e.id || e.user} className="flex items-center gap-2.5 text-[15px] text-ww-ink">
              <UserAvatar name={e.user} size={28} />
              <span className="min-w-0 flex-1 truncate">{e.user}</span>
              <span className="font-semibold tabular-nums">{fmtInt(e.amount)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-[1fr_2fr] gap-2.5 pt-1">
        <Button variant="danger" onClick={() => onDelete(r)}>刪除</Button>
        <Button variant="dark" onClick={() => onEdit(r)}><Pencil size={16} aria-hidden />編輯</Button>
      </div>
    </div>
  );
}

export default function RecordDetailSheet({ onClose, ...props }) {
  return (
    <Sheet onClose={onClose}>
      <SheetNav title="記錄" onClose={onClose} />
      <div className="px-5 pb-[calc(24px+env(safe-area-inset-bottom))]"><RecordDetail {...props} /></div>
    </Sheet>
  );
}
