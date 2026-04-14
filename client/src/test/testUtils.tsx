import type { PreloadedState } from '@reduxjs/toolkit';
import type { RenderOptions } from '@testing-library/react';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { render } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { Provider } from 'react-redux';
import type { Store } from 'redux';

import type { RootState } from '../store';
import { store as appStore } from '../store';

/**
 * Creates a mock Redux store with partial state for testing.
 */
export const createMockStore = (preloadedState?: PreloadedState<RootState>): Store => {
    // Since we mock persistReducer, we can use the regular store
    const store = appStore;

    if (preloadedState) {
        // Replace the store state with preloaded state
        store.dispatch({ type: '@@TEST_INIT', payload: preloadedState });

        // Directly set state via store dispatch for testing
        // We use a workaround since Redux doesn't expose replaceState
        const getState = store.getState;
        jest.spyOn(store, 'getState').mockImplementation(() => ({
            ...getState(),
            ...preloadedState,
        }));
    }

    return store;
};

/**
 * Creates a fresh mock Redux store with initial state.
 */
export const createFreshMockStore = (preloadedState?: Partial<RootState>) => {
    const mockStore = {
        getState: jest.fn(() => ({
            auth: {
                user: null,
                tokens: null,
                isAuthenticated: false,
                isLoading: false,
                ...preloadedState?.auth,
            },
            entities: {
                users: {},
                tracks: {},
                albums: {},
                playlists: {},
                ...preloadedState?.entities,
            },
            tracks: {
                ids: [],
                entities: {},
                pagination: null,
                isLoading: false,
                error: null,
                ...(preloadedState?.tracks as any),
            },
            albums: {
                ids: [],
                entities: {},
                currentAlbum: null,
                pagination: null,
                isLoading: false,
                error: null,
                ...(preloadedState?.albums as any),
            },
            playlists: {
                ids: [],
                entities: {},
                currentPlaylist: null,
                isLoading: false,
                error: null,
                ...(preloadedState?.playlists as any),
            },
            player: {
                currentTrack: null,
                isPlaying: false,
                queue: [],
                queueIndex: -1,
                shuffle: false,
                repeat: 'none',
                volume: 0.7,
                currentTime: 0,
                duration: 0,
                listeningId: null,
                ...(preloadedState?.player as any),
            },
        })),
        dispatch: jest.fn(),
        subscribe: jest.fn(),
        replaceReducer: jest.fn(),
    };

    return mockStore;
};

interface ExtendedRenderOptions extends Omit<RenderOptions, 'queries'> {
    preloadedState?: Partial<RootState>;
    store?: Store;
}

/**
 * Renders a component with Redux Provider.
 */
export function renderWithProviders(
    ui: React.ReactElement,
    {
        preloadedState = {},
        // Use createFreshMockStore for better control
        store = createFreshMockStore(preloadedState) as unknown as Store,
        ...renderOptions
    }: ExtendedRenderOptions = {}
) {
    function Wrapper({ children }: PropsWithChildren) {
        return <Provider store={store}>{children}</Provider>;
    }

    return { store, ...render(ui, { wrapper: Wrapper, ...renderOptions }) };
}

