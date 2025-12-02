import { create } from "zustand";

/**
 * Example Zustand Store Pattern
 *
 * This demonstrates the recommended store structure:
 * 1. Separate State interface from Actions interface
 * 2. Combine them in a Store interface with actions nested
 * 3. Define initial state separately for easy reset
 * 4. Export selector hooks for actions
 *
 * Usage:
 *   // Access state
 *   const items = useExampleStore((state) => state.items);
 *   const selectedId = useExampleStore((state) => state.selectedItemId);
 *
 *   // Access actions
 *   const actions = useExampleActions();
 *   actions.addItem({ id: "1", name: "Item" });
 */

// Types
interface Item {
  id: string;
  name: string;
  description?: string;
}

// State shape (data only)
interface ExampleState {
  items: Item[];
  selectedItemId: string | null;
  isLoading: boolean;
}

// Actions (functions only)
interface ExampleActions {
  setItems: (items: Item[]) => void;
  addItem: (item: Item) => void;
  updateItem: (id: string, updates: Partial<Item>) => void;
  deleteItem: (id: string) => void;
  selectItem: (id: string | null) => void;
  setLoading: (isLoading: boolean) => void;
  reset: () => void;
}

// Combined store interface
interface ExampleStore extends ExampleState {
  actions: ExampleActions;
}

// Initial state (useful for reset)
const initialState: ExampleState = {
  items: [],
  selectedItemId: null,
  isLoading: false,
};

/**
 * Example Zustand store
 *
 * Actions are nested under `actions` to:
 * 1. Keep state access clean: useStore(s => s.items)
 * 2. Prevent unnecessary re-renders from action references
 * 3. Group all mutations in one place
 */
export const useExampleStore = create<ExampleStore>()((set) => ({
  ...initialState,

  actions: {
    setItems: (items) => set({ items }),

    addItem: (item) =>
      set((state) => ({
        items: [...state.items, item],
        selectedItemId: item.id,
      })),

    updateItem: (id, updates) =>
      set((state) => ({
        items: state.items.map((item) =>
          item.id === id ? { ...item, ...updates } : item
        ),
      })),

    deleteItem: (id) =>
      set((state) => ({
        items: state.items.filter((item) => item.id !== id),
        // Clear selection if deleted item was selected
        selectedItemId:
          state.selectedItemId === id ? null : state.selectedItemId,
      })),

    selectItem: (id) => set({ selectedItemId: id }),

    setLoading: (isLoading) => set({ isLoading }),

    reset: () => set(initialState),
  },
}));

/**
 * Selector hook for actions
 *
 * Use this to get actions without causing re-renders:
 *   const { addItem, deleteItem } = useExampleActions();
 */
export const useExampleActions = () =>
  useExampleStore((state) => state.actions);

/**
 * Selector hook for selected item
 *
 * Derived state example - computes value from store state
 */
export const useSelectedItem = () =>
  useExampleStore((state) =>
    state.items.find((item) => item.id === state.selectedItemId)
  );
