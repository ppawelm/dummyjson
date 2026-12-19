import { Button } from '@/components/ui/button/button';
import { EmptyState } from '@/components/ui/empty-state/empty-state';
import { NoResultsIcon, WarningIcon } from '@/components/ui/icons/icons';
import { ButtonLink } from '@/components/ui/button-link/button-link';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: EmptyState,
});

export const NoResults = meta.story({
    args: {
        icon: NoResultsIcon,
        title: 'No products match',
        description: 'Try another title, or clear the filters.',
        action: <Button variant="outline">Clear filters</Button>,
    },
});

export const ProductNotFound = meta.story({
    args: {
        icon: NoResultsIcon,
        title: 'Product not found',
        titleAs: 'h1',
        description: 'It may have been deleted, or the address is wrong.',
        action: <ButtonLink href="/">Go to products</ButtonLink>,
    },
});

export const LoadError = meta.story({
    args: {
        role: 'alert',
        icon: WarningIcon,
        title: 'Could not load the products',
        description: 'Check your connection and try again.',
        action: <Button variant="outline">Try again</Button>,
    },
});

export const PageNotFound = meta.story({
    args: {
        code: '404',
        title: 'Page not found',
        titleAs: 'h1',
        description:
            'We checked every shelf, but there is nothing at this address.',
        action: <ButtonLink href="/">Go to products</ButtonLink>,
    },
});
