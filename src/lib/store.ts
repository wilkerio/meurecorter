import { useSyncExternalStore } from "react";

export type Service = { id: string; name: string; minutes: number; price: number };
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
};
export type ApptStatus = "concluido" | "confirmado" | "pix_pendente";
export type Appointment = {
  id: string;
  clientId: string;
  serviceId: string;
  barber: string;
  date: string;
  start: string;
  status: ApptStatus;
};
export type User = {
  name: string;
  email: string;
  password: string;
  whatsapp: string;
  mode: "solo" | "team";
  onboarded: boolean;
  shop: { name: string; address: string; days: string[]; open: string; close: string };
  pix: { type: string; key: string };
};
export type State = {
  users: User[];
  sessionEmail: string | null;
  services: Service[];
  clients: Client[];
  appointments: Appointment[];
};

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const uid = () => Math.random().toString(36).slice(2, 10);
export const brl = (n: number) => `R$ ${n.toLocaleString("pt-BR")}`;

function seed(): State {
  const t = todayISO();
  return {
    users: [
      {
        name: "Rafael",
        email: "rafael@recorte.com",
        password: "12345678",
        whatsapp: "(11) 99999-0000",
        mode: "team",
        onboarded: true,
        shop: { name: "Barbearia do Rafael", address: "Rua Augusta, 100", days: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"], open: "09:00", close: "19:00" },
        pix: { type: "Celular", key: "(11) 99999-0000" },
      },
    ],
    sessionEmail: null,
    services: [
      { id: "s1", name: "Corte", minutes: 30, price: 40 },
      { id: "s2", name: "Barba", minutes: 20, price: 25 },
      { id: "s3", name: "Corte e barba", minutes: 50, price: 60 },
      { id: "s4", name: "Sobrancelha", minutes: 10, price: 15 },
    ],
    clients: [
      { id: "c1", name: "Lucas", phone: "(11) 98888-1111", club: true, status: "em_dia", cutsUsed: 2, cutsTotal: 4, lastVisit: "13/10", notes: "Degradê baixo, barba aparada" },
      { id: "c2", name: "Marcos", phone: "(11) 98888-2222", club: true, status: "atrasado", cutsUsed: 1, cutsTotal: 4, lastVisit: "02/10" },
      { id: "c3", name: "Pedro", phone: "(11) 98888-3333", club: true, status: "limite", cutsUsed: 4, cutsTotal: 4, lastVisit: "Hoje" },
      { id: "c4", name: "Ana", phone: "(11) 98888-4444", club: true, status: "em_dia", cutsUsed: 1, cutsTotal: 4, lastVisit: "17/10" },
      { id: "c5", name: "Davi", phone: "(11) 98888-5555", club: false, cutsUsed: 0, cutsTotal: 0, lastVisit: "Hoje" },
      { id: "c6", name: "Bruno", phone: "(11) 98888-6666", club: false, cutsUsed: 0, cutsTotal: 0, lastVisit: "06/10" },
      { id: "c7", name: "Thiago", phone: "(11) 98888-7777", club: true, status: "em_dia", cutsUsed: 3, cutsTotal: 4, lastVisit: "15/10" },
    ],
    appointments: [
      { id: "a1", clientId: "c5", serviceId: "s1", barber: "João", date: t, start: "09:00", status: "concluido" },
      { id: "a2", clientId: "c4", serviceId: "s2", barber: "Bia", date: t, start: "10:00", status: "concluido" },
      { id: "a3", clientId: "c3", serviceId: "s3", barber: "João", date: t, start: "11:00", status: "concluido" },
      { id: "a4", clientId: "c1", serviceId: "s1", barber: "João", date: t, start: "14:30", status: "confirmado" },
      { id: "a5", clientId: "c2", serviceId: "s2", barber: "Bia", date: t, start: "15:30", status: "pix_pendente" },
      { id: "a6", clientId: "c6", serviceId: "s1", barber: "João", date: t, start: "16:30", status: "confirmado" },
    ],
  };
}

const KEY = "recorte-state-v1";
let state: State = seed();
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = JSON.parse(raw);
  } catch {}
}

export function setState(fn: (s: State) => State) {
  load();
  state = fn(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  listeners.forEach((l) => l());
}
export function getState() { load(); return state; }

const serverSnap = seed();
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => sel(getState()),
    () => sel(serverSnap),
  );
}

export function useUser() {
  return useStore((s) => s.users.find((u) => u.email === s.sessionEmail) ?? null);
}

export function updateUser(patch: Partial<User>) {
  setState((s) => ({ ...s, users: s.users.map((u) => (u.email === s.sessionEmail ? { ...u, ...patch } : u)) }));
}

export function login(email: string, password: string): string | null {
  const u = getState().users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
  if (!u || u.password !== password) return "E-mail ou senha incorretos.";
  setState((s) => ({ ...s, sessionEmail: u.email }));
  return null;
}
export function signup(u: Omit<User, "onboarded" | "shop" | "pix">): string | null {
  if (getState().users.some((x) => x.email.toLowerCase() === u.email.toLowerCase())) return "Este e-mail já tem conta.";
  setState((s) => ({
    ...s,
    sessionEmail: u.email,
    users: [...s.users, { ...u, onboarded: false, shop: { name: "", address: "", days: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"], open: "09:00", close: "19:00" }, pix: { type: "Celular", key: "" } }],
  }));
  return null;
}
export function logout() { setState((s) => ({ ...s, sessionEmail: null })); }
