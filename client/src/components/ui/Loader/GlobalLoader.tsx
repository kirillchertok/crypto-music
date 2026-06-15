import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import styles from './GlobalLoader.module.scss';

interface LoaderContextValue {
    show: () => void;
    hide: () => void;
}

const LoaderContext = createContext<LoaderContextValue | null>(null);

export const useLoader = (): LoaderContextValue => {
    const ctx = useContext(LoaderContext);
    if (!ctx) throw new Error('useLoader must be used within LoaderProvider');
    return ctx;
};

export const LoaderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [visible, setVisible] = useState(false);

    const show = useCallback(() => setVisible(true), []);
    const hide = useCallback(() => setVisible(false), []);

    const value = useMemo(() => ({ show, hide }), [show, hide]);

    return (
        <LoaderContext.Provider value={value}>
            {children}
            {visible && (
                <div
                    className={styles.loaderOverlay}
                    role='status'
                    aria-live='polite'
                >
                    <div className={styles.loader} />
                </div>
            )}
        </LoaderContext.Provider>
    );
};

export default LoaderProvider;
