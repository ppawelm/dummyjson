import { IconButton } from '@/components/ui/icon-button/icon-button';
import { CloseIcon } from '@/components/ui/icons/icons';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: IconButton,
    args: { icon: CloseIcon, label: 'Close' },
});

export const Primary = meta.story({ args: { variant: 'primary' } });

export const Secondary = meta.story({ args: { variant: 'secondary' } });

/** The default. */
export const Outline = meta.story({
    args: { variant: 'outline', label: 'Remove image 1' },
});

export const Destructive = meta.story({ args: { variant: 'destructive' } });

/** For a button that asks before it deletes. */
export const DestructiveOutline = meta.story({
    args: { variant: 'destructive-outline', label: 'Delete' },
});

/** No background or border until it's hovered. The icon shows it can be pressed. */
export const Ghost = meta.story({ args: { variant: 'ghost' } });

/** The spinner replaces the icon. Clicks do nothing, but the name and tooltip stay. */
export const Pending = meta.story({ args: { pending: true } });

/** `aria-disabled`: clicks do nothing, but it keeps keyboard focus and its tooltip. */
export const Unavailable = meta.story({ args: { 'aria-disabled': true } });
