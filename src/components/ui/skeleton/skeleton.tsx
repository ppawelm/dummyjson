import type { ComponentProps } from 'react';
import { cn } from '@/components/ui/cn/cn';

/**
 * A grey block in the place of content that's still loading. Size it with classes. Screen readers skip it, so put a
 * `role="status"` message near it.
 */
function Skeleton({ className, ...props }: ComponentProps<'div'>) {
    return (
        <div
            aria-hidden
            className={cn(
                'h-4 animate-pulse rounded-md bg-border motion-reduce:animate-none',
                className,
            )}
            {...props}
        />
    );
}

export { Skeleton };
