import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { render, screen } from '@/testing/render';
import type { Product, ProductRow } from '../../model/product';
import { ProductCard } from './product-card';

const apple: ProductRow<Product> = {
    id: 1,
    title: 'Apple',
    description: 'Fresh and crisp apples',
    category: 'groceries',
    price: 1.99,
    images: [],
    thumbnail: '',
};

const categoryName = (slug: string) => slug;

test('the title is a level-2 heading that links to the product', () => {
    render(
        <ProductCard
            product={apple}
            categoryName={categoryName}
            onDelete={() => {}}
        />,
    );

    const heading = screen.getByRole('heading', { level: 2, name: 'Apple' });
    const link = screen.getByRole('link', { name: 'Apple' });

    expect(heading).toContainElement(link);
    expect(link).toHaveAttribute('href', '/products/1');
});

test('Edit links to the edit page and Delete calls onDelete', async () => {
    const onDelete = vi.fn();
    render(
        <ProductCard
            product={apple}
            categoryName={categoryName}
            onDelete={onDelete}
        />,
    );

    expect(screen.getByRole('link', { name: 'Edit Apple' })).toHaveAttribute(
        'href',
        '/products/1/edit',
    );
    // The title opens the product here. Only the table has a View button.
    expect(screen.queryByRole('link', { name: 'View Apple' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Delete Apple' }));
    expect(onDelete).toHaveBeenCalledWith(apple);
});

test('an edited product shows the Edited badge', () => {
    render(
        <ProductCard
            product={{ ...apple, status: 'edited' }}
            categoryName={categoryName}
            onDelete={() => {}}
        />,
    );

    expect(screen.getByText('Edited')).toBeInTheDocument();
});

test('a product with no status shows no status badge', () => {
    render(
        <ProductCard
            product={apple}
            categoryName={categoryName}
            onDelete={() => {}}
        />,
    );

    expect(screen.queryByText('New')).not.toBeInTheDocument();
    expect(screen.queryByText('Edited')).not.toBeInTheDocument();
});

test('shows the readable name of the category', () => {
    render(
        <ProductCard
            product={{ ...apple, category: 'mens-shirts' }}
            categoryName={() => 'Mens Shirts'}
            onDelete={() => {}}
        />,
    );

    expect(screen.getByText('Mens Shirts')).toBeInTheDocument();
});

test('a saving product has Edit and Delete that are disabled and do nothing', async () => {
    const onDelete = vi.fn();
    render(
        <ProductCard
            product={{ ...apple, saving: true }}
            categoryName={categoryName}
            onDelete={onDelete}
        />,
    );

    const edit = screen.getByRole('link', { name: 'Edit Apple' });
    const del = screen.getByRole('button', { name: 'Delete Apple' });
    expect(edit).toHaveAttribute('aria-disabled', 'true');
    expect(del).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(edit);
    await userEvent.click(del);
    expect(onDelete).not.toHaveBeenCalled();
});
