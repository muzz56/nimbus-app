/**
 * Picks the data source once per session, at startup:
 *   1. `?mock=1` in the URL (web) or Account → Data source → Offline demo: the mocks.
 *   2. Otherwise the live API, if its health check answers within 4 s.
 *   3. Otherwise the mocks, and the source badge says "Offline demo".
 * The choice doesn't flip mid-journey: a quote created on the API doesn't exist in the mocks.
 */
import { Platform } from 'react-native';
import { create } from 'zustand';

import { useApp } from '@/store/app';

import { mockSource } from './mock-source';
import { type NimbusSource, SourceError, type SourceKind } from './source';

export * from './source';

const DEFAULT_API_URL = 'https://nimbus-api-omega.vercel.app/api/graphql';
export const API_URL = process.env.EXPO_PUBLIC_NIMBUS_API_URL || DEFAULT_API_URL;
export const API_HOST = API_URL.replace(/^https?:\/\//, '').split('/')[0];

/** Why the current source was chosen; the badge's sheet explains it. */
export type SourceReason = 'live' | 'unreachable' | 'url' | 'setting';

type SourceState = {
  status: 'checking' | 'ready';
  kind: SourceKind | null;
  reason: SourceReason | null;
  checkedAt: string | null;
};

export const useDataSource = create<SourceState>(() => ({ status: 'checking', kind: null, reason: null, checkedAt: null }));

/**
 * Set when a live session can't be renewed (the refresh token failed). `reason` is the
 * server's extensions.reason, e.g. DEMO_SESSION_EXPIRED when a demo sandbox has ended.
 * The root layout listens and sends the user back to sign in.
 */
export const useSessionEnd = create<{ at: number | null; reason: string | null }>(() => ({ at: null, reason: null }));
export const markSessionEnded = (reason?: string | null) => useSessionEnd.setState({ at: Date.now(), reason: reason ?? null });

const mock = mockSource(() => useApp.getState());
let api: NimbusSource | null = null;
let current: Promise<NimbusSource> | null = null;

function waitForHydration() {
  if (useApp.persist.hasHydrated()) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const off = useApp.persist.onFinishHydration(() => {
      off();
      resolve();
    });
  });
}

/** Health returns 503 with database: false when the API can't serve data; treat that as offline. */
export async function apiIsHealthy(timeoutMs = 4000): Promise<boolean> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(API_URL.replace(/\/graphql$/, '/health'), { signal: ctrl.signal });
    if (!res.ok) return false;
    const body = (await res.json()) as { ok?: boolean; database?: boolean };
    return body.ok !== false && body.database !== false;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

const forcedByUrl = () => Platform.OS === 'web' && new URLSearchParams(globalThis.location?.search ?? '').has('mock');

/**
 * The API client (Apollo, graphql and the generated documents) is a separate chunk on the
 * web. It loads on the first API call, or once the browser is idle a few seconds after a
 * healthy check, so it never competes with the first screen or adds to start-up work.
 */
let apiModule: Promise<typeof import('./api-source')> | null = null;
const loadApi = () =>
  (apiModule ??= import('./api-source').catch((e) => {
    apiModule = null; // let a later call try again
    throw e;
  }));

function lazyApiSource(): NimbusSource {
  let real: Promise<NimbusSource> | null = null;
  const load = () =>
    (real ??= loadApi().then(
      (m) => m.apiSource(API_URL, markSessionEnded),
      () => {
        real = null;
        throw new SourceError('network', 'We couldn’t reach Nimbus. Check your connection and try again.');
      },
    ));
  const watchOrder: NimbusSource['watchOrder'] = (orderId, onUpdate, onError) => {
    let stop: (() => void) | null = null;
    let stopped = false;
    load().then((s) => {
      if (!stopped) stop = s.watchOrder(orderId, onUpdate, onError);
    }, onError);
    return () => {
      stopped = true;
      stop?.();
    };
  };
  const prefetch = () => void load().catch(() => {});
  setTimeout(() => (typeof requestIdleCallback === 'function' ? requestIdleCallback(prefetch, { timeout: 2000 }) : prefetch()), 3000);
  // Every other member is an async method: forward it once the client has loaded.
  return new Proxy({} as NimbusSource, {
    get(_, prop) {
      if (prop === 'kind') return 'api';
      if (prop === 'watchOrder') return watchOrder;
      if (typeof prop !== 'string' || prop === 'then') return undefined; // not a thenable
      return (...args: unknown[]) => load().then((s) => (s[prop as keyof NimbusSource] as (...a: unknown[]) => unknown).apply(s, args));
    },
  });
}

async function pick(): Promise<NimbusSource> {
  useDataSource.setState({ status: 'checking' });
  await waitForHydration();
  const settle = (kind: SourceKind, reason: SourceReason, source: NimbusSource) => {
    useDataSource.setState({ status: 'ready', kind, reason, checkedAt: new Date().toISOString() });
    return source;
  };
  if (forcedByUrl()) return settle('mock', 'url', mock);
  if (useApp.getState().settings.dataSource === 'mock') return settle('mock', 'setting', mock);
  if (!(await apiIsHealthy())) return settle('mock', 'unreachable', mock);
  return settle('api', 'live', (api ??= lazyApiSource()));
}

/** The session's data source. The first call runs the health check; later calls reuse the answer. */
export function getSource(): Promise<NimbusSource> {
  return (current ??= pick());
}

/** Starts the check early (root layout) so it's usually done before the first screen needs it. */
export const warmSource = () => void getSource();

/**
 * Picks again, for the "Check again" button and the Data source setting. Callers sign out
 * and clear any half-finished journey first, so nothing carries over between sources.
 */
export function repickSource(): Promise<NimbusSource> {
  current = pick();
  return current;
}
