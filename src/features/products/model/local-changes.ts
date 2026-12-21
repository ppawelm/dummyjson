import type { Product, ProductSummary } from './product';

export type LocalChange =
    | { kind: 'created'; product: Product }
    | { kind: 'edited'; product: Product }
    | { kind: 'deleted' };

export type LocalChanges = Record<number, LocalChange>;

export function applyLocalChanges(
    products: ProductSummary[],
    changes: LocalChanges,
): ProductSummary[] {
    const kept = products.filter((p) => changes[p.id] === undefined);
    const added: ProductSummary[] = [];
    for (const change of Object.values(changes)) {
        if (change.kind === 'created' || change.kind === 'edited') {
            added.push(change.product);
        }
    }
    return [...kept, ...added];
}
