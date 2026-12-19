import type { ComponentProps } from 'react';
import { cn } from '@/components/ui/cn/cn';

/**
 * The app's mark and name. It isn't a link: put it inside one, as `AppHeader` does. The mark is decoration, so a link
 * around the logo is named "Product Catalog".
 */
export function Logo({ className, ...props }: ComponentProps<'span'>) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-2 text-section-title',
                className,
            )}
            {...props}
        >
            <span
                aria-hidden
                className="flex size-8 items-center justify-center rounded-md border border-foreground text-label"
            >
                PC
            </span>
            Product Catalog
        </span>
    );
}
