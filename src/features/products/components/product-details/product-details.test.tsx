import { act, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ComponentProps } from 'react';
import { useLocation } from 'react-router';
import { expect, test, vi } from 'vitest';
import type { Product, ProductRow } from '@/features/products/model/product';
import type { ProductFacts } from '@/features/products/model/product-facts';
import { render, screen } from '@/testing/render';
import { ProductDetails } from './product-details';

type ProductDetailsProps = ComponentProps<typeof ProductDetails>;

const apple: ProductRow<Product> = {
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
            <>
                <p data-testid="address">{useLocation().pathname}</p>
                <ProductDetails
                    product={apple}
                    categoryName="Groceries"
                    onRetryFacts={onRetryFacts}
                    onDelete={onDelete}
                    {...changed}
                />
            </>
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
const address = () => screen.getByTestId('address').textContent;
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

    const del = screen.getByRole('button', { name: 'Delete' });
    expect(del).toHaveClass('border-destructive', 'text-destructive');
    await userEvent.click(del);
    expect(onDelete).toHaveBeenCalledOnce();
});

test('while it is being saved, both buttons keep focus but do nothing', async () => {
    const { onDelete } = renderDetails({
        product: { ...apple, status: 'edited', saving: true },
        facts,
    });
    const buttons = [
        screen.getByRole('button', { name: 'Delete' }),
        screen.getByRole('link', { name: 'Edit product' }),
    ];

    for (const button of buttons) {
        expect(button).toHaveAttribute('aria-disabled', 'true');
        await userEvent.tab();
        expect(button).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await userEvent.click(button);
        expect(button).toHaveFocus();
    }
    expect(onDelete).not.toHaveBeenCalled();
    expect(address()).toBe('/');
});

test.each([
    ['link', 'Edit product'],
    ['button', 'Delete'],
])(
    'focus stays on the %s "%s" when a save starts and ends',
    async (role, name) => {
        const { update } = renderDetails({ facts });
        const element = screen.getByRole(role, { name });
        act(() => element.focus());

        update({ product: { ...apple, status: 'edited', saving: true } });
        expect(element).toHaveFocus();
        expect(element).toHaveAttribute('aria-disabled', 'true');

        update({ product: { ...apple, status: 'edited' } });
        expect(element).toHaveFocus();
        expect(element).not.toHaveAttribute('aria-disabled');
    },
);

test('after a save, "Edit product" opens the form again', async () => {
    const { update } = renderDetails({
        product: { ...apple, status: 'edited', saving: true },
    });
    update({ product: { ...apple, status: 'edited' } });

    await userEvent.click(screen.getByRole('link', { name: 'Edit product' }));
    expect(address()).toBe('/products/16/edit');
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
