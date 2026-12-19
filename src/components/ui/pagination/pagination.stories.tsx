import { useState } from 'react';
import { Pagination } from '@/components/ui/pagination/pagination';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({
    component: Pagination,
    args: {
        page: 1,
        pageCount: 2,
        pageSize: 10,
        onPageChange: () => {},
        onPageSizeChange: () => {},
    },
    render: function Render(args) {
        const [page, setPage] = useState(args.page);
        const [pageSize, setPageSize] = useState(args.pageSize);

        return (
            <Pagination
                {...args}
                page={page}
                onPageChange={setPage}
                pageSize={pageSize}
                onPageSizeChange={setPageSize}
            />
        );
    },
});

export const Default = meta.story({});

export const ManyPages = meta.story({
    args: { page: 10, pageCount: 20 },
});
