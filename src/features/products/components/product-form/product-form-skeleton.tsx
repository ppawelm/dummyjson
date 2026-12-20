import { Skeleton } from '@/components/ui/skeleton/skeleton';

const field = 'h-11 md:h-10';

/** Stands in for a `ProductForm` while its product loads. It has the same layout, without the buttons. */
export function ProductFormSkeleton() {
    return (
        <div aria-hidden className="grid gap-4 md:grid-cols-2 md:gap-x-6">
            <div className="flex flex-col gap-2">
                <Skeleton className="w-10" />
                <Skeleton className={field} />
            </div>
            <div className="grid gap-4 md:grid-cols-[2fr_3fr]">
                <div className="flex flex-col gap-2">
                    <Skeleton className="w-14" />
                    <Skeleton className={field} />
                </div>
                <div className="flex flex-col gap-2">
                    <Skeleton className="w-18" />
                    <Skeleton className={field} />
                </div>
            </div>
            <div className="flex flex-col gap-2">
                <Skeleton className="w-22" />
                <Skeleton className="h-24 md:h-40" />
            </div>
            <div className="flex flex-col gap-2">
                <Skeleton className="w-14" />
                <div className="flex items-center gap-2">
                    <Skeleton className="size-10 shrink-0" />
                    <Skeleton className={`flex-1 ${field}`} />
                    <Skeleton className="size-11 shrink-0 md:size-10" />
                </div>
            </div>
        </div>
    );
}
