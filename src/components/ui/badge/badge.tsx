import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/components/ui/cn/cn';

const badgeVariants = cva(
    'inline-flex w-fit shrink-0 items-center rounded-md border px-2 py-0.5 text-small whitespace-nowrap',
    {
        variants: {
            variant: {
                outline: 'text-foreground',
                primary:
                    'border-transparent bg-primary text-primary-foreground',
                secondary:
                    'border-transparent bg-secondary text-secondary-foreground',
                destructive:
                    'border-transparent bg-destructive-muted text-destructive',
                success: 'border-transparent bg-success-muted text-success',
                info: 'border-transparent bg-info-muted text-info',
                warning: 'border-transparent bg-warning-muted text-warning',
            },
        },
    },
);

type BadgeProps = ComponentProps<'span'> & {
    /**
     * `outline` is the default. `primary` and `secondary` use the same colors as the buttons. `destructive`,
     * `success`, `info` and `warning` are soft tones: the text must carry the meaning, not only the color.
     */
    variant?: NonNullable<VariantProps<typeof badgeVariants>['variant']>;
};

/** A short label. It isn't interactive. */
function Badge({ className, variant = 'outline', ...props }: BadgeProps) {
    return (
        <span
            className={cn(badgeVariants({ variant }), className)}
            {...props}
        />
    );
}

export { Badge };
