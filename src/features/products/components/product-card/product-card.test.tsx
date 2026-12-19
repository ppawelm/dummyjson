import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { render, screen } from '@/testing/render';
import type { ProductSummary } from '../../model/product';
import { ProductCard } from './product-card';

const apple: ProductSummary = {
    id: 1,
    title: 'Apple',
    category: 'groceries',
    price: 1.99,
    thumbnail: '',
};

test('the title is a level-2 heading that links to the product', () => {
    render(<ProductCard product={apple} onDelete={() => {}} />);

    const heading = screen.getByRole('heading', { level: 2, name: 'Apple' });
    const link = screen.getByRole('link', { name: 'Apple' });

    expect(heading).toContainElement(link);
    expect(link).toHaveAttribute('href', '/products/1');
});

test('Edit links to the edit page and Delete calls onDelete', async () => {
    const onDelete = vi.fn();
    render(<ProductCard product={apple} onDelete={onDelete} />);

    expect(screen.getByRole('link', { name: 'Edit Apple' })).toHaveAttribute(
        'href',
        '/products/1/edit',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Delete Apple' }));
    expect(onDelete).toHaveBeenCalledWith(apple);
});

test('an edited product shows the Edited badge', () => {
    render(<ProductCard product={apple} status="edited" onDelete={() => {}} />);

    expect(screen.getByText('Edited')).toBeInTheDocument();
});

test('a product with no status shows no status badge', () => {
    render(<ProductCard product={apple} onDelete={() => {}} />);

    expect(screen.queryByText('New')).not.toBeInTheDocument();
    expect(screen.queryByText('Edited')).not.toBeInTheDocument();
});
