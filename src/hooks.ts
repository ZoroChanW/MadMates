import { useEffect, useRef, useState } from 'react';
import { Alert, BackHandler } from 'react-native';

/** Registers the Android hardware back button while the component is mounted. */
export function useHardwareBack(handler: () => void) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      ref.current();
      return true;
    });
    return () => sub.remove();
  }, []);
}

export function confirmLeave(onYes: () => void) {
  Alert.alert('خروج از بازی؟', 'پیشرفت این بازی از بین می‌ره.', [
    { text: 'ادامه‌ی بازی', style: 'cancel' },
    { text: 'خروج', style: 'destructive', onPress: onYes },
  ]);
}

/** Wall-clock based countdown (does not drift when the JS thread is busy). */
export function useCountdown(total: number, onEnd?: () => void) {
  const [left, setLeft] = useState(total);
  const [running, setRunning] = useState(false);
  const endAt = useRef(0);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const rem = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
      setLeft(rem);
      if (rem <= 0) {
        clearInterval(id);
        setRunning(false);
        endRef.current?.();
      }
    }, 250);
    return () => clearInterval(id);
  }, [running]);

  const start = (secs?: number) => {
    const s = secs ?? left;
    endAt.current = Date.now() + s * 1000;
    setLeft(s);
    setRunning(true);
  };
  const pause = () => setRunning(false);
  const reset = (secs: number = total) => {
    setRunning(false);
    setLeft(secs);
  };
  return { left, running, start, pause, reset };
}
