'use client';

import { useEffect, useState } from 'react';
import { CheckCircleIcon } from './icons.tsx';

export type ToastTone = 'success' | 'info' | 'error';

interface ToastItem {
  readonly id: number;
  readonly message: string;
  readonly tone: ToastTone;
}

type Listener = (toast: ToastItem) => void;

const listeners = new Set<Listener>();
let nextToastId = 1;

export function showToast(message: string, tone: ToastTone = 'success') {
  const item: ToastItem = { id: nextToastId++, message, tone };
  for (const listener of listeners) listener(item);
}

export function ToastViewport() {
  const [toasts, setToasts] = useState<readonly ToastItem[]>([]);

  useEffect(() => {
    const onToast: Listener = (toast) => {
      setToasts((current) => [...current.slice(-2), toast]);
      window.setTimeout(() => {
        setToasts((current) => current.filter((item) => item.id !== toast.id));
      }, 3600);
    };
    listeners.add(onToast);
    return () => {
      listeners.delete(onToast);
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="toast-viewport" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.tone}`} role="status">
          <CheckCircleIcon size={16} />
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
