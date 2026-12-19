import { expect, test } from 'vitest';
import { render, screen } from '@/testing/render';

test('jest-dom matchers are available', () => {
    render(<button type="button">Save</button>);

    expect(screen.getByRole('button', { name: 'Save' })).toBeVisible();
});

test('a request with no fake response fails instead of reaching the real API', async () => {
    await expect(fetch('https://dummyjson.com/products')).rejects.toThrow();
});
