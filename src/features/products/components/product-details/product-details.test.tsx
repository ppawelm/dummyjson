import { act, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ComponentProps } from 'react';
import { expect, test, vi } from 'vitest';
import type { ProductRow } from '@/features/products/model/product';
import type { ProductFacts } from '@/features/products/model/product-facts';
import { render, screen } from '@/testing/render';
import { ProductDetails } from './product-details';

type ProductDetailsProps = ComponentProps<typeof ProductDetails>;

const apple: ProductRow = {
    id: 16,
    title: 'Apple',
    price: 1.99,
    category: 'groceries',
    description: 'Fresh and crisp.',
    images: ['/apple-1.webp'],
    thumbnail: '/apple-1.webp',
};
const facts: ProductFacts = {
    rating: 4.19,
    stock: 8,
    shippingInformation: 'Ships in 2 weeks',
    warrantyInformation: '3 year warranty',
    returnPolicy: '90 days return policy',
};

/** Renders Apple. `update` changes some props of what's on screen, as a page does when a request ends. */
function renderDetails(props: Partial<ProductDetailsProps> = {}) {
    const onRetryFacts = vi.fn();
    const onDelete = vi.fn();
    let setProps: (change: Partial<ProductDetailsProps>) => void;

    function Page() {
        const [changed, setChanged] = useState(props);
        setProps = (change) => setChanged((old) => ({ ...old, ...change }));

        return (
            <ProductDetails
                product={apple}
                categoryName="Groceries"
                onRetryFacts={onRetryFacts}
                onDelete={onDelete}
                {...changed}
            />
        );
    }
    render(<Page />);

    return {
        onRetryFacts,
        onDelete,
        update: (change: Partial<ProductDetailsProps>) =>
            act(() => setProps(change)),
    };
}

const heading = (name: string) =>
    screen.queryByRole('heading', { level: 2, name });
const factList = () => screen.queryByLabelText('Details');
const note = () => screen.queryByText(/exists only in this tab/);

function expectOwnValues() {
    expect(screen.getByRole('img', { name: 'Apple' })).toHaveAttribute(
        'src',
        '/apple-1.webp',
    );
    expect(screen.getByText('Groceries')).toBeInTheDocument();
    expect(screen.getByText('$1.99')).toBeInTheDocument();
    expect(heading('Description')).toBeInTheDocument();
    expect(screen.getByText('Fresh and crisp.')).toBeInTheDocument();
}

test('the product shows with its facts as a list named "Details"', () => {
    renderDetails({ facts });
    expectOwnValues();

    expect(heading('Details')).toBeInTheDocument();
    const list = factList()!;
    expect(list.tagName).toBe('DL');
    const texts = (role: string) =>
        within(list)
            .getAllByRole(role)
            .map((element) => element.textContent);
    expect(texts('term')).toEqual([
        'Rating',
        'Stock',
        'Shipping',
        'Warranty',
        'Returns',
    ]);
    expect(texts('definition')).toEqual([
        '4.19 / 5',
        '8 left',
        'Ships in 2 weeks',
        '3 year warranty',
        '90 days return policy',
    ]);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(note()).not.toBeInTheDocument();
});

test('without a description, its heading is left out', () => {
    renderDetails({ product: { ...apple, description: '' }, facts });
    expect(heading('Description')).not.toBeInTheDocument();
    expect(heading('Details')).toBeInTheDocument();
});

test('a product without facts has nothing of "Details"', () => {
    renderDetails();
    expect(heading('Details')).not.toBeInTheDocument();
    expect(factList()).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

test('with facts that are all missing, "Details" is left out', () => {
    renderDetails({ facts: {} });
    expect(heading('Details')).not.toBeInTheDocument();
    expect(factList()).not.toBeInTheDocument();
});

test('a created product says that it exists only in this tab', () => {
    renderDetails({ product: { ...apple, status: 'new' } });
    expect(
        screen.getByText(
            'This product exists only in this tab. Refreshing the page or signing out removes it.',
        ),
    ).toBeInTheDocument();
});

test('an edited product has no such note', () => {
    renderDetails({ product: { ...apple, status: 'edited' }, facts });
    expect(note()).not.toBeInTheDocument();
});

test('the product can be edited and deleted', async () => {
    const { onDelete } = renderDetails({ facts });
    expect(screen.getByRole('link', { name: 'Edit product' })).toHaveAttribute(
        'href',
        '/products/16/edit',
    );

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onDelete).toHaveBeenCalledOnce();
});

test('while it is being saved, both buttons keep focus but do nothing', async () => {
    const { onDelete } = renderDetails({
        product: { ...apple, status: 'edited', saving: true },
        facts,
    });
    expect(
        screen.queryByRole('link', { name: 'Edit product' }),
    ).not.toBeInTheDocument();

    for (const name of ['Delete', 'Edit product']) {
        const button = screen.getByRole('button', { name });
        expect(button).toHaveAttribute('aria-disabled', 'true');
        await userEvent.tab();
        expect(button).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        expect(button).toHaveFocus();
    }
    expect(onDelete).not.toHaveBeenCalled();
});

test('loading facts are announced, and the product already shows', () => {
    const { update } = renderDetails({ factsPending: true });
    expectOwnValues();
    expect(heading('Details')).toBeInTheDocument();
    const line = screen.getByRole('status');
    expect(line).toHaveTextContent(/^Loading details…$/);
    expect(factList()).not.toBeInTheDocument();

    update({ factsPending: false, facts });
    expect(screen.getByRole('status')).toBe(line);
    expect(line).toBeEmptyDOMElement();
    expect(factList()).toBeInTheDocument();
});

test('facts that did not load can be loaded again', async () => {
    const { onRetryFacts, update } = renderDetails({ factsFailed: true });
    expectOwnValues();
    expect(heading('Details')).toBeInTheDocument();
    const line = screen.getByRole('status');
    expect(line).toHaveTextContent(/^Could not load the details\.$/);
    onRetryFacts.mockImplementation(() => expect(line).toHaveFocus());

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetryFacts).toHaveBeenCalledOnce();
    expect(onRetryFacts).toHaveReturned();

    update({ factsFailed: false, factsPending: true });
    expect(line).toHaveFocus();
    expect(line).toHaveTextContent(/^Loading details…$/);
    expect(
        screen.queryByRole('button', { name: 'Try again' }),
    ).not.toBeInTheDocument();

    update({ factsPending: false, facts });
    expect(line).toHaveFocus();
    expect(line).toBeEmptyDOMElement();
});

test('focus stays when the loaded facts are all missing', () => {
    const { update } = renderDetails({ factsPending: true });
    const line = screen.getByRole('status');
    act(() => line.focus());

    update({ factsPending: false, facts: {} });
    expect(line).toHaveFocus();
    expect(heading('Details')).not.toBeInTheDocument();
});
