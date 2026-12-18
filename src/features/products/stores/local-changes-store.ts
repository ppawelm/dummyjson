import { create } from 'zustand';
import type {
    LocalChange,
    LocalChanges,
} from '@/features/products/model/local-changes';

type State = {
    changes: LocalChanges;
    saving: Record<number, true>;
    lastCreatedId: number;
    /** Goes up on every reset, so a write that settles after log-out can tell it belongs to an earlier session. */
    sessionId: number;
};

const initialState: State = {
    changes: {},
    saving: {},
    lastCreatedId: 0,
    sessionId: 0,
};

const useStore = create<State>()(() => initialState);

export const useLocalChanges = (): LocalChanges =>
    useStore((state) => state.changes);

export const useLocalChange = (id: number): LocalChange | undefined =>
    useStore((state) => state.changes[id]);

/** The ids of products with a write in progress. */
export const useSavingIds = (): Readonly<Record<number, true>> =>
    useStore((state) => state.saving);

export function getLocalChange(id: number): LocalChange | undefined {
    return useStore.getState().changes[id];
}

/** Sets the change for `id`; `null` removes it. */
export function recordChange(id: number, change: LocalChange | null): void {
    const next = { ...useStore.getState().changes };
    if (change === null) {
        delete next[id];
    } else {
        next[id] = change;
    }
    useStore.setState({ changes: next });
}

/** Returns false if a write for `id` is already in progress. */
export function startSaving(id: number): boolean {
    const { saving } = useStore.getState();
    if (saving[id] === true) {
        return false;
    }
    useStore.setState({ saving: { ...saving, [id]: true } });
    return true;
}

export function finishSaving(id: number): void {
    const next = { ...useStore.getState().saving };
    delete next[id];
    useStore.setState({ saving: next });
}

/** Ids for products created this session: -1, -2, ... */
export function takeCreatedId(): number {
    const id = useStore.getState().lastCreatedId - 1;
    useStore.setState({ lastCreatedId: id });
    return id;
}

export function getSessionId(): number {
    return useStore.getState().sessionId;
}

export function resetLocalChanges(): void {
    useStore.setState({
        ...initialState,
        sessionId: useStore.getState().sessionId + 1,
    });
}
