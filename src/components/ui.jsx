import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { TypeIcon } from '../typeConfig';

/**
 * 共用 UI 元件。版面、間距與圓角和罐罐帳（~/Projects/cancan 的 src/ui.jsx）對齊，顏色用 WattWise 自己的。
 */

/** 白底卡片：大圓角、沒有框線、很淡的陰影 */
export const CARD = 'rounded-ww-lg bg-ww-card shadow-[0_1px_2px_rgba(33,29,23,.06)]';

// MARK: - Sheet

const sheetStack = [];

/**
 * 鍵盤打開時，畫面上真正看得到的那一塊（visualViewport）；鍵盤收起來時是 null。
 * iPhone 的鍵盤不會讓 fixed 的東西變矮，面板底部的欄位會被蓋住，所以面板照這個縮。
 */
function useKeyboardViewport() {
  const [view, setView] = useState(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    const update = () => setView(window.innerHeight - vv.height > 80 ? { top: vv.offsetTop, height: vv.height } : null);
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    update();
    return () => { vv.removeEventListener('resize', update); vv.removeEventListener('scroll', update); };
  }, []);
  return view;
}

/** 從底部滑上來的面板，高度依內容；平板與電腦是畫面中間的視窗。 */
export function Sheet({ onClose, children }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const body = useRef(null);
  const keyboard = useKeyboardViewport();

  useEffect(() => {
    sheetStack.push(closeRef);
    // 疊了多層 sheet 時，Esc 只關最上面那一層
    const onKey = (e) => {
      if (e.key === 'Escape' && sheetStack[sheetStack.length - 1] === closeRef) closeRef.current?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      sheetStack.splice(sheetStack.indexOf(closeRef), 1);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  // 鍵盤打開、面板縮好之後，把正在打字的欄位捲到看得見的地方
  useEffect(() => {
    const field = document.activeElement;
    if (keyboard && field && body.current?.contains(field)) field.scrollIntoView({ block: 'center' });
  }, [keyboard]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6"
      style={keyboard ? { top: keyboard.top, height: keyboard.height, bottom: 'auto' } : undefined}>
      <div className="ww-sheet-backdrop absolute inset-0 bg-black/45" onClick={onClose} />
      <div
        role="dialog" aria-modal="true"
        style={keyboard ? { maxHeight: keyboard.height - 12 } : undefined}
        className="ww-sheet-panel relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-ww-sheet
                   bg-ww-bg shadow-2xl md:max-h-[88dvh] md:max-w-lg md:rounded-ww-sheet"
      >
        {/* 只能上下捲：overflow-y 設成 auto 時瀏覽器會把 x 也變成 auto，內容稍微超出就整片能左右晃，手機上很明顯 */}
        <div ref={body} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y">{children}</div>
      </div>
    </div>
  );
}

/** 面板的標題列，捲動時固定在上面：左（沒給就是 ✕）· 標題 · 右（儲存） */
export function SheetNav({ title, left, right, onClose }) {
  return (
    <div className="sticky top-0 z-10 grid grid-cols-[1fr_auto_1fr] items-center bg-ww-bg px-5 pb-2 pt-4">
      <div className="justify-self-start">
        {left ?? (
          <button type="button" onClick={onClose} aria-label="關閉" className="-m-2 p-2 text-ww-sub"><X size={22} /></button>
        )}
      </div>
      <h2 className="text-[16px] font-medium text-ww-ink">{title}</h2>
      <div className="justify-self-end">{right}</div>
    </div>
  );
}

export function NavButton({ children, onClick, strong = false, disabled = false }) {
  return (
    <button
      type="button" onClick={onClick} disabled={disabled}
      className={`py-1 text-[15px] transition-opacity ${
        disabled ? 'text-ww-faint' : strong ? 'font-semibold text-ww-brand active:opacity-60' : 'text-ww-sub active:opacity-60'
      }`}
    >
      {children}
    </button>
  );
}

/** 一般的按鈕。primary 綠底、dark 深底、soft 淡底、danger 紅字 */
export function Button({ variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'bg-ww-brand text-white active:bg-ww-brandhover disabled:bg-ww-line2 disabled:text-ww-sub',
    dark: 'bg-ww-ink text-ww-bg active:opacity-85 disabled:opacity-40',
    soft: 'bg-ww-seg text-ww-ink2 active:opacity-70 disabled:opacity-40',
    danger: 'border border-ww-danger/25 bg-ww-card text-ww-danger active:opacity-70 disabled:opacity-40',
  };
  return (
    <button type="button" {...props}
      className={`flex min-h-12 items-center justify-center gap-1.5 rounded-ww-sm px-4 text-[15px] font-semibold
                  transition-colors ${styles[variant]} ${className}`} />
  );
}

/** 選項的膠囊：選中是深底 */
export const chipClass = (active) => `inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5
  text-[14px] transition-colors ${active ? 'border-ww-ink bg-ww-ink text-ww-bg' : 'border-ww-line bg-ww-card text-ww-ink2'}`;

export function Chip({ active, className = '', ...props }) {
  return <button type="button" aria-pressed={active} {...props} className={`${chipClass(active)} disabled:opacity-40 ${className}`} />;
}

// MARK: - 卡片 / 列

export function Card({ children, className = '', padX = true }) {
  return (
    <div className={`rounded-ww-list bg-ww-card ${padX ? 'px-4' : ''} ${className}`}>
      {children}
    </div>
  );
}

export const Divider = () => <div className="h-px bg-ww-line3" />;

/** 區塊小標（設定頁、表單） */
export function SectionLabel({ children }) {
  return <div className="px-1 text-[13px] font-semibold text-ww-sub">{children}</div>;
}

export function Section({ title, children, footnote }) {
  return (
    <section className="flex flex-col gap-1.5">
      <SectionLabel>{title}</SectionLabel>
      <Card>{children}</Card>
      {footnote && <p className="px-1 pt-0.5 text-[12px] text-ww-sub">{footnote}</p>}
    </section>
  );
}

/** 清單群組：一張白卡，裡面放 TapRow */
export function Group({ title, children, footnote }) {
  return (
    <section>
      <div className="mb-1.5"><SectionLabel>{title}</SectionLabel></div>
      <div className="overflow-hidden rounded-ww-list bg-ww-card [&>*+*]:border-t [&>*+*]:border-ww-line3">{children}</div>
      {footnote && <p className="px-1 pt-1.5 text-[12px] text-ww-sub">{footnote}</p>}
    </section>
  );
}

/** 設定頁的一列：圖示方塊 + 標題 + 下面一行現在的值 + 箭頭 */
export function TapRow({ icon: Icon, label, value, valueClass = 'text-ww-sub', chevron = true, onClick }) {
  return (
    <button type="button" onClick={onClick}
      className="flex min-h-[58px] w-full items-center gap-3 px-3.5 py-2 text-left active:bg-ww-seg/50">
      <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] bg-ww-greenbg text-ww-brand">
        <Icon size={18} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium text-ww-ink">{label}</span>
        {value && <span className={`block truncate text-[12px] ${valueClass}`}>{value}</span>}
      </span>
      {chevron && <ChevronRight size={16} className="shrink-0 text-ww-faint" aria-hidden />}
    </button>
  );
}

// MARK: - 控制項

/** iOS 樣式開關 */
export function Toggle({ on, onChange, label }) {
  return (
    <button
      type="button" role="switch" aria-checked={on} aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative w-[51px] h-[31px] rounded-full shrink-0 transition-colors ${
        on ? 'bg-ww-brand' : 'bg-ww-line2'
      }`}
    >
      <span className={`absolute top-[2px] left-[2px] w-[27px] h-[27px] rounded-full bg-white
                        shadow-[0_2px_4px_rgba(0,0,0,.2)] transition-transform ${
        on ? 'translate-x-[20px]' : ''
      }`} />
    </button>
  );
}

/** 分段控制：options = [[value, label]] */
export function Segmented({ options, value, onChange, padX = 11 }) {
  return (
    <div className="inline-flex gap-[3px] rounded-xl bg-ww-seg p-[3px]">
      {options.map(([v, l]) => {
        const active = v === value;
        return (
          <button
            key={v} type="button" onClick={() => onChange(v)}
            className={`min-h-8 rounded-[9px] text-[13px] whitespace-nowrap transition-colors ${
              active ? 'bg-ww-seg2 font-semibold text-ww-ink shadow-sm' : 'text-ww-sub'
            }`}
            style={{ paddingLeft: padX, paddingRight: padX }}
          >
            {l}
          </button>
        );
      })}
    </div>
  );
}

export function StepButton({ children, onClick, size = 30 }) {
  return (
    <button
      type="button" onClick={onClick}
      className="bg-ww-seg text-ww-ink font-bold rounded-[9px] flex items-center justify-center
                 active:opacity-60 shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.56 }}
    >
      {children}
    </button>
  );
}

// MARK: - 圖示 / 頭像

/** 類型的方形小圖示：淡色底、類型色的線條圖示 */
export function TypeTile({ type, size = 40, dim = false }) {
  const color = type?.color ?? '#8C8579';
  return (
    <span
      className={`flex shrink-0 items-center justify-center ${dim ? 'bg-ww-seg text-ww-faint' : ''}`}
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.325), ...(dim ? {} : { backgroundColor: color + '26', color }) }}
    >
      <TypeIcon icon={type?.icon ?? 'doc.text.fill'} size={Math.round(size * 0.5)} />
    </span>
  );
}

// 對應 iOS UserAvatarView 的系統色盤
const AVATAR_COLORS = [
  '#007AFF', '#5856D6', '#AF52DE', '#FF2D55', '#FF3B30',
  '#FF9500', '#D4A200', '#34C759', '#30B0C7', '#32ADE6',
];

/** 使用者頭像：名稱首字，顏色由名稱決定（同一個人永遠同色）。solid：放在深色卡上時用實色底 */
export function UserAvatar({ name, size = 30, solid = false }) {
  const s = String(name ?? '').trim();
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  const color = AVATAR_COLORS[h % AVATAR_COLORS.length];
  return (
    <span
      className="rounded-full flex items-center justify-center font-semibold font-rounded shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.42, backgroundColor: solid ? color : color + '33', color: solid ? '#fff' : color }}
    >
      {s ? s.charAt(0).toUpperCase() : '?'}
    </span>
  );
}

/** 深色圓形個人頭像（首頁右上、設定頁帳號卡） */
export function DarkAvatar({ initial, size = 40, fontSize = 15 }) {
  return (
    <span
      className="rounded-full bg-[#211D17] text-white font-extrabold flex items-center justify-center shrink-0"
      style={{ width: size, height: size, fontSize }}
    >
      {initial}
    </span>
  );
}

// MARK: - 篩選 chip + 下拉選單（對應 SwiftUI Menu + FilterChip）

export function FilterChip({ label, active, icon }) {
  return (
    <span className={`${chipClass(active)} !text-[13px]`}>
      {icon}
      {label}
      <ChevronDown size={13} aria-hidden />
    </span>
  );
}

/**
 * 下拉選單。
 * @param options  [{ value, label }]
 * @param value    多選時為陣列（空陣列 = 全部）；單選時為字串（'' = 全部）
 */
export function FilterMenu({ label, allLabel, options, value, onChange, multi = false, icon, align = 'left', trigger }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const selected = multi ? value : (value ? [value] : []);
  const isAll = selected.length === 0;

  const pick = (v) => {
    if (multi) {
      onChange(selected.includes(v) ? selected.filter(x => x !== v) : [...selected, v]);
    } else {
      onChange(v);
      setOpen(false);
    }
  };

  const chipLabel = isAll ? label
    : selected.length === 1 ? (options.find(o => o.value === selected[0])?.label ?? selected[0])
    : `${label} (${selected.length})`;

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(o => !o)} className="block">
        {trigger ?? <FilterChip label={chipLabel} active={!isAll} icon={icon} />}
      </button>

      {open && (
        <div className={`absolute top-full mt-1.5 z-[45] min-w-[168px] max-h-[320px] overflow-y-auto
                         bg-ww-card border border-ww-line2 rounded-ww-sm py-1
                         shadow-[0_12px_30px_-8px_rgba(0,0,0,.28)] ${align === 'right' ? 'right-0' : 'left-0'}`}>
          {allLabel && (
            <>
              <MenuItem label={allLabel} checked={isAll}
                onClick={() => { onChange(multi ? [] : ''); if (!multi) setOpen(false); }} />
              <div className="h-px bg-ww-line3 my-1" />
            </>
          )}
          {options.map(o => (
            <MenuItem key={o.value} label={o.label} checked={selected.includes(o.value)}
              onClick={() => pick(o.value)} />
          ))}
        </div>
      )}
    </div>
  );
}

function MenuItem({ label, checked, onClick }) {
  return (
    <button type="button" onClick={onClick}
      className="w-full flex items-center gap-2 px-3.5 py-2.5 text-left text-[14px] text-ww-ink
                 hover:bg-ww-seg/60 active:bg-ww-seg">
      <span className="w-4 shrink-0 text-ww-brand">
        {checked && <Check size={15} strokeWidth={3} />}
      </span>
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
}

// MARK: - 頁首

/** 平板與電腦每一頁自己的標題列；手機的頁首在 App.jsx */
export function PageHeader({ title, children }) {
  return (
    <header className="hidden flex-wrap items-center gap-x-3 gap-y-2 pb-5 pt-[max(1.75rem,env(safe-area-inset-top))] md:flex">
      {typeof title === 'string' ? <h1 className="text-[26px] font-bold leading-tight">{title}</h1> : title}
      {children}
    </header>
  );
}

/** 有返回鍵的頁首（設定與它的子頁）。onBack 沒給時不顯示返回。wideBack：平板與電腦也要返回鍵 */
export function BackHeader({ title, onBack, wideBack = false, right }) {
  return (
    <header className="flex items-center gap-2 pb-3 pt-[max(1.25rem,calc(env(safe-area-inset-top)+0.75rem))] md:pb-5 md:pt-7">
      <button type="button" aria-label="返回" onClick={onBack}
        className={`-m-2 p-2 text-ww-sub ${wideBack ? '' : 'md:hidden'}`}>
        <ChevronLeft size={24} />
      </button>
      <h1 className="text-[18px] font-medium md:text-[26px] md:font-bold">{title}</h1>
      <div className="ml-auto">{right}</div>
    </header>
  );
}

/** 切換月份的兩顆箭頭，中間放標題 */
export function MonthArrows({ onPrev, onNext, nextDisabled = false, children, className = '' }) {
  const arrow = '-m-1 flex h-9 w-9 items-center justify-center rounded-xl text-ww-sub active:bg-ww-seg disabled:opacity-25';
  return (
    <div className={`flex items-center ${className}`}>
      <button type="button" aria-label="上個月" onClick={onPrev} className={arrow}><ChevronLeft size={20} /></button>
      {children}
      <button type="button" aria-label="下個月" onClick={onNext} disabled={nextDisabled} className={arrow}><ChevronRight size={20} /></button>
    </div>
  );
}

/** 沒有資料時的說明 */
export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-ww-greenbg text-ww-brand"><Icon size={30} aria-hidden /></span>
      <p className="font-medium text-ww-ink">{title}</p>
      {children && <div className="text-[14px] text-ww-sub">{children}</div>}
    </div>
  );
}

export const SORT_OPTIONS = [
  { value: 'date_desc',   label: '按日期降序（預設）', short: '日期降序' },
  { value: 'date_asc',    label: '按日期升序',         short: '日期升序' },
  { value: 'type',        label: '按分類',             short: '按分類' },
  { value: 'amount_desc', label: '按金額（高→低）',     short: '金額高→低' },
  { value: 'amount_asc',  label: '按金額（低→高）',     short: '金額低→高' },
];

/** 對應 iOS displayRecords / sortedFiltered 的排序 */
export function sortRecords(list, mode, typeMap) {
  const byDate = (a, b) => String(b.date || '').localeCompare(String(a.date || ''));
  const out = [...list];
  switch (mode) {
    case 'date_asc':    return out.sort((a, b) => -byDate(a, b));
    case 'type':        return out.sort((a, b) => {
      const la = typeMap[a.type]?.label ?? a.type ?? '';
      const lb = typeMap[b.type]?.label ?? b.type ?? '';
      return la === lb ? byDate(a, b) : la.localeCompare(lb);
    });
    case 'amount_desc': return out.sort((a, b) => (b.cost || 0) - (a.cost || 0));
    case 'amount_asc':  return out.sort((a, b) => (a.cost || 0) - (b.cost || 0));
    default:            return out.sort(byDate);
  }
}
