import './styles/global.scss';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';

import { setupInterceptors } from './api/interceptors';
import App from './App';
import { WalletContextProvider } from './providers/WalletProvider';
import { ToastProvider } from './components/ui/Toast/ToastContext';
import { LoaderProvider } from './components/ui/Loader/GlobalLoader';
import { persistor, store } from './store';

setupInterceptors();

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <Provider store={store}>
            <PersistGate
                loading={null}
                persistor={persistor}
            >
                <WalletContextProvider>
                    <ToastProvider>
                        <LoaderProvider>
                            <App />
                        </LoaderProvider>
                    </ToastProvider>
                </WalletContextProvider>
            </PersistGate>
        </Provider>
    </StrictMode>
);

