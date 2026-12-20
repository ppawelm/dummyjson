import { act, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ComponentProps } from 'react';
import { expect, test, vi } from 'vitest';
import type { ProductValues } from '@/features/products/model/product';
import { render, screen, waitFor } from '@/testing/render';
import { ProductForm } from './product-form';

type ProductFormProps = ComponentProps<typeof ProductForm>;

const apple: ProductValues = {
    title: 'Apple',
    price: 1.99,
    category: 'groceries',
    description: 'Fresh and crisp.',
    images: ['https://example.com/1.webp'],
};
const threeImages: ProductValues = {
    ...apple,
    images: [
        'https://example.com/1.webp',
        'https://example.com/2.webp',
        'https://example.com/3.webp',
    ],
};
const categories = [
    { slug: 'beauty', name: 'Beauty' },
    { slug: 'groceries', name: 'Groceries' },
];

/** Renders the form. `update` changes some props of the form on screen, as a page does when a request ends. */
function renderForm(props: Partial<ProductFormProps> = {}) {
    const onSubmit = vi.fn<ProductFormProps['onSubmit']>();
    let setProps: (change: Partial<ProductFormProps>) => void;

    function Page() {
        const [changed, setChanged] = useState(props);
        setProps = (change) => setChanged((old) => ({ ...old, ...change }));

        return (
            <ProductForm
                categories={categories}
                submitLabel="Create product"
                savingLabel="Creating…"
                onSubmit={onSubmit}
                cancelHref="/?page=2"
                {...changed}
            />
        );
    }
    render(<Page />);

    return {
        onSubmit,
        update: (change: Partial<ProductFormProps>) =>
            act(() => setProps(change)),
    };
}

const title = () => screen.getByRole('textbox', { name: 'Title' });
const price = () => screen.getByRole('textbox', { name: 'Price ($)' });
const category = () =>
    screen.getByRole<HTMLSelectElement>('combobox', { name: 'Category' });
const description = () => screen.getByRole('textbox', { name: 'Description' });
const image = (position: number) =>
    screen.getByRole('textbox', { name: `Image ${position} address` });
const images = () =>
    screen
        .getAllByRole<HTMLInputElement>('textbox', {
            name: /^Image \d+ address$/,
        })
        .map((field) => field.value);
const removeImage = (position: number) =>
    userEvent.click(
        screen.getByRole('button', { name: `Remove image ${position}` }),
    );
const addImage = () =>
    userEvent.click(screen.getByRole('button', { name: 'Add image' }));
const submitButton = () =>
    screen.getByRole('button', { name: /^(Create product|Creating…)$/ });
const submit = () => userEvent.click(submitButton());
/** Sends the submit event itself, which gets past a blocked button. */
const forceSubmit = () => fireEvent.submit(submitButton().closest('form')!);
const selectedName = () => category().selectedOptions[0]?.textContent;
const optionNames = () =>
    within(category())
        .getAllByRole('option')
        .map((option) => option.textContent);

