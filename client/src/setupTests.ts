/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
import '@testing-library/jest-dom';

import { TextDecoder,TextEncoder } from 'util';

// Polyfill TextEncoder/TextDecoder for react-router-dom v7
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder as any;

// Mock redux-persist
jest.mock('redux-persist', () => {
  const actual = jest.requireActual('redux-persist');
  return {
    ...actual,
    persistReducer: (_config: any, reducer: any) => reducer,
    persistStore: () => ({
      purge: () => Promise.resolve(),
      flush: () => Promise.resolve(),
      pause: () => {},
      persist: () => {},
    }),
  };
});

// Mock redux-persist storage - create mock functions FIRST
const mockStorageGetItem = jest.fn(() => Promise.resolve(null));
const mockStorageSetItem = jest.fn(() => Promise.resolve());
const mockStorageRemoveItem = jest.fn(() => Promise.resolve());

jest.mock('redux-persist/lib/storage', () => ({
  getItem: mockStorageGetItem,
  setItem: mockStorageSetItem,
  removeItem: mockStorageRemoveItem,
}));

// Export for use in tests
export { mockStorageGetItem, mockStorageRemoveItem,mockStorageSetItem };

// Mock api/instance to avoid import.meta.env compilation error in ts-jest
jest.mock('./api/instance', () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    interceptors: {
      request: { use: jest.fn(), eject: jest.fn() },
      response: { use: jest.fn(), eject: jest.fn() },
    },
    defaults: { baseURL: '/api/v1', headers: { common: {} } },
  },
}));

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock IntersectionObserver
global.IntersectionObserver = class IntersectionObserver {
  readonly root: Element | null = null;
  readonly rootMargin: string = '';
  readonly thresholds: ReadonlyArray<number> = [];
  disconnect() { return null as unknown as void; }
  observe(_target: Element) { return null as unknown as void; }
  takeRecords(): IntersectionObserverEntry[] { return []; }
  unobserve(_target: Element) { return null as unknown as void; }
};
