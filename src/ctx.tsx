import { createContext, useContext } from 'react';
import type { Overview } from './lib/api';

export type Ctx = { slug: string; token: string; ov: Overview; refresh: () => Promise<void>; logout: () => void; toast: (t: string) => void };
export const SessionCtx = createContext<Ctx | null>(null);
export function useSession(): Ctx {
  const c = useContext(SessionCtx);
  if (!c) throw new Error('no session');
  return c;
}
