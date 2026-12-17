import type { Product } from './product';

export type LocalChange =
    | { kind: 'created'; product: Product }
    | { kind: 'edited'; product: Product }
    | { kind: 'deleted' };

export type LocalChanges = Record<number, LocalChange>;

export function applyLocalChanges(
    products: Product[],
    changes: LocalChanges,
): Product[] {
    const kept = products.filter((p) => changes[p.id] === undefined);
    const added: Product[] = [];
    for (const change of Object.values(changes)) {
        if (change.kind === 'created' || change.kind === 'edited') {
            added.push(change.product);
        }
    }
    return [...kept, ...added];
}
