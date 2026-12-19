import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/components/ui/cn/cn';
import type { IconComponent } from '@/components/ui/icons/icons';
import { Text } from '@/components/ui/text/text';

type EmptyStateProps = Omit<ComponentProps<'div'>, 'title' | 'children'> & {
    icon?: IconComponent;
    /** A short code instead of an icon, such as "404". */
    code?: string;
    title: string;
    /** Use `h1` when this is the whole page. */
    titleAs?: 'h1' | 'h2';
    description: string;
    /** One way forward, such as a "Clear filters" button. */
    action?: ReactNode;
};

/** Says why there's nothing to show, and what to do next. For a failed request, add `role="alert"`. */
function EmptyState({
    className,
    icon: Icon,
    code,
    title,
    titleAs = 'h2',
    description,
    action,
    ...props
}: EmptyStateProps) {
    return (
        <div
            className={cn(
                'mx-auto flex max-w-72 flex-col items-center gap-4 p-6 text-center',
                className,
            )}
            {...props}
        >
            {Icon && (
                <span className="flex size-10 items-center justify-center rounded-lg bg-muted">
                    <Icon aria-hidden className="size-4" />
                </span>
            )}
            {code && (
                <Text
                    tag="span"
                    variant="page-title"
                    className="rounded-md bg-highlight px-4 py-0.5 text-highlight-foreground"
                >
                    {code}
                </Text>
            )}
            <div className="flex flex-col gap-1">
                <Text tag={titleAs} variant="section-title">
                    {title}
                </Text>
                <Text className="text-muted-foreground">{description}</Text>
            </div>
            {action}
        </div>
    );
}

export { EmptyState };
