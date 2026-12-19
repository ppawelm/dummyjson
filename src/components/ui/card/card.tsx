import type { ElementType, HTMLAttributes, Ref } from 'react';
import { cn } from '@/components/ui/cn/cn';

type CardProps = HTMLAttributes<HTMLElement> & {
    /** Which element it is. Defaults to `div`; use `article` for one item in a list. */
    tag?: 'div' | 'article' | 'section' | 'li';
    ref?: Ref<HTMLElement>;
};

/**
 * A bordered surface for one item, such as a product on phones. It sets the border, corners, background and padding.
 * The layout inside comes from the caller, through `className`.
 */
function Card({ tag = 'div', className, ...props }: CardProps) {
    // Each tag takes the same props. Only the ref's element type differs, and `HTMLElement` covers them all.
    const Tag = tag as ElementType;

    return (
        <Tag
            className={cn('rounded-xl border bg-background p-4', className)}
            {...props}
        />
    );
}

export { Card };
