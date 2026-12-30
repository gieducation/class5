import {useCallback, useEffect, useState} from 'react';

export const AUTO_READ_KEY = 'dmb_auto_read_v1';
const AUTO_READ_EVENT = 'dmb-auto-read-change';

export function getAutoRead(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(AUTO_READ_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setAutoRead(next: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTO_READ_KEY, String(next));
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent<boolean>(AUTO_READ_EVENT, {detail: next}));
}

export function useAutoRead(): [boolean, (next: boolean) => void] {
  const [enabled, setEnabled] = useState<boolean>(getAutoRead);

  useEffect(() => {
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<boolean>).detail;
      setEnabled(typeof detail === 'boolean' ? detail : getAutoRead());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === AUTO_READ_KEY) {
        setEnabled(e.newValue === 'true');
      }
    };
    window.addEventListener(AUTO_READ_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(AUTO_READ_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const update = useCallback((next: boolean) => {
    setEnabled(next);
    setAutoRead(next);
  }, []);

  return [enabled, update];
}
