import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User as AuthUser } from "@supabase/supabase-js";
import type { Json } from "@/integrations/supabase/types";

export type Service = { id: string; name: string; minutes: number; price: number; image?: string };
export type ShopPhoto = { url: string; label?: string };
export const normalizePhoto = (p: string | ShopPhoto): ShopPhoto => (typeof p === "string" ? { url: p } : p);
export type PlanStatus = "em_dia" | "atrasado" | "limite";
export type Client = {
  id: string;
  name: string;
  phone: string;
  club: boolean;
  status?: PlanStatus;
  cutsUsed: number;
  cutsTotal: number;
  lastVisit?: string;
  notes?: string;
  planId?: string;
  renewDay?: number;
  usage?: Record<string, number>;
};
export type PlanService = { serviceId: string; limit: number | null };
export type ClubPlan = { id: string; name: string; price: number; services: PlanService[]; benefits?: string };
export const planTotal = (plan: ClubPlan) => (plan.services.some((s) => s.limit === null) ? null : plan.services.reduce((n, s) => n + (s.limit ?? 0), 0));
export const usageTotal = (usage: Record<string, number> | undefined) => Object.values(usage ?? {}).reduce((n, v) => n + v, 0);
export type Expense = { id: string; date: string; amount: number; description: string; category: string; recurring?: boolean };
export type PaymentMethod = "pix" | "credito" | "debito" | "dinheiro" | "fiado";
export type Payment = { id: string; date: string; clientId: string; amount: number; method: PaymentMethod; note?: string };
export type Goal = { month: string; amount: number };
export type Barber = { id: string; name: string; phone?: string; pixKey?: string };
export type ApptStatus = "concluido" | "confirmado" | "pix_pendente";
export type Appointment = {
  id: string;
  clientId: string;
  serviceId: string;
  barber: string;
  date: string;
  start: string;
  status: ApptStatus;
  price?: number;
};
export type User = {
  name: string;
  email: string;
  whatsapp: string;
  mode: "solo" | "team";
  onboarded: boolean;
  shop: { name: string; address: string; days: string[]; open: string; close: string; lunchStart?: string; lunchEnd?: string; photos?: ShopPhoto[] };
  pix: { type: string; key: string };
};
export type State = {
  ready: boolean;
  error: string | null;
  users: User[];
  sessionEmail: string | null;
  services: Service[];
  clients: Client[];
  appointments: Appointment[];
  expenses: Expense[];
  payments: Payment[];
  goals: Goal[];
  clubPlans: ClubPlan[];
  barbers: Barber[];
};

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const uid = () => crypto.randomUUID();
export const brl = (n: number) => `R$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const defaultServices: Service[] = [
  { id: "s1", name: "Corte", minutes: 30, price: 40 },
  { id: "s2", name: "Barba", minutes: 20, price: 25 },
  { id: "s3", name: "Corte e barba", minutes: 50, price: 60 },
  { id: "s4", name: "Sobrancelha", minutes: 10, price: 15 },
];
export const defaultClubPlans: ClubPlan[] = [
  { id: "p1", name: "Plano 4 cortes", price: 89, services: [{ serviceId: "s1", limit: 4 }], benefits: "Corte toda semana · prioridade na agenda" },
  { id: "p2", name: "Plano ilimitado", price: 129, services: [{ serviceId: "s1", limit: null }, { serviceId: "s2", limit: null }, { serviceId: "s3", limit: null }], benefits: "Cortes e barba sem limite · prioridade na agenda" },
];
const empty: State = { ready: false, error: null, users: [], sessionEmail: null, services: [], clients: [], appointments: [], expenses: [], payments: [], goals: [], clubPlans: [], barbers: [] };
let state: State = empty;
let ownerId: string | null = null;
let revision = 0;
let generation = 0;
let pending = 0;
let queue: Promise<unknown> = Promise.resolve();
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();
function publish(next: State) { state = next; listeners.forEach((l) => l()); }
function makeUser(auth: AuthUser): User {
  return {
    name: auth.user_metadata["name"] || auth.email?.split("@")[0] || "Barbeiro",
    email: auth.email || "", whatsapp: auth.user_metadata["whatsapp"] || "",
    mode: auth.user_metadata["mode"] === "team" ? "team" : "solo", onboarded: false,
    shop: { name: "", address: "", days: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"], open: "09:00", close: "19:00", lunchStart: "12:00", lunchEnd: "13:00" },
    pix: { type: "Celular", key: "" },
  };
}
function payload(s: State): Json {
  return JSON.parse(JSON.stringify({ user: s.users[0], services: s.services, clients: s.clients, appointments: s.appointments, expenses: s.expenses, payments: s.payments, goals: s.goals, clubPlans: s.clubPlans, barbers: s.barbers }));
}
export async function hydrateStore(force = false) {
  if (loading) return loading;
  // getSession reads the locally cached session (no network round trip); the auth
  // client keeps it fresh via autoRefreshToken, so we don't need to re-validate
  // with the server on every navigation.
  const { data: { session } } = await supabase.auth.getSession();
  const cachedUser = session?.user ?? null;
  if (!force && cachedUser && ownerId === cachedUser.id && state.ready) return;
  loading = (async () => {
    const epoch = generation;
    try {
      const user = cachedUser;
      if (!user) {
        ownerId = null; publish({ ...empty, ready: true }); return;
      }
      if (ownerId !== user.id) { generation++; ownerId = user.id; publish(empty); }
      const currentEpoch = generation;
      let { data: row, error: readError } = await supabase.from("recorte_workspaces").select("data, revision").eq("owner_id", user.id).maybeSingle();
      if (readError) throw readError;
      if (!row) {
        const initial: State = { ...empty, ready: true, sessionEmail: user.email || "", users: [makeUser(user)], clubPlans: defaultClubPlans };
        const { error: insertError } = await supabase.from("recorte_workspaces").upsert({ owner_id: user.id, data: payload(initial) }, { onConflict: "owner_id", ignoreDuplicates: true });
        if (insertError) throw insertError;
        const result = await supabase.from("recorte_workspaces").select("data, revision").eq("owner_id", user.id).single();
        if (result.error) throw result.error;
        row = result.data;
      }
      if (currentEpoch !== generation || pending > 0) return;
      const saved = row.data as unknown as { user?: User; services?: Service[]; clients?: Client[]; appointments?: Appointment[]; expenses?: Expense[]; payments?: Payment[]; goals?: Goal[]; clubPlans?: ClubPlan[]; barbers?: Barber[] };
      revision = row.revision;
      const savedUser = saved.user || makeUser(user);
      const next = { ...empty, ready: true, sessionEmail: user.email || "", users: [{ ...savedUser, email: user.email || "", shop: { ...savedUser.shop, photos: (savedUser.shop.photos ?? []).map(normalizePhoto) } }], services: saved.services || [], clients: saved.clients || [], appointments: saved.appointments || [], expenses: saved.expenses || [], payments: saved.payments || [], goals: saved.goals || [], clubPlans: saved.clubPlans || defaultClubPlans, barbers: saved.barbers || [] };
      publish(next);
      void syncPublicProfile(user.id, next);
    } catch {
      publish({ ...state, ready: true, error: "Não foi possível carregar seus dados. Tente novamente." });
    }
  })().finally(() => { loading = null; });
  return loading;
}
export const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "barbearia";
async function syncPublicProfile(owner: string, s: State) {
  const u = s.users[0];
  if (!u) return;
  try {
    const payload = {
      name: u.shop.name, address: u.shop.address, days: u.shop.days, open: u.shop.open, close: u.shop.close,
      services: s.services as unknown as Json, barbers: s.barbers.map((b) => b.name) as unknown as Json, photos: (u.shop.photos ?? []) as unknown as Json,
      pix_type: u.pix.type, pix_key: u.pix.key, updated_at: new Date().toISOString(),
    };
    const { data: existing, error: readError } = await supabase.from("public_profiles").select("slug").eq("owner_id", owner).maybeSingle();
    if (readError) throw readError;
    const { error: writeError } = existing
      ? await supabase.from("public_profiles").update(payload).eq("owner_id", owner)
      : await supabase.from("public_profiles").insert({ owner_id: owner, slug: `${slugify(u.shop.name || u.name)}-${owner.slice(0, 6)}`, ...payload });
    if (writeError) throw writeError;
  } catch (e) { console.error("[public_profile sync]", e); /* best-effort: must never break the main save */ }
}
export function clearStore() { generation++; ownerId = null; revision = 0; publish({ ...empty, ready: true }); }
export function setState(fn: (s: State) => State): Promise<void> {
  const owner = ownerId;
  const epoch = generation;
  pending++;
  const operation = queue.then(async () => {
    if (!owner || owner !== ownerId || epoch !== generation) throw new Error("Entre na sua conta para salvar.");
    const next = fn(state);
    const { data, error } = await supabase.from("recorte_workspaces").update({ data: payload(next), revision: revision + 1, updated_at: new Date().toISOString() }).eq("owner_id", owner).eq("revision", revision).select("revision").maybeSingle();
    if (error) throw new Error("Não foi possível salvar. Verifique sua conexão e tente novamente.");
    if (!data) throw new Error("Os dados mudaram em outro dispositivo. Atualize a página e tente novamente.");
    if (epoch !== generation) return;
    revision = data.revision;
    publish({ ...next, error: null });
    void syncPublicProfile(owner, next);
  });
  queue = operation.catch(() => {});
  return operation.finally(() => { pending--; });
}
export function getState() { return state; }
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => sel(state), () => sel(empty));
}
export function useUser() { return useStore((s) => s.users.find((u) => u.email === s.sessionEmail) ?? null); }
export function updateUser(patch: Partial<User>) { return setState((s) => ({ ...s, users: s.users.map((u) => ({ ...u, ...patch })) })); }
export async function login(email: string, password: string): Promise<string | null> {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) return error.message === "Email not confirmed" ? "Confirme seu e-mail antes de entrar." : "E-mail ou senha incorretos.";
  await hydrateStore();
  return state.error;
}
export async function signup(u: { name: string; email: string; password: string; whatsapp: string; mode: "solo" | "team" }) {
  const { data, error } = await supabase.auth.signUp({ email: u.email.trim(), password: u.password, options: { emailRedirectTo: window.location.origin, data: { name: u.name, whatsapp: u.whatsapp, mode: u.mode } } });
  if (error) return { error: error.message, confirmed: false };
  if (data.session) await hydrateStore();
  return { error: null, confirmed: Boolean(data.session) };
}
export async function logout() {
  await queue;
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error("Não foi possível sair. Tente novamente.");
  clearStore();
}
