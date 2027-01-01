/** 螢幕寬度是否符合某個條件（例如 '(min-width: 1024px)'），轉向或調整視窗時跟著變。 */
import { useEffect, useState } from 'react';

export function useMedia(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const onChange = () => setMatches(list.matches);
    onChange();
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

/** 寬螢幕（平板橫放與電腦）：記錄、結算分成左右兩半。和 Tailwind 的 lg 同一個寬度。 */
export const WIDE = '(min-width: 1024px)';
