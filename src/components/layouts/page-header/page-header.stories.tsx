import { expect } from 'storybook/test';
import { PageHeader } from '@/components/layouts/page-header/page-header';
import { Badge } from '@/components/ui/badge/badge';
import { PlusIcon } from '@/components/ui/icons/icons';
import { ButtonLink } from '@/components/ui/button-link/button-link';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: PageHeader,
});

export const WithAction = meta.story({
    args: {
        title: 'Products',
        action: (
            <ButtonLink href="/products/new">
                <PlusIcon aria-hidden />
                New product
            </ButtonLink>
        ),
    },
});

export const WithBackLink = meta.story({
    args: {
        title: 'Edit Apple',
        back: { to: '/?category=groceries&page=2', label: 'Back to products' },
    },
});

export const WithBadge = meta.story({
    args: {
        title: 'Apple',
        back: { to: '/', label: 'Back to products' },
        badge: <Badge variant="info">Edited</Badge>,
    },
});

/** The title breaks inside the word, and the badge goes below it. */
export const LongTitleWithBadge = meta.story({
    args: {
        title: 'Applepie'.repeat(10),
        back: { to: '/', label: 'Back to products' },
        badge: <Badge variant="info">Edited</Badge>,
    },
    play: async () => {
        const { scrollWidth, clientWidth } = document.documentElement;
        await expect(scrollWidth).toBe(clientWidth);
    },
});
