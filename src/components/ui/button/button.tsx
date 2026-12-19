import type { ComponentProps } from 'react';
import {
    blockClicks,
    buttonVariants,
    type ButtonVariant,
} from '@/components/ui/button/button-base';
import { cn } from '@/components/ui/cn/cn';
import { SpinnerIcon } from '@/components/ui/icons/icons';

type ButtonProps = ComponentProps<'button'> & {
    variant?: ButtonVariant;
    /**
     * `compact` is for table rows on larger screens. `square` is for one character, such as a page number, and needs an
     * `aria-label`. For an icon, use `IconButton`.
     */
    size?: 'default' | 'compact' | 'square';
    /** Shows a spinner and blocks clicks while a request runs. The button keeps keyboard focus. */
    pending?: boolean;
};

/**
 * Runs an action, named by its text. To open a page, use `ButtonLink`. For an icon on its own, use `IconButton`.
 *
 * `disabled` takes the button out of the tab order. `aria-disabled` blocks it too, but keeps keyboard focus on it.
 */
function Button({
    className,
    variant = 'primary',
    size = 'default',
    type = 'button',
    pending = false,
    'aria-disabled': ariaDisabled,
    onClick,
    children,
    ...props
}: ButtonProps) {
    const blocking = blockClicks({ pending, ariaDisabled, onClick });

    return (
        <button
            type={type}
            className={cn(
                buttonVariants({ variant, size }),
                'disabled:pointer-events-none aria-disabled:pointer-events-none',
                className,
            )}
            aria-disabled={blocking['aria-disabled']}
            onClick={blocking.onClick}
            {...props}
        >
            {pending && (
                <SpinnerIcon
                    aria-hidden
                    className="animate-spin motion-reduce:animate-none"
                />
            )}
            {children}
        </button>
    );
}

export { Button };
