import { cva } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/components/ui/cn/cn';
import { InfoIcon, WarningIcon } from '@/components/ui/icons/icons';

const alertVariants = cva(
    'flex gap-2 rounded-lg border p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0',
    {
        variants: {
            kind: {
                info: 'border-info bg-info-muted [&>svg]:text-info',
                warning: 'border-warning bg-warning-muted [&>svg]:text-warning',
                error: 'border-destructive bg-background text-destructive',
            },
        },
    },
);

type AlertProps = ComponentProps<'div'> & {
    /** Screen readers read an `error` out as soon as it appears. */
    kind?: 'info' | 'warning' | 'error';
};

/** A message that stays on the page. For one that goes away, use a toast. */
function Alert({ className, kind = 'info', children, ...props }: AlertProps) {
    const Icon = kind === 'info' ? InfoIcon : WarningIcon;

    return (
        <div
            role={kind === 'error' ? 'alert' : undefined}
            className={cn(alertVariants({ kind }), className)}
            {...props}
        >
            <Icon aria-hidden />
            <div className="min-w-0">{children}</div>
        </div>
    );
}

export { Alert };
