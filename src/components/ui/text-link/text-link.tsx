import { cn } from '@/components/ui/cn/cn';
import {
    ProvidedLink,
    type LinkComponentProps,
} from '@/components/ui/link-provider/link-provider';
import { linkUnderline } from '@/components/ui/text-link/link-underline';

/**
 * A link in text, a title or a table. It's always underlined, so it reads as a link without hover, which phones don't
 * have. It takes the text style of where it sits: add `text-label` and the like through `className`.
 */
function TextLink({ className, ...props }: LinkComponentProps) {
    return (
        <ProvidedLink
            {...props}
            className={cn(
                'rounded-sm',
                linkUnderline,
                'hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                className,
            )}
        />
    );
}

export { TextLink };
