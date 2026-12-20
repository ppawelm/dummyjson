import type { ReactNode } from 'react';
import { ChevronLeftIcon } from '@/components/ui/icons/icons';
import { Text } from '@/components/ui/text/text';
import { TextLink } from '@/components/ui/text-link/text-link';

type PageHeaderProps = {
    title: string;
    /** Include the query string in `to`, so the list keeps its filters, sorting and page. */
    back?: { to: string; label: string };
    /** The page's main action, usually a `Button` or `ButtonLink`. */
    action?: ReactNode;
};

/** The page's title, with an optional back link and main action. */
export function PageHeader({ title, back, action }: PageHeaderProps) {
    return (
        <div className="flex flex-col gap-1">
            {back && (
                <TextLink
                    href={back.to}
                    // The padding makes it easier to tap, and the margin keeps it from moving the title.
                    className="-my-1 flex w-fit items-center gap-1 py-1 text-label"
                >
                    <ChevronLeftIcon aria-hidden className="size-4" />
                    {back.label}
                </TextLink>
            )}
            <div className="flex items-center justify-between gap-4">
                <Text
                    tag="h1"
                    variant="page-title"
                    className="min-w-0 wrap-break-word"
                >
                    {title}
                </Text>
                {action}
            </div>
        </div>
    );
}
