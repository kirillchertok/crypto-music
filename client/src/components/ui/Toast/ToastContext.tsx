import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import styles from './Toast.module.scss';

type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
    id: string;
    type: ToastType;
    message: string;
}

interface ToastContextValue {
    showToast: (type: ToastType, message: string, timeout?: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const useToast = (): ToastContextValue => {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useToast must be used within ToastProvider');
    return ctx;
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [toasts, setToasts] = useState<ToastItem[]>([]);

    const showToast = useCallback((type: ToastType, message: string, timeout = 4000) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
        const toast: ToastItem = { id, type, message };
        setToasts(t => [toast, ...t]);
        setTimeout(() => {
            setToasts(t => t.filter(x => x.id !== id));
        }, timeout);
    }, []);

    const value = useMemo(() => ({ showToast }), [showToast]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div
                className={styles.toastContainer}
                aria-live='polite'
            >
                {toasts.map(t => (
                    <div
                        key={t.id}
                        className={`${styles.toast} ${styles[`toast--${t.type}`]}`}
                    >
                        <div className={styles.toast__message}>{t.message}</div>
                        <button
                            type='button'
                            className={styles.toast__close}
                            onClick={() => setToasts(s => s.filter(x => x.id !== t.id))}
                        >
                            ✕
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
};

export default ToastProvider;
