import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BadgeCheck, Check, Clock, Trash2 } from 'lucide-react';
import { buildTypeMap } from '../typeConfig';
import {
  unsettledSplitRecords, calcBalance, pendingSettlement, isSettled, todayLocal,
} from '../split';
import { fmtInt, shortDate, splitMethodLabel } from '../format';
import { CARD, Chip, Empty, PageHeader, UserAvatar } from './ui';

/**
 * 結算頁，版面同罐罐帳：快速勾選 → 已勾幾筆 → 勾選清單 → 之前的結算。
 * 誰給誰與「結算」按鈕：手機是分頁列上方的深色浮動列，平板是上面的卡片，寬螢幕在右欄。
 */
export default function SettlementPage({
  records, settlements, settings, wide, onCreate, onMarkSettled, onDelete,
}) {
  const typeMap = buildTypeMap(settings.definedTypes);
  const open    = useMemo(() => unsettledSplitRecords(records, settlements), [records, settlements]);
  const pending = pendingSettlement(settlements);

  // 預設全選；記錄被結算或刪除後自動從勾選中移除
  const [selected, setSelected] = useState(() => new Set(open.map(r => r.id)));
  useEffect(() => {
    const ids = new Set(open.map(r => r.id));
    setSelected(s => new Set([...s].filter(id => ids.has(id))));
  }, [open]);

  const selectedRecords = open.filter(r => selected.has(r.id));
  const balance = calcBalance(selectedRecords, settings.definedUsers);
  const amount  = balance?.amount ?? 0;
  const splitTotal = selectedRecords.reduce((sum, r) => sum + (Number(r.cost) || 0), 0);
  const nextSeq = Math.max(0, ...settlements.map(s => s.sequenceNumber || 0)) + 1;

  const allIds   = open.map(r => r.id);
  const monthIds = open.filter(r => r.date?.startsWith(todayLocal().slice(0, 7))).map(r => r.id);
  const sameSet  = (ids) => ids.length > 0 && ids.length === selected.size && ids.every(id => selected.has(id));

  const toggle = (id) => setSelected(s => {
    const n = new Set(s);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });

  const canCreate = !pending && amount > 0;
  const hint = pending ? `第 ${pending.sequenceNumber} 次結算還沒確認付款，確認後才能再結`
    : selected.size === 0 ? '勾選要結清的記錄' : amount <= 0 ? '剛好抵銷，不用轉帳' : '';

  const create = () => {
    if (!canCreate) return;
    const msg = `${balance.debtor} 需還給 ${balance.creditor} NT$${fmtInt(amount)}（勾選 ${selectedRecords.length} 筆）。\n`
      + '收到錢之後，到「之前的結算」按確認付款。';
    if (window.confirm(`建立第 ${nextSeq} 次結算？\n\n${msg}`)) onCreate(selectedRecords);
  };

  const markSettled = (s) => {
    const msg = `確認：${s.debtorUser} 已還 ${s.creditorUser} NT$${fmtInt(s.amount)}？\n\n`
      + '確認後此筆結算將標記為已結清，不可撤銷。';
    if (window.confirm(msg)) onMarkSettled(s);
  };

  const dark = 'bg-ww-deep text-white';
  const people = (
    <>
      <UserAvatar name={balance?.debtor} size={30} solid />
      <ArrowRight size={16} className="shrink-0 text-white/70" aria-hidden />
      <UserAvatar name={balance?.creditor} size={30} solid />
    </>
  );
  const settleButton = (className) => (
    <button type="button" onClick={create} disabled={!canCreate}
      className={`min-h-11 shrink-0 rounded-ww-inner bg-white px-[18px] text-[15px] font-bold text-[#28231C] active:opacity-80 disabled:opacity-40 ${className}`}>
      結算
    </button>
  );

  // 平板與電腦：結果卡
  const resultCard = (
    <section className={`hidden rounded-ww-lg p-5 md:block ${dark}`}>
      <p className="text-[14px] text-white/70">勾選的 {selectedRecords.length} 筆，共 NT$ {fmtInt(splitTotal)}</p>
      {amount > 0 && <div className="mt-3 flex items-center gap-2.5">{people}<span className="text-[14px]">{balance.debtor}給{balance.creditor}</span></div>}
      <p className="mt-1 text-[34px] font-bold leading-tight tabular-nums">NT$ {fmtInt(amount)}</p>
      {hint && <p className="mt-1 text-[13px] text-white/70">{hint}</p>}
      {settleButton('mt-4 w-full')}
    </section>
  );

  // 手機：浮在分頁列上方
  const resultPill = (
    <div className="fixed inset-x-3 z-20 bottom-[calc(max(calc(env(safe-area-inset-bottom)-12px),10px)+74px)] md:hidden">
      <div className={`flex items-center gap-2.5 rounded-ww-card py-3 pl-4 pr-3 shadow-[0_12px_30px_rgba(33,29,23,.3)] ${dark}`}>
        {amount > 0 && people}
        <span className="min-w-0 flex-1">
          <span className={`block text-[12px] text-white/70 ${amount > 0 && !pending ? 'truncate' : ''}`}>
            {hint || `${balance.debtor}給${balance.creditor}`}
          </span>
          {amount > 0 && <span className="block truncate text-[22px] font-bold leading-tight tabular-nums">NT$ {fmtInt(amount)}</span>}
        </span>
        {settleButton('')}
      </div>
    </div>
  );

  const allOn = selected.size === open.length;
  const openList = open.length === 0 ? (
    <Empty icon={BadgeCheck} title="都結清了">目前沒有需要結算的分攤記錄。</Empty>
  ) : (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="一次勾選">
        <Chip active={sameSet(allIds)} onClick={() => setSelected(new Set(allIds))}>全部</Chip>
        <Chip active={sameSet(monthIds)} disabled={monthIds.length === 0} onClick={() => setSelected(new Set(monthIds))}>本月</Chip>
      </div>
      <div className="mt-3 flex items-center gap-3 rounded-ww-sm bg-ww-seg/70 px-4 py-2 text-[13px] tabular-nums text-ww-ink2">
        <span>已勾 <b className="font-semibold text-ww-ink">{selected.size}</b> 筆／共 {open.length} 筆</span>
        <span className="ml-auto">合計 {fmtInt(splitTotal)}</span>
        <button type="button" className="text-ww-brand" onClick={() => setSelected(new Set(allOn ? [] : allIds))}>{allOn ? '全部取消' : '全選'}</button>
      </div>
      <div className={`mt-3 overflow-hidden ${CARD} !rounded-ww-card`}>
        {open.map(r => {
          const on = selected.has(r.id);
          const t = typeMap[r.type];
          return (
            <button key={r.id} type="button" role="checkbox" aria-checked={on} onClick={() => toggle(r.id)}
              className="flex w-full items-center gap-3 border-t border-ww-line3 px-4 py-2.5 text-left first:border-t-0 active:bg-ww-seg/50">
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                on ? 'bg-ww-brand text-white' : 'border-[1.5px] border-ww-line2'}`}>
                {on && <Check size={15} strokeWidth={3} aria-hidden />}
              </span>
              <span className="w-10 shrink-0 text-center text-[14px] font-medium tabular-nums text-ww-ink2">{shortDate(r.date)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{r.vendor || t?.label || r.type}</span>
                <span className="block truncate text-[12px] text-ww-sub">
                  {[r.vendor && t?.label, r.paidBy && `${r.paidBy} 付`, splitMethodLabel(r.splitMethod)].filter(Boolean).join('・')}
                </span>
              </span>
              <span className="shrink-0 text-[15px] font-semibold tabular-nums">{fmtInt(r.cost)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  const history = settlements.length > 0 && (
    <section>
      <h2 className="px-1 pb-2 font-semibold">之前的結算</h2>
      <div className="space-y-3">
        {settlements.map(s => {
          const done = isSettled(s);
          return (
            <div key={s.id} className={`p-4 ${CARD} !rounded-ww-card`}>
              <p className="flex items-center text-[13px] text-ww-sub">
                <span className="min-w-0 flex-1">第 {s.sequenceNumber} 次・{shortDate(s.createdAt)} 結算・{s.recordIds?.length ?? 0} 筆</span>
                <button type="button" onClick={() => onDelete(s)} aria-label="刪除結算" className="-m-2 p-2 active:text-ww-danger"><Trash2 size={16} /></button>
              </p>
              <div className="mt-2 flex items-center gap-2.5">
                <UserAvatar name={s.debtorUser} size={28} />
                <ArrowRight size={14} className="text-ww-sub" aria-hidden />
                <UserAvatar name={s.creditorUser} size={28} />
                <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium ${
                  done ? 'bg-ww-greenbg text-ww-greentitle' : 'bg-ww-toll/20 text-ww-ink2'}`}>
                  {done ? <Check size={12} aria-hidden /> : <Clock size={12} aria-hidden />}{done ? '已付款' : '待確認'}
                </span>
                <span className="ml-auto text-[20px] font-bold tabular-nums">{fmtInt(s.amount)}</span>
              </div>
              {!done && (
                <button type="button" onClick={() => markSettled(s)}
                  className="mt-3 min-h-10 rounded-xl bg-ww-ink px-4 text-[14px] font-semibold text-ww-bg active:opacity-85">確認付款</button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );

  return (
    <div className={open.length > 0 ? 'pb-20 md:pb-0' : ''}>
      <PageHeader title="結算" />
      {wide ? (
        <div className="grid grid-cols-[minmax(0,1fr)_360px] items-start gap-5">
          {openList}
          <div className="space-y-5">{open.length > 0 && resultCard}{history}</div>
        </div>
      ) : (
        <div className="space-y-5">{open.length > 0 && resultCard}{openList}{history}</div>
      )}
      {open.length > 0 && resultPill}
    </div>
  );
}
