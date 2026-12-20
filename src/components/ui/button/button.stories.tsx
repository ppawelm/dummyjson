import { Button } from '@/components/ui/button/button';
import { PlusIcon } from '@/components/ui/icons/icons';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: Button,
    args: { children: 'Save' },
});

/** 44 px high on phones, 40 px from `md:` up. */
export const Primary = meta.story({});

/** For a less important action next to the primary one. */
export const Secondary = meta.story({
    args: { variant: 'secondary', children: 'Reset' },
});

export const Outline = meta.story({
    args: { variant: 'outline', children: 'Cancel' },
});

export const Destructive = meta.story({
    args: { variant: 'destructive', children: 'Delete' },
});

/** For a button that asks before it deletes. The dialog's own button is `destructive`. */
export const DestructiveOutline = meta.story({
    args: { variant: 'destructive-outline', children: 'Delete' },
});

/** The same button while its product is being saved. */
export const DestructiveOutlineDisabled = meta.story({
    args: {
        variant: 'destructive-outline',
        'aria-disabled': true,
        children: 'Delete',
    },
});

export const LinkLook = meta.story({
    args: { variant: 'link', children: 'Clear filters' },
});

export const WithIcon = meta.story({
    args: {
        children: (
            <>
                <PlusIcon aria-hidden />
                Add image
            </>
        ),
    },
});

export const Disabled = meta.story({ args: { disabled: true } });

/** Can't be clicked, but stays focusable, so keyboard users don't lose their place. */
export const Pending = meta.story({
    args: { pending: true, children: 'Signing in…' },
});

/** 32 px high, for table rows. */
export const Compact = meta.story({
    args: { variant: 'outline', size: 'compact', children: 'Edit' },
});

/** One character, such as a page number. Named by its `aria-label`. For an icon, use `IconButton`. */
export const Square = meta.story({
    args: {
        variant: 'outline',
        size: 'square',
        'aria-label': 'Page 3',
        children: '3',
    },
});
