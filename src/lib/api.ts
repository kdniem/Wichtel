import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const KEY = import.meta.env.VITE_SUPABASE_KEY as string;

export const supabase = createClient(SUPABASE_URL, KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export type Member = {
  id: string;
  name: string;
  color: string;
  avatar_path: string | null;
  is_admin: boolean;
  wish_count: number;
};

export type Family = {
  id: string;
  slug: string;
  name: string;
  budget_cents: number | null;
  exchange_date: string | null;
  draw_status: 'open' | 'drawn';
  wish_visibility: 'all' | 'receiver';
  members: Member[];
};

export type Overview = {
  family: Family;
  me: Member;
  receiver: Member | null;
  reserved_count: number;
  exclusions: [string, string][] | null;
};

export type Wish = {
  id: string;
  title: string;
  price_cents: number | null;
  url: string | null;
  note: string | null;
  image_url: string | null;
  priority: number;
  reserved?: boolean;
  reserved_by_me?: boolean;
};

export type Reservation = {
  wish_id: string;
  title: string;
  price_cents: number | null;
  url: string | null;
  for_id: string;
  for_name: string;
  for_color: string;
};

const MESSAGES: Record<string, string> = {
  invalid_session: 'Deine Anmeldung ist abgelaufen. Bitte melde dich neu an.',
  not_admin: 'Das darf nur die Person, die die Familie angelegt hat.',
  invalid_pin_format: 'Die PIN muss aus genau 4 Ziffern bestehen.',
  family_not_found: 'Diese Familie gibt es nicht. Prüfe den Code.',
  already_drawn: 'Es wurde schon ausgelost.',
  family_full: 'Die Familie ist voll.',
  name_taken: 'Diesen Namen gibt es in der Familie schon.',
  member_not_found: 'Person nicht gefunden.',
  wrong_pin: 'Falsche PIN.',
  locked: 'Zu viele Versuche. Bitte warte eine Weile oder bitte die Admin, deine PIN zurückzusetzen.',
  rate_limited: 'Gerade ist viel los. Bitte versuch es in einer Stunde nochmal.',
  wish_not_found: 'Wunsch nicht gefunden.',
  wishes_hidden: 'Diese Wünsche siehst du nicht. Du siehst nur die Wünsche deiner Wichtelperson.',
  invalid_setting: 'Ungültige Einstellung.',
  too_many_wishes: 'Maximal 50 Wünsche pro Person.',
  own_wish: 'Eigene Wünsche kannst du nicht reservieren.',
  already_reserved: 'Das besorgt schon jemand anderes.',
  too_few_members: 'Zum Auslosen braucht ihr mindestens 3 Personen.',
  no_valid_draw: 'Mit diesen Ausschlüssen geht die Auslosung nicht auf. Entferne einen Ausschluss.',
  cannot_remove_self: 'Du kannst dich nicht selbst entfernen.',
  avatar_limit: 'Heute sind keine weiteren Avatare mehr möglich. Morgen wieder!',
  avatar_failed: 'Der Avatar konnte nicht erstellt werden. Versuch es mit einem anderen Foto.',
  avatar_not_configured: 'Die KI-Avatare sind noch nicht eingerichtet.',
};

export class ApiError extends Error {
  code: string;
  constructor(code: string) {
    super(MESSAGES[code] ?? 'Da ist etwas schiefgelaufen. Bitte versuch es nochmal.');
    this.code = code;
  }
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) {
    const code = Object.keys(MESSAGES).find((k) => error.message === k || error.message.startsWith(k + ' ')) ?? 'unknown';
    if (code === 'unknown') console.error(error);
    throw new ApiError(code);
  }
  if (data && typeof data === 'object' && 'error' in (data as object)) {
    throw new ApiError(String((data as { error: string }).error));
  }
  return data as T;
}

