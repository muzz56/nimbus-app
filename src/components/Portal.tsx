import { createContext, Fragment, type ReactNode, useContext, useEffect, useId, useState } from 'react';
import { StyleSheet, View } from 'react-native';

/**
 * A tiny portal. Sheets and toasts render here, at the root of the app view, so on
 * the web they stay inside the phone frame instead of escaping to document.body
 * the way React Native's <Modal> does.
 */
type Ctx = { mount: (key: string, node: ReactNode) => void; unmount: (key: string) => void };
const PortalCtx = createContext<Ctx | null>(null);

export function PortalHost({ children }: { children: ReactNode }) {
  const [nodes, setNodes] = useState<Record<string, ReactNode>>({});
  const [api] = useState<Ctx>(() => ({
    mount: (key, node) => setNodes((n) => ({ ...n, [key]: node })),
    unmount: (key) =>
      setNodes((n) => {
        const { [key]: _gone, ...rest } = n;
        return rest;
      }),
  }));
  const entries = Object.entries(nodes);
  return (
    <PortalCtx.Provider value={api}>
      {children}
      {entries.length ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {entries.map(([k, node]) => (
            <Fragment key={k}>{node}</Fragment>
          ))}
        </View>
      ) : null}
    </PortalCtx.Provider>
  );
}

export function Portal({ children }: { children: ReactNode }) {
  const ctx = useContext(PortalCtx);
  const key = useId();
  useEffect(() => {
    ctx?.mount(key, children);
  });
  useEffect(() => () => ctx?.unmount(key), [ctx, key]);
  return null;
}
