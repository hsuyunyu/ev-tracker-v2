import React from 'react';
import { MessageCircle, Plus, Settings as SettingsIcon } from 'lucide-react';
import BrandMark from './BrandMark';
import { DarkAvatar } from './ui';

/**
 * 平板與電腦的側邊欄（做法同罐罐帳）：寬度 ≥768 取代底部的分頁列。
 * 平板（768–1279）是一條圖示列；電腦（≥1280）是完整的側邊欄。
 * 助理開著時，電腦也縮成圖示列，把空間讓給內容與對話欄。
 */
export default function SideNav({
  items, current, badges = {}, onChange, onAdd, onAssistant, assistantOpen = false, name, initial, demo,
}) {
  const tone = (active) => (active
    ? 'bg-ww-card font-semibold text-ww-ink shadow-sm' : 'text-ww-ink2 hover:bg-ww-card/60');
  const rail = (active) => `relative flex min-h-14 w-[72px] flex-col items-center justify-center gap-1 rounded-ww-sm text-[12px] transition-colors ${tone(active)}`;
  const full = (active) => `flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] transition-colors ${tone(active)}`;
  const icon = (active) => (active ? 'text-ww-brand' : '');
  const inSettings = current === 'settings';

  return (
    <nav aria-label="主要" className="hidden h-full shrink-0 flex-col border-r border-ww-line bg-ww-seg/50 md:flex">
      {/* 平板：圖示列 */}
      <div className={`flex h-full w-[88px] flex-col items-center gap-1.5 overflow-y-auto px-2 pb-5
                       pt-[max(1.5rem,env(safe-area-inset-top))] ${assistantOpen ? '' : 'xl:hidden'}`}>
        <span className="mb-3 flex flex-col items-center gap-0.5">
          <BrandMark size={40} />
          <span className="text-[11px] text-ww-sub">WattWise</span>
        </span>
        <button type="button" onClick={onAdd} aria-label="記一筆"
          className="mb-3 flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] bg-ww-brand text-white
                     shadow-[0_6px_16px_rgba(95,138,87,.28)] active:scale-95">
          <Plus size={26} aria-hidden />
        </button>
        {items.map(([id, Icon, label]) => (
          <button key={id} type="button" onClick={() => onChange(id)}
            aria-current={current === id ? 'page' : undefined} className={rail(current === id)}>
            <Icon size={22} className={icon(current === id)} aria-hidden />{label}
            {badges[id] > 0 && <span className="absolute right-3 top-2 h-2 w-2 rounded-full bg-ww-danger" aria-label={`${badges[id]} 件待處理`} />}
          </button>
        ))}
        <button type="button" onClick={onAssistant} aria-pressed={assistantOpen} className={rail(assistantOpen)}>
          <MessageCircle size={22} className={icon(assistantOpen)} aria-hidden />助理
        </button>
        <button type="button" onClick={() => onChange('settings')}
          aria-current={inSettings ? 'page' : undefined} className={`mt-auto ${rail(inSettings)}`}>
          <DarkAvatar initial={initial} size={28} fontSize={12} />設定
        </button>
      </div>

      {/* 電腦：完整的側邊欄 */}
      <div className={`hidden h-full w-60 flex-col gap-5 overflow-y-auto px-4 pb-5 pt-6 ${assistantOpen ? '' : 'xl:flex'}`}>
        <div className="flex items-center gap-3 px-2.5 py-2">
          <BrandMark size={40} />
          <span className="flex min-w-0 flex-col">
            <span className="text-[17px] font-bold">WattWise</span>
            <span className="text-[12px] text-ww-sub">{demo ? '範例帳本' : '電動車費用'}</span>
          </span>
        </div>
        <button type="button" onClick={onAdd}
          className="flex h-12 shrink-0 items-center justify-center gap-2 rounded-ww-sm bg-ww-brand text-[15px] font-semibold
                     text-white shadow-[0_6px_16px_rgba(95,138,87,.28)] active:scale-[0.98]">
          <Plus size={18} strokeWidth={2.6} aria-hidden />記一筆
        </button>
        <div className="flex flex-col gap-1">
          {items.map(([id, Icon, label]) => (
            <button key={id} type="button" onClick={() => onChange(id)}
              aria-current={current === id ? 'page' : undefined} className={full(current === id)}>
              <Icon size={20} className={icon(current === id)} aria-hidden />{label}
              {badges[id] > 0 && (
                <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-ww-danger px-1.5
                                 text-[11px] font-semibold text-white" aria-label={`${badges[id]} 件待處理`}>{badges[id]}</span>
              )}
            </button>
          ))}
          <button type="button" onClick={onAssistant} aria-pressed={assistantOpen} className={full(assistantOpen)}>
            <MessageCircle size={20} className={icon(assistantOpen)} aria-hidden />WattWise 助理
          </button>
        </div>
        <div className="mt-auto flex flex-col gap-1 border-t border-ww-line2 pt-4">
          <button type="button" onClick={() => onChange('settings')}
            aria-current={inSettings ? 'page' : undefined} className={full(inSettings)}>
            <SettingsIcon size={20} className={icon(inSettings)} aria-hidden />設定
          </button>
          <div className="flex items-center gap-2.5 px-3 py-2">
            <DarkAvatar initial={initial} size={30} fontSize={12} />
            <span className="min-w-0 truncate text-[14px]">{name}</span>
          </div>
        </div>
      </div>
    </nav>
  );
}