export const api = {
  createFamily: (familyName: string, memberName: string, pin: string, budgetCents: number | null, date: string | null) =>
    rpc<{ slug: string; member_id: string; token: string }>('create_family', {
      p_family_name: familyName, p_member_name: memberName, p_pin: pin,
      p_budget_cents: budgetCents, p_exchange_date: date,
    }),
  getFamilyPublic: (slug: string) => rpc<Family>('get_family_public', { p_slug: slug }),
  joinFamily: (slug: string, name: string, pin: string) =>
    rpc<{ member_id: string; token: string }>('join_family', { p_slug: slug, p_name: name, p_pin: pin }),
  login: (slug: string, memberId: string, pin: string) =>
    rpc<{ member_id: string; token: string }>('login', { p_slug: slug, p_member_id: memberId, p_pin: pin }),
  logout: (token: string) => rpc<void>('logout', { p_token: token }),
  overview: (token: string) => rpc<Overview>('get_overview', { p_token: token }),
  listWishes: (token: string, memberId: string) => rpc<Wish[]>('list_wishes', { p_token: token, p_member_id: memberId }),
  myReservations: (token: string) => rpc<Reservation[]>('list_my_reservations', { p_token: token }),
  upsertWish: (token: string, w: Partial<Wish> & { title: string }) =>
    rpc<string>('upsert_wish', {
      p_token: token, p_id: w.id ?? null, p_title: w.title, p_price_cents: w.price_cents ?? null,
      p_url: w.url ?? null, p_note: w.note ?? null, p_image_url: w.image_url ?? null, p_priority: w.priority ?? 2,
    }),
  deleteWish: (token: string, id: string) => rpc<void>('delete_wish', { p_token: token, p_id: id }),
  toggleReservation: (token: string, wishId: string) =>
    rpc<boolean>('toggle_reservation', { p_token: token, p_wish_id: wishId }),
  updateFamily: (token: string, name: string, budgetCents: number | null, date: string | null, visibility: 'all' | 'receiver') =>
    rpc<void>('update_family', { p_token: token, p_name: name, p_budget_cents: budgetCents, p_exchange_date: date, p_wish_visibility: visibility }),
  setExclusions: (token: string, pairs: [string, string][]) =>
    rpc<void>('set_exclusions', { p_token: token, p_pairs: pairs }),
  runDraw: (token: string) => rpc<{ ok: true }>('run_draw', { p_token: token }),
  resetDraw: (token: string) => rpc<void>('reset_draw', { p_token: token }),
  adminResetPin: (token: string, memberId: string, pin: string) =>
    rpc<void>('admin_reset_pin', { p_token: token, p_member_id: memberId, p_pin: pin }),
  adminRemoveMember: (token: string, memberId: string) =>
    rpc<void>('admin_remove_member', { p_token: token, p_member_id: memberId }),
  changeMyPin: (token: string, oldPin: string, newPin: string) =>
    rpc<void>('change_my_pin', { p_token: token, p_old: oldPin, p_new: newPin }),

  async generateAvatar(token: string, image: Blob): Promise<string> {
    const form = new FormData();
    form.append('image', image, 'foto.jpg');
    let res: Response;
    try {
      res = await fetch(`${SUPABASE_URL}/functions/v1/generate-avatar`, {
        method: 'POST', body: form, headers: { apikey: KEY, 'x-wichtel-token': token },
      });
    } catch {
      throw new ApiError('avatar_failed');
    }
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.avatar_path) throw new ApiError(body.error ?? 'avatar_failed');
    return body.avatar_path as string;
  },

  async linkPreview(token: string, url: string): Promise<{ title?: string; image?: string; price?: number } | null> {
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/link-preview`, {
        method: 'POST', headers: { 'content-type': 'application/json', apikey: KEY, 'x-wichtel-token': token },
        body: JSON.stringify({ url }),
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },
};

export function avatarUrl(path: string | null): string | null {
  if (!path) return null;
  return `${SUPABASE_URL}/storage/v1/object/public/avatars/${path}`;
}
