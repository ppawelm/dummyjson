import { within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { expect, test, vi } from 'vitest';
import { render, screen } from '@/testing/render';
import { setViewport } from '@/testing/viewport';
import type { Product, ProductRow } from '../../model/product';
import { ProductTable } from './product-table';

const apple: ProductRow<Product> = {
    id: 1,
    title: 'Apple',
    description: 'Fresh and crisp apples',
    category: 'groceries',
    price: 1.99,
    images: [],
    thumbnail: '',
};

function renderTable(props: Partial<ComponentProps<typeof ProductTable>> = {}) {
    return render(
        <ProductTable
            rows={[apple]}
            categoryName={(slug) => slug}
            sort="price-asc"
            onSortChange={() => {}}
            onDelete={() => {}}
            {...props}
        />,
    );
}

const heading = (name: string) => screen.getByRole('columnheader', { name });

test('the title and View link to the product, and Edit to the edit page', () => {
    renderTable();

    expect(screen.getByRole('link', { name: 'Apple' })).toHaveAttribute(
        'href',
        '/products/1',
    );
    expect(screen.getByRole('link', { name: 'View Apple' })).toHaveAttribute(
        'href',
        '/products/1',
    );
    expect(screen.getByRole('link', { name: 'Edit Apple' })).toHaveAttribute(
        'href',
        '/products/1/edit',
    );
    expect(screen.getAllByRole('cell')).toHaveLength(5);
});

test('an edited product shows the Edited badge', () => {
    renderTable({ rows: [{ ...apple, status: 'edited' }] });

    expect(screen.getByText('Edited')).toBeInTheDocument();
});

test('a product with no status shows no status badge', () => {
    renderTable();

    expect(screen.queryByText('New')).not.toBeInTheDocument();
    expect(screen.queryByText('Edited')).not.toBeInTheDocument();
});

test('Delete calls onDelete with the product', async () => {
    const onDelete = vi.fn();
    renderTable({ onDelete });

    await userEvent.click(screen.getByRole('button', { name: 'Delete Apple' }));

    expect(onDelete).toHaveBeenCalledWith(apple);
});

test('the headings sort by title and price', async () => {
    const onSortChange = vi.fn();
    renderTable({ sort: 'price-asc', onSortChange });

    expect(heading('Price')).toHaveAttribute('aria-sort', 'ascending');
    expect(heading('Title')).toHaveAttribute('aria-sort', 'none');

    await userEvent.click(screen.getByRole('button', { name: 'Price' }));
    expect(onSortChange).toHaveBeenLastCalledWith('price-desc');

    await userEvent.click(screen.getByRole('button', { name: 'Title' }));
    expect(onSortChange).toHaveBeenLastCalledWith('title-asc');
});

test('in the default order no heading is sorted, and a heading asks for ascending', async () => {
    const onSortChange = vi.fn();
    renderTable({ sort: 'default', onSortChange });

    expect(heading('Title')).toHaveAttribute('aria-sort', 'none');
    expect(heading('Price')).toHaveAttribute('aria-sort', 'none');

    await userEvent.click(screen.getByRole('button', { name: 'Price' }));
    expect(onSortChange).toHaveBeenLastCalledWith('price-asc');
});

test('updating locks the rows, but not the headings', async () => {
    const onSortChange = vi.fn();
    renderTable({ updating: true, onSortChange });

    expect(screen.getByText('Apple').closest('[inert]')).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Title' }));
    expect(onSortChange).toHaveBeenCalledWith('title-asc');
});

test("Category and the image column can't be sorted", () => {
    renderTable();

    expect(within(heading('Category')).queryByRole('button')).toBeNull();
    expect(within(heading('Image')).queryByRole('button')).toBeNull();
});

test('every column has its own width, and Title takes the rest', () => {
    renderTable();

    expect(heading('Image')).toHaveClass('w-16');
    expect(heading('Title').className).not.toMatch(/\bw-/);
    expect(heading('Category')).toHaveClass('w-36');
    expect(heading('Price')).toHaveClass('w-26.5');
    expect(heading('Actions')).toHaveClass('w-55.5');
});

test('loading shows no products', () => {
    renderTable({ loading: true });

    expect(screen.queryByText('Apple')).toBeNull();
});

test('phone shows each product as a card', () => {
    setViewport('phone');
    renderTable();

    expect(screen.getByRole('article')).toBeInTheDocument();
    expect(
        screen.getByRole('heading', { level: 2, name: 'Apple' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Edit Apple' })).toHaveAttribute(
        'href',
        '/products/1/edit',
    );
});

test('phone Delete calls onDelete with the product', async () => {
    setViewport('phone');
    const onDelete = vi.fn();
    renderTable({ onDelete });

    await userEvent.click(
        within(screen.getByRole('article')).getByRole('button', {
            name: 'Delete Apple',
        }),
    );

    expect(onDelete).toHaveBeenCalledWith(apple);
});

test('phone loading shows card skeletons', () => {
    setViewport('phone');
    renderTable({ loading: true });

    expect(screen.getAllByRole('listitem', { hidden: true })).toHaveLength(5);
    expect(screen.queryByText('Apple')).toBeNull();
});

test('a saving product has Edit and Delete that are disabled and do nothing, but View works', async () => {
    const onDelete = vi.fn();
    renderTable({ rows: [{ ...apple, saving: true }], onDelete });

    const edit = screen.getByRole('link', { name: 'Edit Apple' });
    const del = screen.getByRole('button', { name: 'Delete Apple' });
    expect(edit).toHaveAttribute('aria-disabled', 'true');
    expect(del).toHaveAttribute('aria-disabled', 'true');
    expect(
        screen.getByRole('link', { name: 'View Apple' }),
    ).not.toHaveAttribute('aria-disabled');
    await userEvent.click(edit);
    await userEvent.click(del);
    expect(onDelete).not.toHaveBeenCalled();
});
