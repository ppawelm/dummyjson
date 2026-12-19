import { cva } from 'class-variance-authority';
import type { ElementType, HTMLAttributes, Ref } from 'react';
import { cn } from '@/components/ui/cn/cn';

/** The text styles from Figma's Foundations → Typography table (ADR 00012). */
const textVariants = cva('', {
    variants: {
        variant: {
            'page-title': 'text-page-title md:text-page-title-desktop',
            'section-title': 'text-section-title',
            body: 'text-body',
            label: 'text-label',
            small: 'text-small',
        },
    },
    defaultVariants: { variant: 'body' },
});

type TextVariant = 'page-title' | 'section-title' | 'body' | 'label' | 'small';

type TextTag =
    | 'h1'
    | 'h2'
    | 'h3'
    | 'h4'
    | 'h5'
    | 'h6'
    | 'p'
    | 'span'
    | 'div'
    | 'dt'
    | 'dd'
    | 'label';

type TextProps = HTMLAttributes<HTMLElement> & {
    /** How it looks. Defaults to `body`. */
    variant?: TextVariant;
    ref?: Ref<HTMLElement>;
} & (
        | {
              /** Which element it is, chosen separately from how it looks. Defaults to `p`. */
              tag?: Exclude<TextTag, 'label'>;
              htmlFor?: never;
          }
        | { tag: 'label'; htmlFor?: string }
    );

/**
 * Text in one of the Figma text styles. `variant` sets the look and `tag` sets the element, so a section title can be
 * an `h2` in one place and an `h3` in another.
 */
function Text({ variant, tag = 'p', className, ...props }: TextProps) {
    // Each tag takes the same props, apart from `htmlFor`, which the props type allows only on `label`.
    const Tag = tag as ElementType;

    return (
        <Tag className={cn(textVariants({ variant }), className)} {...props} />
    );
}

export { Text, type TextTag, type TextVariant };
