import {
    blockClicks,
    buttonVariants,
    type ButtonVariant,
} from '@/components/ui/button/button-base';
import { cn } from '@/components/ui/cn/cn';
import {
    ProvidedLink,
    type LinkComponentProps,
} from '@/components/ui/link-provider/link-provider';

type ButtonLinkProps = Omit<LinkComponentProps, 'className'> & {
    className?: string;
    variant?: ButtonVariant;
    /** `compact` is for table rows on larger screens. */
    size?: 'default' | 'compact';
};

/**
 * A link that looks like a button, for opening a page. It's a real link, so it can be opened in a new tab. In the app
 * it's the router's link, through `LinkProvider` (ADR 00013).
 *
 * `aria-disabled` blocks it, as it does a `Button`: it doesn't open the page, but keeps its `href` and keyboard focus.
 */
function ButtonLink({
    className,
    variant = 'primary',
    size = 'default',
    'aria-disabled': ariaDisabled,
    onClick,
    ...props
}: ButtonLinkProps) {
    const blocking = blockClicks({ pending: false, ariaDisabled, onClick });

    return (
        <ProvidedLink
            {...props}
            className={cn(
                buttonVariants({ variant, size }),
                'aria-disabled:pointer-events-none',
                className,
            )}
            aria-disabled={blocking['aria-disabled']}
            onClick={blocking.onClick}
        />
    );
}

export { ButtonLink };
