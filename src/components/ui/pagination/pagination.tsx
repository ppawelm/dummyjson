import { useId } from 'react';
import { Button } from '@/components/ui/button/button';
import { getPageNumbers } from '@/components/ui/pagination/get-page-numbers';
import { Select } from '@/components/ui/select/select';
import { Text } from '@/components/ui/text/text';

type PaginationProps = {
    /** Counts from 1. */
    page: number;
    /** From the filtered total, not the server's. */
    pageCount: number;
    onPageChange: (page: number) => void;
    pageSize: number;
    pageSizeOptions?: number[];
    onPageSizeChange: (pageSize: number) => void;
};

/** Moves between pages of a list. Phones get "Page 1 of 2", larger screens get page numbers. */
function Pagination({
    page,
    pageCount,
    onPageChange,
    pageSize,
    pageSizeOptions = [10, 20, 50],
    onPageSizeChange,
}: PaginationProps) {
    const pageSizeId = useId();

    return (
        <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="hidden items-center gap-2 md:flex">
                <Text
                    tag="label"
                    htmlFor={pageSizeId}
                    className="whitespace-nowrap text-muted-foreground"
                >
                    Rows per page
                </Text>
                <Select
                    id={pageSizeId}
                    className="w-20"
                    value={pageSize}
                    onChange={(event) =>
                        onPageSizeChange(Number(event.target.value))
                    }
                >
                    {pageSizeOptions.map((option) => (
                        <option key={option}>{option}</option>
                    ))}
                </Select>
            </div>
            <nav
                aria-label="Pagination"
                className="flex w-full items-center justify-between gap-2 md:w-auto"
            >
                {/* `aria-disabled` keeps the focus here when the first or last page is reached. */}
                <Button
                    variant="outline"
                    aria-disabled={page <= 1}
                    onClick={() => onPageChange(page - 1)}
                >
                    Previous
                </Button>
                <span className="md:hidden">
                    Page {page} of {pageCount}
                </span>
                <ul className="hidden items-center gap-2 md:flex">
                    {getPageNumbers(page, pageCount).map((number, index) =>
                        number === null ? (
                            <li key={`gap-${index}`} aria-hidden>
                                …
                            </li>
                        ) : (
                            <li key={number}>
                                <Button
                                    variant="outline"
                                    size="square"
                                    aria-label={`Page ${number}`}
                                    aria-current={
                                        number === page ? 'page' : undefined
                                    }
                                    className="aria-[current=page]:border-2 aria-[current=page]:border-ring aria-[current=page]:bg-muted"
                                    onClick={() => onPageChange(number)}
                                >
                                    {number}
                                </Button>
                            </li>
                        ),
                    )}
                </ul>
                <Button
                    variant="outline"
                    aria-disabled={page >= pageCount}
                    onClick={() => onPageChange(page + 1)}
                >
                    Next
                </Button>
            </nav>
        </div>
    );
}

export { Pagination };
