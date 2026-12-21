import { act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import type { ProductResult } from '@/features/products/hooks/use-product';
import type { Product, ProductRow } from '@/features/products/model/product';
import { render, screen } from '@/testing/render';
import { ProductLoader } from './product-loader';

const apple: Product = {
    id: 16,
    title: 'Apple',
    price: 1.99,
    category: 'groceries',
    description: '',
    images: [],
    thumbnail: '',
};
const loading: ProductResult = {
    isPending: true,
    notFound: false,
    error: null,
    refetch: () => {},
};
const failed = { ...loading, isPending: false, error: new Error('Offline') };

function renderLoader(result: ProductResult) {
    let update: (next: ProductResult) => void;

    function Page() {
        const [current, setCurrent] = useState(result);
        update = setCurrent;

        return (
            <ProductLoader
                result={current}
                productsHref="/?page=2"
                skeleton={<p>Grey blocks</p>}
            >
                {(product) => <p>Page for {product.title}</p>}
            </ProductLoader>
        );
    }
    render(<Page />);

    return (next: ProductResult) => act(() => update(next));
}

const status = () => screen.getByRole('status');
const page = () => screen.queryByText('Page for Apple');
const skeleton = () => screen.queryByText('Grey blocks');

test.each<[string, Partial<ProductResult>]>([
    ['alone', {}],
    ['with the error of a refetch', { error: new Error('Offline') }],
    ['with notFound', { notFound: true, error: new Error('Gone') }],
])('the product is shown: %s', (_, change) => {
    renderLoader({ ...loading, isPending: false, product: apple, ...change });
    expect(page()).toBeInTheDocument();
    expect(skeleton()).not.toBeInTheDocument();
    expect(status()).toBeEmptyDOMElement();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
});

test('loading is announced by the line that stays in the page', () => {
    const update = renderLoader(loading);
    const line = status();
    expect(line).toHaveTextContent('Loading product…');
    expect(skeleton()).toBeInTheDocument();
    expect(page()).not.toBeInTheDocument();

    update({ ...loading, isPending: false, product: apple });
    expect(status()).toBe(line);
    expect(line).toBeEmptyDOMElement();
    expect(page()).toBeInTheDocument();
});

test('a product that did not load can be loaded again', async () => {
    const refetch = vi.fn();
    const update = renderLoader({ ...failed, refetch });
    expect(screen.getByRole('alert')).toHaveTextContent(
        'Could not load the product' + 'Check your connection and try again.',
    );
    expect(skeleton()).not.toBeInTheDocument();
    expect(status()).toBeEmptyDOMElement();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(status()).toHaveFocus();
    expect(refetch).toHaveBeenCalledOnce();

    update(loading);
    expect(status()).toHaveFocus();
    expect(status()).toHaveTextContent('Loading product…');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('a product that does not exist links to the products', () => {
    renderLoader({ ...failed, notFound: true });
    expect(
        screen.getByRole('heading', { name: 'Product not found' }),
    ).toBeInTheDocument();
    expect(
        screen.getByText('It may have been deleted, or the address is wrong.'),
    ).toBeInTheDocument();
    expect(
        screen.getByRole('link', { name: 'Go to products' }),
    ).toHaveAttribute('href', '/?page=2');
    expect(
        screen.queryByRole('button', { name: 'Try again' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(status()).toBeEmptyDOMElement();
});

test('the page gets the product with everything its result has', () => {
    const result: ProductResult<ProductRow<Product>> = {
        ...loading,
        isPending: false,
        product: { ...apple, status: 'edited' },
    };
    render(
        <ProductLoader result={result} productsHref="/" skeleton={null}>
            {(product) => <p>{product.status}</p>}
        </ProductLoader>,
    );
    expect(screen.getByText('edited')).toBeInTheDocument();
});
