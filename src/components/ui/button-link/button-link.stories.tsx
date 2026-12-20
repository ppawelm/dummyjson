import { expect } from 'storybook/test';
import { PlusIcon } from '@/components/ui/icons/icons';
import { ButtonLink } from '@/components/ui/button-link/button-link';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: ButtonLink,
    args: { href: '/', children: 'Go to products' },
});

export const Primary = meta.story({});

export const WithIcon = meta.story({
    args: {
        href: '/products/new',
        children: (
            <>
                <PlusIcon aria-hidden />
                New product
            </>
        ),
    },
});

/** In a table row, the label names the product for screen readers. */
export const Compact = meta.story({
    args: {
        href: '/products/1/edit',
        variant: 'outline',
        size: 'compact',
        'aria-label': 'Edit Apple',
        children: 'Edit',
    },
});

/** Doesn't open its page, but stays focusable, so keyboard users don't lose their place. */
export const Disabled = meta.story({
    args: { 'aria-disabled': true, href: '/products/1/edit' },
    play: async ({ canvas, userEvent }) => {
        const link = canvas.getByRole('link', { name: 'Go to products' });
        await expect(link).toHaveAttribute('aria-disabled', 'true');
        await userEvent.tab();
        await expect(link).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await expect(link).toHaveFocus();
        link.blur();
    },
});
