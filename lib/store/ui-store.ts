import { create } from "zustand";

/**
 * UI-only state — sidebar collapse, selected rows for bulk actions,
 * which modal is open. Never put server data here; that lives in React Query.
 */
interface UiState {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (v: boolean) => void;

  /** Selected row ids per table, keyed by table name (e.g. "orders"). */
  selections: Record<string, string[]>;
  setSelection: (table: string, ids: string[]) => void;
  toggleRow: (table: string, id: string) => void;
  clearSelection: (table: string) => void;

  /** Name of the currently open modal (or null). */
  openModal: string | null;
  modalPayload: unknown;
  openModalWith: (name: string, payload?: unknown) => void;
  closeModal: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarCollapsed: false,
  toggleSidebar: () =>
    set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),

  selections: {},
  setSelection: (table, ids) =>
    set((s) => ({ selections: { ...s.selections, [table]: ids } })),
  toggleRow: (table, id) =>
    set((s) => {
      const current = s.selections[table] ?? [];
      const next = current.includes(id)
        ? current.filter((x) => x !== id)
        : [...current, id];
      return { selections: { ...s.selections, [table]: next } };
    }),
  clearSelection: (table) =>
    set((s) => {
      const { [table]: _omit, ...rest } = s.selections;
      void _omit;
      return { selections: rest };
    }),

  openModal: null,
  modalPayload: undefined,
  openModalWith: (name, payload) =>
    set({ openModal: name, modalPayload: payload }),
  closeModal: () => set({ openModal: null, modalPayload: undefined }),
}));
