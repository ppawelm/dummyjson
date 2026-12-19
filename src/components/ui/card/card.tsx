import { cva } from 'class-variance-authority';
import type { ElementType, HTMLAttributes, Ref } from 'react';
import { cn } from '@/components/ui/cn/cn';

const cardVariants = cva('rounded-xl border bg-background', {
    variants: {
        padding: {
            md: 'p-4',
            '2xl': 'p-12',
        },
    },
});

type CardProps = HTMLAttributes<HTMLElement> & {
    /** Which element it is. Defaults to `div`; use `article` for one item in a list. */
    tag?: 'div' | 'article' | 'section' | 'li';
    /** How much space is inside: `md` is 16 px, `2xl` is 48 px, as on the login page. Defaults to `md`. */
    padding?: 'md' | '2xl';
    ref?: Ref<HTMLElement>;
};

/**
 * A bordered surface for one item, such as a product on phones. It sets the border, corners, background and padding.
 * The layout inside comes from the caller, through `className`.
 */
function Card({ tag = 'div', padding = 'md', className, ...props }: CardProps) {
    // Each tag takes the same props. Only the ref's element type differs, and `HTMLElement` covers them all.
    const Tag = tag as ElementType;

    return (
        <Tag className={cn(cardVariants({ padding }), className)} {...props} />
    );
}

export { Card };
