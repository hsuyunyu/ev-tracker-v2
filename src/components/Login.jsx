import React, { useState, useEffect } from 'react';
import { AlertTriangle, ChartPie, Users, Zap } from 'lucide-react';
import {
  signInWithGoogle, getRedirectResult, auth, isIOS, isStandalone, AUTH_HOSTS, PRIMARY_HOST,
} from '../firebase';
import BrandMark, { LeafBadge } from './BrandMark';

const FEATURES = [
  { icon: Zap, color: '#4E7BB5', title: '記錄每一筆用車花費', desc: '充電、過路費、保養、保險一次管理' },
  { icon: Users, color: '#6E9266', title: '家庭共同帳本',       desc: '多人分攤，自動算出誰該還誰多少' },
  { icon: ChartPie, color: '#8C6BA6', title: '費用分析與趨勢',     desc: '看清每月支出、電價與里程變化' },
];

/** 登入頁 —— 對應 iOS LoginView */
export default function Login({ onDemo }) {
  const [error, setError] = useState('');
  const [busy, setBusy]   = useState(false);

  // redirect 流程返回後，把失敗原因顯示出來（成功則由 onAuthStateChanged 接手）
  useEffect(() => {
    getRedirectResult(auth).catch(err => setError(err?.message || String(err)));
  }, []);

  // 手機開在非 authDomain 的網域時，Safari 會擋跨網域登入儲存 → 導致 Google 400
  const wrongHost =
    (isIOS() || isStandalone()) &&
    !AUTH_HOSTS.includes(location.hostname) &&
    location.hostname !== 'localhost';

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      if (err?.code !== 'auth/popup-closed-by-user') setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-full bg-ww-bg flex justify-center">
      <div className="w-full max-w-md flex flex-col ww-safe-top">
        <div className="flex-1 min-h-6" />

        {/* Logo + 標語 */}
        <div className="flex flex-col items-center">
          <LeafBadge className="shadow-[0_14px_20px_rgba(95,138,87,.6)] mb-6" />
          <h1 className="text-[30px] font-bold leading-tight text-ww-ink">WattWise</h1>
          <p className="mt-[9px] text-[14px] font-medium text-ww-sub text-center leading-[1.55]">
            把電動車的每一筆花費，<br />記在同一本帳上
          </p>
        </div>

        {/* 功能亮點 */}
        <div className="mx-5 mt-8 overflow-hidden rounded-ww-card bg-ww-card">
          {FEATURES.map(({ icon: Icon, color, title, desc }, i) => (
            <div key={title} className={`flex items-center gap-3 px-4 py-3 ${i > 0 ? 'border-t border-ww-line3' : ''}`}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px]" style={{ backgroundColor: color + '26', color }}>
                <Icon size={20} aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-medium text-ww-ink">{title}</span>
                <span className="block text-[12px] text-ww-sub">{desc}</span>
              </span>
            </div>
          ))}
        </div>

        <div className="flex-1 min-h-6" />

        {error && (
          <div className="px-5 pb-3 flex items-start gap-2 text-ww-danger text-[12px] break-words">
            <AlertTriangle size={14} className="shrink-0 mt-px" />
            <span className="min-w-0">{error}</span>
          </div>
        )}

        {/* 底部按鈕 */}
        <div className="px-5 pb-[calc(38px+env(safe-area-inset-bottom))] flex flex-col items-center">
          {wrongHost ? (
            <div className="w-full rounded-ww-card bg-ww-card p-4">
              <p className="text-[13px] text-ww-ink2 leading-relaxed mb-3">
                iPhone 上請改用下面這個網址登入，否則 Safari 會擋住 Google 登入。
              </p>
              <a href={`https://${PRIMARY_HOST}/`}
                className="block w-full text-center bg-[#211D17] text-white py-3.5 rounded-ww-inner
                           text-[14px] font-semibold">
                前往正確網址
              </a>
            </div>
          ) : (
            <button onClick={handleGoogle} disabled={busy}
              className="w-full flex items-center justify-center gap-3 min-h-[52px] rounded-ww-sm
                         bg-[#211D17] active:opacity-85
                         disabled:opacity-60 dark:border dark:border-ww-line2">
              <span className="w-[26px] h-[26px] rounded-[7px] bg-white flex items-center justify-center
                               text-[14px] font-extrabold text-[#4285f4]">G</span>
              <span className="text-[15px] font-semibold text-white">
                {busy ? '登入中…' : '以 Google 帳號登入'}
              </span>
            </button>
          )}

          {onDemo && (
            <button onClick={onDemo} className="mt-[13px] p-2 text-[13px] font-semibold text-ww-brand">
              ⚡ 先用 Demo 逛逛
            </button>
          )}

          <p className="mt-2.5 text-[12px] text-ww-sub text-center">
            請用與 App 相同的 Google 帳號登入，資料自動同步
          </p>
        </div>
      </div>
    </div>
  );
}

/** 載入畫面 —— 轉圈的圓環 + 上下輕晃的葉子，index.html 裡也有一份（程式下載完之前顯示） */
export function LoadingView({ text = '正在載入您的帳本…' }) {
  return (
    <div className="min-h-full h-full bg-ww-bg flex flex-col items-center justify-center">
      <div className="relative w-[100px] h-[100px] flex items-center justify-center mb-5">
        <svg className="absolute inset-0 ww-spin" viewBox="0 0 100 100" fill="none">
          <circle cx="50" cy="50" r="47.5" stroke="#6E9266" strokeOpacity="0.12" strokeWidth="5" />
          <circle cx="50" cy="50" r="47.5" stroke="#5F8A57" strokeWidth="5" strokeLinecap="round"
            strokeDasharray="68.6 298.5" transform="rotate(-90 50 50)" />
        </svg>
        <span className="ww-bob"><BrandMark size={60} /></span>
      </div>
      <div className="text-[22px] font-bold text-ww-ink">WattWise</div>
      <div className="mt-[7px] text-[13px] font-medium text-ww-sub">{text}</div>
    </div>
  );
}
