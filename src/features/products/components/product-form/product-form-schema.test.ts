import { expect, test } from 'vitest';
import products from '@/testing/fixtures/products.json';
import { productFormSchema, toFormValues } from './product-form-schema';

const apple = {
    title: 'Apple',
    price: '1.99',
    category: 'groceries',
    description: 'Fresh and crisp.',
    images: [{ url: 'https://example.com/apple.webp' }],
};

/** The messages for the apple with some values changed, as `"images.0.url: Enter an image address."`. */
function messages(change: Partial<typeof apple>) {
    const result = productFormSchema.safeParse({ ...apple, ...change });
    return (
        result.error?.issues.map(
            ({ path, message }) => `${path.join('.')}: ${message}`,
        ) ?? []
    );
}

const NOT_A_NUMBER = 'Enter the price as a number, such as 5 or 9.99.';
const NOT_POSITIVE = 'The price must be more than 0.';
const TOO_PRECISE = 'Use at most 2 decimals, such as 9.99.';
const NOT_AN_ADDRESS =
    'Enter a full address that starts with https:// or http://.';

test('an empty form gets one message for each required field', () => {
    expect(productFormSchema.safeParse(toFormValues()).success).toBe(false);
    expect(messages(toFormValues())).toEqual([
        'title: Enter a title.',
        'price: Enter a price.',
        'category: Choose a category.',
        'images.0.url: Enter an image address.',
    ]);
});

test('only spaces count as empty', () => {
    expect(
        messages({ title: '  ', price: ' ', images: [{ url: '   ' }] }),
    ).toEqual([
        'title: Enter a title.',
        'price: Enter a price.',
        'images.0.url: Enter an image address.',
    ]);
});

test('spaces at the ends are cut off, and the price becomes a number', () => {
    expect(
        productFormSchema.parse({
            title: '  Apple ',
            price: ' 1.99 ',
            category: 'groceries',
            description: ' Fresh and crisp.\n',
            images: [{ url: ' https://example.com/apple.webp ' }],
        }),
    ).toEqual({
        title: 'Apple',
        price: 1.99,
        category: 'groceries',
        description: 'Fresh and crisp.',
        images: ['https://example.com/apple.webp'],
    });
});

test('the description can be empty', () => {
    expect(messages({ description: '' })).toEqual([]);
});

test.each([
    ['abc', NOT_A_NUMBER],
    ['1e3', NOT_A_NUMBER],
    ['1,99', NOT_A_NUMBER],
    ['$5', NOT_A_NUMBER],
    ['-', NOT_A_NUMBER],
    ['-abc', NOT_A_NUMBER],
    ['--3', NOT_A_NUMBER],
    ['0', NOT_POSITIVE],
    ['0.000', NOT_POSITIVE],
    ['-3', NOT_POSITIVE],
    ['-1.999', NOT_POSITIVE],
    ['1.999', TOO_PRECISE],
])('the price %j gets one message: %s', (price, message) => {
    expect(messages({ price })).toEqual([`price: ${message}`]);
});

test.each([
    ['5', 5],
    ['.5', 0.5],
    ['5.', 5],
    ['0.01', 0.01],
    ['1.10', 1.1],
])('the price %j is %d', (price, value) => {
    expect(productFormSchema.parse({ ...apple, price }).price).toBe(value);
});

test.each([
    'apple.webp',
    'example.com/apple.webp',
    'https:example.com',
    'https://',
    'ftp://example.com/apple.webp',
    'javascript:alert(1)',
    'https://example.com/red apple.webp',
])('the image %j is not a full address', (url) => {
    expect(messages({ images: [{ url }] })).toEqual([
        `images.0.url: ${NOT_AN_ADDRESS}`,
    ]);
});

test('an http address is accepted', () => {
    expect(messages({ images: [{ url: 'http://example.com/a.png' }] })).toEqual(
        [],
    );
});

test('a blank extra image is an error on its own row', () => {
    expect(messages({ images: [...apple.images, { url: '' }] })).toEqual([
        'images.1.url: Enter an image address.',
    ]);
});

test('every product of the API passes unchanged', () => {
    const values = products.map(
        ({ title, price, category, description, images }) => ({
            title,
            price,
            category,
            description,
            images,
        }),
    );
    const results = values.map((product) => {
        const result = productFormSchema.safeParse(toFormValues(product));
        // The title says which product failed.
        return (
            result.data ?? {
                title: product.title,
                problems: result.error?.issues.map(({ message }) => message),
            }
        );
    });
    expect(values).toHaveLength(194);
    expect(results).toEqual(values);
});

test('a product without images gets one empty row', () => {
    expect(
        toFormValues({
            title: 'Apple',
            price: 1.99,
            category: 'groceries',
            description: '',
            images: [],
        }).images,
    ).toEqual([{ url: '' }]);
});
