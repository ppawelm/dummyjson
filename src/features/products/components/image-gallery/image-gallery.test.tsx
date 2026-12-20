import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { render, screen } from '@/testing/render';
import { ImageGallery } from './image-gallery';

const images = ['/apple-1.webp', '/apple-2.webp', '/apple-3.webp'];

test('pressing a small image shows it large', async () => {
    render(<ImageGallery images={images} productTitle="Apple" />);

    expect(
        screen.getByRole('img', { name: 'Apple, image 1 of 3' }),
    ).toHaveAttribute('src', '/apple-1.webp');

    await userEvent.click(screen.getByRole('button', { name: 'Show image 2' }));

    expect(
        screen.getByRole('img', { name: 'Apple, image 2 of 3' }),
    ).toHaveAttribute('src', '/apple-2.webp');
    expect(
        screen.getByRole('button', { name: 'Show image 2' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
        screen.getByRole('button', { name: 'Show image 1' }),
    ).toHaveAttribute('aria-pressed', 'false');
});

test('one image has no buttons, and its name is only the title', () => {
    render(<ImageGallery images={['/apple-1.webp']} productTitle="Apple" />);

    expect(screen.getByRole('img', { name: 'Apple' })).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

test('the first image shows when the selected one is gone', async () => {
    const { rerender } = render(
        <ImageGallery images={images} productTitle="Apple" />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show image 3' }));

    rerender(<ImageGallery images={images.slice(0, 2)} productTitle="Apple" />);

    expect(
        screen.getByRole('img', { name: 'Apple, image 1 of 2' }),
    ).toHaveAttribute('src', '/apple-1.webp');
    expect(
        screen.getByRole('button', { name: 'Show image 1' }),
    ).toHaveAttribute('aria-pressed', 'true');
});
