import { act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { useLocation } from 'react-router';
import { expect, test } from 'vitest';
import { render, screen } from '@/testing/render';
import type { Product, ProductRow } from '../../model/product';
import { ProductActions } from './product-actions';

const apple: ProductRow<Product> = {
    id: 1,
    title: 'Apple',
    description: 'Fresh and crisp apples',
    category: 'groceries',
    price: 1.99,
    images: [],
    thumbnail: '',
};
const saving: ProductRow<Product> = {
    ...apple,
    status: 'edited',
    saving: true,
};
const saved: ProductRow<Product> = { ...apple, status: 'edited' };

const address = () => screen.getByTestId('address').textContent;
const edit = () => screen.getByRole('link', { name: 'Edit Apple' });

/** Renders the buttons of a product. `update` changes the product, as the list does when a save starts or ends. */
function renderActions(first: ProductRow) {
    let setProduct: (product: ProductRow) => void;

    function Page() {
        const [product, set] = useState(first);
        setProduct = set;

        return (
            <>
                <p data-testid="address">{useLocation().pathname}</p>
                <ProductActions
                    product={product}
                    size="compact"
                    onDelete={() => {}}
                />
            </>
        );
    }
    render(<Page />);

    return (product: ProductRow) => act(() => setProduct(product));
}

test('Delete is a red outline, because it asks first', () => {
    renderActions(apple);

    expect(screen.getByRole('button', { name: 'Delete Apple' })).toHaveClass(
        'border-destructive',
        'bg-background',
        'text-destructive',
    );
});

test('focus stays on Edit when a save starts and ends', () => {
    const update = renderActions(apple);
    const link = edit();
    act(() => link.focus());

    update(saving);
    expect(link).toHaveFocus();
    expect(link).toHaveAttribute('aria-disabled', 'true');

    update(saved);
    expect(link).toHaveFocus();
    expect(link).not.toHaveAttribute('aria-disabled');
});

test('Edit opens the form only when the product is not being saved', async () => {
    const update = renderActions(saving);

    await userEvent.click(edit());
    expect(edit()).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(address()).toBe('/');

    update(saved);
    await userEvent.click(edit());
    expect(address()).toBe('/products/1/edit');
});
