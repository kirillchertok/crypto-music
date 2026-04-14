import './styles/global.scss';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';

import { setupInterceptors } from './api/interceptors';
import App from './App';
import { WalletContextProvider } from './providers/WalletProvider';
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
                    <App />
                </WalletContextProvider>
            </PersistGate>
        </Provider>
    </StrictMode>
);

