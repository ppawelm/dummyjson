import {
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
 */
function ButtonLink({
    className,
    variant = 'primary',
    size = 'default',
    ...props
}: ButtonLinkProps) {
    return (
        <ProvidedLink
            {...props}
            className={cn(buttonVariants({ variant, size }), className)}
        />
    );
}

export { ButtonLink };
