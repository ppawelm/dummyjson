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
