import { cva } from 'class-variance-authority';
import type { MouseEvent, MouseEventHandler } from 'react';
import { linkUnderline } from '@/components/ui/text-link/link-underline';

/**
 * The look shared by `Button`, `IconButton` and `ButtonLink`. Only `components/ui` uses it.
 *
 * It doesn't decide whether a blocked button reacts to the mouse: `Button` and `ButtonLink` turn that off, and
 * `IconButton` keeps it, so its tooltip still opens.
 */
const buttonVariants = cva(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-transparent text-label whitespace-nowrap transition-colors select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    {
        variants: {
            variant: {
                primary:
                    'bg-primary text-primary-foreground not-aria-disabled:hover:bg-primary/85',
                secondary:
                    'bg-secondary text-secondary-foreground not-aria-disabled:hover:bg-highlight',
                outline:
                    'border-input bg-background text-foreground not-aria-disabled:hover:bg-muted',
                destructive:
                    'bg-destructive text-background not-aria-disabled:hover:bg-destructive/85',
                'destructive-outline':
                    'border-destructive bg-background text-destructive not-aria-disabled:hover:bg-destructive-muted',
                ghost: 'text-foreground not-aria-disabled:hover:bg-muted',
                // The same underline as TextLink, so a link-styled action looks like a link.
                link: `text-foreground ${linkUnderline} not-aria-disabled:hover:decoration-foreground`,
            },
            size: {
                // 44 px on phones, so it's easy to tap.
                default: 'h-11 px-4 md:h-10',
                compact: 'h-8 px-3',
                // One character, such as a page number.
                square: 'size-11 md:size-10',
                icon: 'size-11 md:size-10',
            },
        },
        compoundVariants: [
            { variant: 'link', size: ['default', 'compact'], class: 'px-1' },
        ],
    },
);

/**
 * Use one `primary` button per page, `secondary` for a less important action next to it, and `destructive` only to
 * confirm a delete. `destructive-outline` is for a button that asks before it deletes, so many of them can be on one
 * page. `ghost` has no background or border, so with a text label it would look like plain text.
 */
type ButtonVariant =
    | 'primary'
    | 'secondary'
    | 'outline'
    | 'destructive'
    | 'destructive-outline'
    | 'link';

/** The same rules as `ButtonVariant`. An underline under an icon doesn't make sense, so there's no `link`. */
type IconButtonVariant =
    | 'primary'
    | 'secondary'
    | 'outline'
    | 'destructive'
    | 'destructive-outline'
    | 'ghost';

/**
 * While a request runs (`pending`) or the button is unavailable (`aria-disabled`), clicks do nothing but the button
 * keeps keyboard focus. Cancelling the click also stops a submit button from sending its form, and a link from opening
 * its page, including with Enter.
 */
function blockClicks<E extends HTMLElement>({
    pending,
    ariaDisabled,
    onClick,
}: {
    pending: boolean;
    ariaDisabled: boolean | 'true' | 'false' | undefined;
    onClick: MouseEventHandler<E> | undefined;
}) {
    const blocked = pending || ariaDisabled === true || ariaDisabled === 'true';

    return {
        blocked,
        'aria-disabled': blocked || undefined,
        onClick: blocked
            ? (event: MouseEvent<E>) => event.preventDefault()
            : onClick,
    };
}

export {
    blockClicks,
    buttonVariants,
    type ButtonVariant,
    type IconButtonVariant,
};
