import { beforeEach, describe, expect, it, vi } from "vitest";

const cloud = vi.hoisted(() => {
  let row: { data: unknown; revision: number } | null = null;
  let user = { id: "account-a", email: "a@example.test", user_metadata: { name: "Ana" } };
  let fail = false;
  const auth = {
    getUser: vi.fn(async () => ({ data: { user }, error: null })),
    signInWithPassword: vi.fn(async () => ({ error: null })),
    signUp: vi.fn(async () => ({ data: { session: null }, error: null })),
    signOut: vi.fn(async () => ({ error: null })),
  };
  const from = vi.fn(() => {
    let update: { data: unknown; revision: number } | null = null;
    let expected: number | null = null;
    const query = {
      select: () => query,
      eq: (key: string, value: unknown) => { if (key === "revision") expected = Number(value); return query; },
      update: (value: { data: unknown; revision: number }) => { update = value; return query; },
      upsert: async (value: { data: unknown }) => { row = { data: value.data, revision: 0 }; return { error: null }; },
      single: async () => ({ data: row, error: null }),
      maybeSingle: async () => {
        if (update) {
          if (fail) return { data: null, error: { message: "offline" } };
          if (expected !== row?.revision) return { data: null, error: null };
          row = update;
          return { data: { revision: row.revision }, error: null };
        }
        return { data: row, error: null };
      },
    };
    return query;
  });
  return { auth, from, reset: () => { row = null; fail = false; user = { id: "account-a", email: "a@example.test", user_metadata: { name: "Ana" } }; }, offline: () => { fail = true; }, conflict: () => { if (row) row.revision++; }, saved: () => row };
});
vi.mock("@/integrations/supabase/client", () => ({ supabase: cloud }));

describe("Cloud account persistence", () => {
  beforeEach(() => { vi.resetModules(); cloud.reset(); vi.clearAllMocks(); });
  it("starts a real account without demo clients or appointments", async () => {
    const store = await import("@/lib/store");
    await store.hydrateStore();
    expect(store.getState().clients).toEqual([]);
    expect(store.getState().appointments).toEqual([]);
    expect(store.getState().users[0]?.email).toBe("a@example.test");
  });
  it("saves a client to Cloud and reads it back after clearing browser state", async () => {
    const store = await import("@/lib/store");
    await store.hydrateStore();
    await store.setState((s) => ({ ...s, clients: [{ id: "client-1", name: "Lucas", phone: "11912345678", club: false, cutsUsed: 0, cutsTotal: 0 }] }));
    store.clearStore();
    await store.hydrateStore();
    expect(store.getState().clients[0]?.name).toBe("Lucas");
    expect(cloud.saved()?.revision).toBe(1);
  });
  it("never reports a failed write as saved", async () => {
    const store = await import("@/lib/store");
    await store.hydrateStore(); cloud.offline();
    await expect(store.updateUser({ onboarded: true })).rejects.toThrow("Não foi possível salvar");
    expect(store.getState().users[0]?.onboarded).toBe(false);
  });
  it("rejects stale writes instead of overwriting another device", async () => {
    const store = await import("@/lib/store");
    await store.hydrateStore(); cloud.conflict();
    await expect(store.updateUser({ onboarded: true })).rejects.toThrow("outro dispositivo");
    expect(store.getState().users[0]?.onboarded).toBe(false);
  });
  it("waits for email confirmation and excludes passwords from saved account data", async () => {
    const store = await import("@/lib/store");
    const result = await store.signup({ name: "Ana", email: "a@example.test", password: "secret-test-password", whatsapp: "11912345678", mode: "solo" });
    expect(result.confirmed).toBe(false);
    expect(store.getState().sessionEmail).toBeNull();
    await store.hydrateStore();
    expect(JSON.stringify(cloud.saved())).not.toContain("password");
  });
});