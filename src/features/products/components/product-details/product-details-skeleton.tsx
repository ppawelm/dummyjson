import { Skeleton } from '@/components/ui/skeleton/skeleton';

/** Stands in for a `ProductDetails` while its product loads. It has the same layout, without the buttons. */
export function ProductDetailsSkeleton() {
    return (
        <div aria-hidden className="grid gap-4 md:grid-cols-2 md:gap-x-6">
            <Skeleton className="aspect-square h-auto w-full max-w-120 rounded-lg" />
            <div className="flex min-w-0 flex-col gap-6">
                <div className="flex flex-col gap-2">
                    <Skeleton className="h-5.5 w-20" />
                    <Skeleton className="h-8 w-32 md:h-9" />
                </div>
                <div className="flex flex-col gap-2">
                    <Skeleton className="h-5 w-20" />
                    <div className="flex flex-col gap-1">
                        <Skeleton />
                        <Skeleton className="md:hidden" />
                        <Skeleton className="w-60" />
                    </div>
                </div>
                <div className="flex flex-col gap-2">
                    <Skeleton className="h-7 w-16" />
                    <GreyDetailsRows />
                </div>
            </div>
        </div>
    );
}

/** Stands in for the five rows of facts. Each is as tall as a `DetailsRow`. */
export function GreyDetailsRows() {
    return (
        <div aria-hidden>
            {Array.from({ length: 5 }, (_, index) => (
                <div key={index} className="flex gap-4 border-b py-2">
                    <Skeleton className="h-5 w-30 shrink-0" />
                    <Skeleton className="h-5 w-40" />
                </div>
            ))}
        </div>
    );
}
