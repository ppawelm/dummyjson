import { describe, expect, test } from 'vitest';
import { applyLocalChanges } from './local-changes';
import type { Product } from './product';

const make = (id: number, title = `Product ${id}`): Product => ({
    id,
    title,
    description: '',
    category: 'beauty',
    price: 5,
    images: [],
    thumbnail: '',
});

describe('applyLocalChanges', () => {
    const products = [make(1), make(2), make(3)];

    test('returns the products when nothing changed', () => {
        expect(applyLocalChanges(products, {})).toEqual(products);
    });

    test('drops deleted ids', () => {
        expect(
            applyLocalChanges(products, { 2: { kind: 'deleted' } }).map(
                (p) => p.id,
            ),
        ).toEqual([1, 3]);
    });

    test('replaces an edited product once', () => {
        const edited = make(2, 'Edited');
        const result = applyLocalChanges(products, {
            2: { kind: 'edited', product: edited },
        });
        expect(result.filter((p) => p.id === 2)).toEqual([edited]);
        expect(result).toHaveLength(3);
    });

    test('appends created products', () => {
        const created = make(-1, 'New');
        expect(
            applyLocalChanges(products, {
                [-1]: { kind: 'created', product: created },
            }),
        ).toEqual([...products, created]);
    });

    test('appends an edited product missing from the products', () => {
        const edited = make(99, 'Elsewhere');
        expect(
            applyLocalChanges(products, {
                99: { kind: 'edited', product: edited },
            }),
        ).toEqual([...products, edited]);
    });
});
