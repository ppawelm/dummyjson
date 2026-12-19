import { Card } from '@/components/ui/card/card';
import { Skeleton } from '@/components/ui/skeleton/skeleton';

/** Stands in for a `ProductCard` while the list loads. */
export function ProductCardSkeleton() {
    return (
        <Card aria-hidden className="flex flex-col gap-4">
            <div className="flex gap-4">
                <Skeleton className="size-18 shrink-0" />
                <div className="flex flex-1 flex-col gap-3 py-1">
                    <Skeleton className="h-5 w-35 max-w-full" />
                    <Skeleton className="w-20" />
                    <Skeleton className="w-15" />
                </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
                <Skeleton className="h-11 md:h-10" />
                <Skeleton className="h-11 md:h-10" />
            </div>
        </Card>
    );
}