/** Lets a submit finish that should have no effect, so a wrong call isn't missed. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve)));

test('an empty submit shows a message at each required field', async () => {
    const { onSubmit } = renderForm();
    await submit();

    await waitFor(() =>
        expect(title()).toHaveAccessibleDescription('Enter a title.'),
    );
    expect(price()).toHaveAccessibleDescription('Enter a price.');
    expect(category()).toHaveAccessibleDescription('Choose a category.');
    expect(image(1)).toHaveAccessibleDescription('Enter an image address.');
    for (const field of [title(), price(), category(), image(1)]) {
        expect(field).toBeInvalid();
    }
    expect(description()).toBeValid();
    await waitFor(() => expect(title()).toHaveFocus());
    expect(onSubmit).not.toHaveBeenCalled();
    expect(submitButton()).toHaveTextContent('Create product');
});

test('the required fields say so', () => {
    renderForm();
    for (const field of [title(), price(), category(), image(1)]) {
        expect(field).toBeRequired();
    }
    expect(description()).not.toBeRequired();
});

test.each<[string, ProductValues, () => HTMLElement]>([
    ['Price', { ...apple, price: 0, category: '', images: [] }, price],
    ['Category', { ...apple, category: '', images: [''] }, category],
    ['Image 1', { ...apple, images: ['', ''] }, () => image(1)],
    [
        'Image 2',
        { ...apple, images: ['https://example.com/1.webp', 'apple.webp'] },
        () => image(2),
    ],
])('focus goes to %s when it is the first wrong field', async (...args) => {
    const [, initialValues, field] = args;
    const { onSubmit } = renderForm({ initialValues });
    await submit();
    await waitFor(() => expect(field()).toHaveFocus());
    await settle();
    expect(field()).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
});

test('a message goes away as soon as its field is right', async () => {
    renderForm();
    await submit();
    await screen.findByText('Enter a title.');

    await userEvent.type(title(), 'A');
    await waitFor(() =>
        expect(screen.queryByText('Enter a title.')).not.toBeInTheDocument(),
    );
    await userEvent.type(price(), '5');
    await waitFor(() =>
        expect(screen.queryByText('Enter a price.')).not.toBeInTheDocument(),
    );
    await userEvent.selectOptions(category(), 'Beauty');
    await waitFor(() =>
        expect(
            screen.queryByText('Choose a category.'),
        ).not.toBeInTheDocument(),
    );
    await userEvent.type(image(1), 'https://example.com/a.webp');
    await waitFor(() => expect(image(1)).toBeValid());
    expect(title()).toBeValid();
});

test('the checked values go to onSubmit', async () => {
    const { onSubmit } = renderForm();
    await userEvent.type(title(), '  Banana Bread ');
    await userEvent.type(price(), '4.50');
    await userEvent.selectOptions(category(), 'Groceries');
    await userEvent.type(description(), 'Homemade, with walnuts.');
    await userEvent.type(image(1), 'https://example.com/bread.webp');
    await submit();

    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
    expect(onSubmit).toHaveBeenCalledWith({
        title: 'Banana Bread',
        price: 4.5,
        category: 'groceries',
        description: 'Homemade, with walnuts.',
        images: ['https://example.com/bread.webp'],
    });
});

test('a product without changes is sent as it came', async () => {
    const { onSubmit } = renderForm({ initialValues: threeImages });
    await submit();
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
    expect(onSubmit).toHaveBeenCalledWith(threeImages);
});

test('Enter in a field submits the form', async () => {
    const { onSubmit } = renderForm({ initialValues: apple });
    await userEvent.type(title(), '{Enter}');
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
});

test('Enter held on "Remove image" does not save the form', async () => {
    const { onSubmit } = renderForm({ initialValues: threeImages });
    screen.getByRole('button', { name: 'Remove image 2' }).focus();
    await userEvent.keyboard('{Enter>9/}');
    // The key goes on in the address field that got focus.
    expect(image(2)).toHaveFocus();
    await settle();
    expect(images()).toHaveLength(2);
    expect(onSubmit).not.toHaveBeenCalled();

    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
});

test('Enter makes new lines in the description, also when held', async () => {
    const { onSubmit } = renderForm({ initialValues: apple });
    await userEvent.type(description(), '{Enter}Sweet.{Enter>3/}');
    expect(description()).toHaveValue('Fresh and crisp.\nSweet.\n\n\n');
    await settle();
    expect(onSubmit).not.toHaveBeenCalled();
});

test('a double submit in one tick calls onSubmit once', async () => {
    const { onSubmit } = renderForm({ initialValues: apple });
    submitButton().focus();
    forceSubmit();
    forceSubmit();

    await waitFor(() =>
        expect(submitButton()).toHaveAttribute('aria-disabled', 'true'),
    );
    expect(submitButton()).toHaveTextContent('Creating…');
    expect(submitButton()).toHaveFocus();
    await settle();
    expect(onSubmit).toHaveBeenCalledOnce();
});

test('a submit after the first one does nothing', async () => {
    const { onSubmit } = renderForm({ initialValues: apple });
    await submit();
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
    forceSubmit();
    await settle();
    expect(onSubmit).toHaveBeenCalledOnce();
});

test('while the product is still being saved, nothing submits the form', async () => {
    const { onSubmit, update } = renderForm({
        initialValues: apple,
        saving: true,
    });
    expect(submitButton()).toHaveTextContent('Creating…');
    expect(submitButton()).toHaveAttribute('aria-disabled', 'true');

    await userEvent.type(title(), '{Enter}');
    forceSubmit();
    await settle();
    expect(onSubmit).not.toHaveBeenCalled();

    update({ saving: false });
    expect(submitButton()).toHaveTextContent('Create product');
    await submit();
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
});

test('the images are a group with the hint as its description', () => {
    renderForm();
    const group = screen.getByRole('group', { name: 'Images' });
    expect(group).toHaveAccessibleDescription(
        'The first image is the thumbnail in the list.',
    );
    expect(
        within(group).getByRole('textbox', { name: 'Image 1 address' }),
    ).toHaveValue('');
    expect(
        within(group).getByRole('button', { name: 'Add image' }),
    ).toBeInTheDocument();
});

test('"Add image" adds an empty row and focuses it', async () => {
    renderForm({ initialValues: apple });
    await addImage();
    expect(images()).toEqual(['https://example.com/1.webp', '']);
    await waitFor(() => expect(image(2)).toHaveFocus());
});

test('a blank extra row is an error', async () => {
    const { onSubmit } = renderForm({ initialValues: apple });
    await addImage();
    await submit();
    await waitFor(() =>
        expect(image(2)).toHaveAccessibleDescription('Enter an image address.'),
    );
    expect(image(1)).toBeValid();
    expect(onSubmit).not.toHaveBeenCalled();
});

test('removing a middle row keeps the other rows and moves focus to the next one', async () => {
    const { onSubmit } = renderForm({ initialValues: threeImages });
    await userEvent.type(image(3), '?typed');
    const third = image(3);
    await removeImage(2);

    expect(images()).toEqual([
        'https://example.com/1.webp',
        'https://example.com/3.webp?typed',
    ]);
    expect(
        screen.getAllByRole('button', { name: /^Remove image/ }),
    ).toHaveLength(2);
    // The same field, so nothing in it restarts, such as its picture.
    expect(image(2)).toBe(third);
    await waitFor(() => expect(image(2)).toHaveFocus());

    await userEvent.type(image(2), '&more');
    await submit();
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
    expect(onSubmit.mock.calls[0][0].images).toEqual([
        'https://example.com/1.webp',
        'https://example.com/3.webp?typed&more',
    ]);
});

test('removing the last row moves focus to the one before it', async () => {
    renderForm({ initialValues: threeImages });
    await removeImage(3);
    expect(images()).toEqual(threeImages.images.slice(0, 2));
    await waitFor(() => expect(image(2)).toHaveFocus());
});

test('each row keeps its own message when another one is removed', async () => {
    renderForm({
        initialValues: {
            ...apple,
            images: ['https://example.com/1.webp', '', 'apple.webp'],
        },
    });
    await submit();
    await waitFor(() =>
        expect(image(2)).toHaveAccessibleDescription('Enter an image address.'),
    );
    await removeImage(1);
    await settle();

    expect(images()).toEqual(['', 'apple.webp']);
    expect(image(1)).toHaveAccessibleDescription('Enter an image address.');
    expect(image(2)).toHaveAccessibleDescription(
        'Enter a full address that starts with https:// or http://.',
    );
});

test('removing the only row empties it and focuses it', async () => {
    renderForm({ initialValues: apple });
    await removeImage(1);
    expect(images()).toEqual(['']);
    await waitFor(() => expect(image(1)).toHaveFocus());
    expect(image(1)).toBeValid();
});

test('emptying the only row after a submit shows its message', async () => {
    renderForm({ initialValues: { ...apple, title: '' } });
    await submit();
    await screen.findByText('Enter a title.');
    await removeImage(1);
    await waitFor(() =>
        expect(image(1)).toHaveAccessibleDescription('Enter an image address.'),
    );
});

test('the category survives a list that arrives late', async () => {
    const { onSubmit, update } = renderForm({
        initialValues: apple,
        categories: [],
        categoriesPending: true,
    });
    expect(category()).toHaveValue('groceries');
    expect(selectedName()).toBe('groceries');

    update({ categories, categoriesPending: false });
    expect(category()).toHaveValue('groceries');
    expect(selectedName()).toBe('Groceries');
    expect(optionNames()).toEqual(['Choose a category', 'Beauty', 'Groceries']);
    await submit();
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(apple));
});

test('the category survives a list that fails first', async () => {
    const { onSubmit, update } = renderForm({
        initialValues: apple,
        categories: [],
        categoriesPending: true,
    });
    update({ categoriesPending: false, categoriesFailed: true });
    expect(category()).toHaveValue('groceries');
    update({ categoriesPending: true, categoriesFailed: false });
    expect(category()).toHaveValue('groceries');
    update({ categories, categoriesPending: false });
    expect(selectedName()).toBe('Groceries');
    await submit();
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(apple));
});

test('a category that is not in the list can be kept, left and chosen again', async () => {
    const { onSubmit } = renderForm({
        initialValues: { ...apple, category: 'old-stock' },
    });
    expect(selectedName()).toBe('old-stock');
    await userEvent.selectOptions(category(), 'Beauty');
    expect(category()).toHaveValue('beauty');
    await userEvent.selectOptions(category(), 'old-stock');
    await submit();
    await waitFor(() =>
        expect(onSubmit).toHaveBeenCalledWith({
            ...apple,
            category: 'old-stock',
        }),
    );
});

test('a chosen category survives a new list without it', async () => {
    const { onSubmit, update } = renderForm({ initialValues: apple });
    await userEvent.selectOptions(category(), 'Beauty');
    update({ categories: [{ slug: 'tops', name: 'Tops' }] });
    expect(category()).toHaveValue('beauty');
    await submit();
    await waitFor(() =>
        expect(onSubmit).toHaveBeenCalledWith({ ...apple, category: 'beauty' }),
    );
});

test('the empty choice says when the categories are loading', () => {
    const { update } = renderForm({ categories: [], categoriesPending: true });
    expect(selectedName()).toBe('Loading categories…');
    update({ categories, categoriesPending: false });
    expect(selectedName()).toBe('Choose a category');
});

test('without a failure, there is no hint and no "Try again"', () => {
    renderForm();
    expect(category()).not.toHaveAccessibleDescription();
    expect(
        screen.queryByRole('button', { name: 'Try again' }),
    ).not.toBeInTheDocument();
});

test('"Try again" focuses the category and loads the list again', async () => {
    let focusedAtRetry: Element | null = null;
    const onRetryCategories = vi.fn(() => {
        focusedAtRetry = document.activeElement;
    });
    const { onSubmit } = renderForm({
        categories: [],
        categoriesFailed: true,
        onRetryCategories,
    });
    expect(category()).toHaveAccessibleDescription(
        'Could not load the categories.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetryCategories).toHaveBeenCalledOnce();
    // Before the retry, because the button may be gone right after it.
    expect(focusedAtRetry).toBe(category());
    expect(category()).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(title()).toBeValid();
});

test('new initial values do not change the fields', async () => {
    const { update } = renderForm({ initialValues: apple });
    await userEvent.type(title(), ' pie');
    update({
        initialValues: {
            title: 'Pear',
            price: 3,
            category: 'beauty',
            description: 'Other',
            images: ['https://example.com/pear.webp'],
        },
    });
    await settle();
    expect(title()).toHaveValue('Apple pie');
    expect(price()).toHaveValue('1.99');
    expect(category()).toHaveValue('groceries');
    expect(description()).toHaveValue('Fresh and crisp.');
    expect(images()).toEqual(apple.images);
});

test('Cancel is a link to the page it got', () => {
    renderForm();
    expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute(
        'href',
        '/?page=2',
    );
});

test('phones show a keyboard with digits for the price', () => {
    renderForm();
    expect(price()).toHaveAttribute('inputmode', 'decimal');
});

test('a new form is ready once, when its last required field is right', async () => {
    const ready = vi.fn();
    const { onSubmit } = renderForm({ onReadyToSave: ready });
    await userEvent.type(title(), 'A');
    await userEvent.type(price(), '2');
    await userEvent.type(image(1), 'https://e.com/a');
    await settle();
    expect(ready).not.toHaveBeenCalled();
    for (const field of [title(), price(), category(), image(1)]) {
        expect(field).toBeValid();
    }

    await userEvent.selectOptions(category(), 'beauty');
    expect(ready).toHaveBeenCalledTimes(1);

    await userEvent.clear(title());
    await userEvent.type(title(), 'B');
    await settle();
    expect(ready).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
});

test('an untouched edit form is not ready', async () => {
    const ready = vi.fn();
    const { update } = renderForm({
        initialValues: apple,
        onReadyToSave: ready,
    });
    update({ saving: true });
    update({ saving: false, categories: [] });
    await userEvent.click(title());
    await userEvent.tab();
    await settle();
    expect(ready).not.toHaveBeenCalled();
});

test.each<[string, ProductValues, () => Promise<void>]>([
    ['the title', apple, () => userEvent.type(title(), 's')],
    [
        'the category',
        apple,
        () => userEvent.selectOptions(category(), 'beauty'),
    ],
    ['the images', threeImages, () => removeImage(2)],
])('changing %s makes an edit form ready', async (_, initialValues, change) => {
    const ready = vi.fn();
    renderForm({ initialValues, onReadyToSave: ready });
    await change();
    await settle();
    expect(ready).toHaveBeenCalledTimes(1);
});

test('an edit form is not ready while a change is wrong', async () => {
    const ready = vi.fn();
    renderForm({ initialValues: apple, onReadyToSave: ready });
    await userEvent.clear(title());
    await settle();
    expect(ready).not.toHaveBeenCalled();
    expect(title()).toBeValid();

    await userEvent.type(title(), 'x');
    expect(ready).toHaveBeenCalledTimes(1);
});

test('an empty image row does not make an edit form ready', async () => {
    const ready = vi.fn();
    renderForm({ initialValues: apple, onReadyToSave: ready });
    await addImage();
    await settle();
    expect(ready).not.toHaveBeenCalled();
});

test('a form with unsaved values is ready at once', async () => {
    const ready = vi.fn();
    renderForm({ initialValues: apple, unsaved: true, onReadyToSave: ready });
    expect(ready).toHaveBeenCalledTimes(1);
    await userEvent.type(title(), 's');
    await settle();
    expect(ready).toHaveBeenCalledTimes(1);
});
