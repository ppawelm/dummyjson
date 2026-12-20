import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { PageTitle } from '@/components/layouts/page-title/page-title';
import { useListHref } from '@/app/navigation/use-list-href';
import { PageHeader } from '@/components/layouts/page-header/page-header';
import { DeleteProduct } from '@/features/products/components/delete-product/delete-product';
import { ProductDetails } from '@/features/products/components/product-details/product-details';
import { ProductDetailsSkeleton } from '@/features/products/components/product-details/product-details-skeleton';
import { ProductLoader } from '@/features/products/components/product-loader/product-loader';
import { ProductStatusBadge } from '@/features/products/components/product-status-badge/product-status-badge';
import { useCategories } from '@/features/products/hooks/use-categories';
import {
    useProductDetails,
    type ProductDetailsResult,
} from '@/features/products/hooks/use-product-details';
import type { ProductRow } from '@/features/products/model/product';
import { toProductId } from '@/features/products/model/product-id';

export function Component() {
    const id = toProductId(useParams().id);
    // Another product starts again, with its first image and without the copy of a deleted one.
    return <Details key={id} id={id} />;
}

function Details({ id }: { id: number }) {
    const navigate = useNavigate();
    const listHref = useListHref();
    const latest = useProductDetails(id);
    // A deleted product is "not found" at once, but the list can take a moment to open. Until then, the page shows what
    // it had. The copy goes away with the page.
    const [deleted, setDeleted] = useState<ProductDetailsResult | null>(null);
    const result = deleted ?? latest;
    const { product } = result;
    const title = product?.title ?? 'Product details';
    const { categoryName } = useCategories();
    const [productToDelete, setProductToDelete] = useState<ProductRow | null>(
        null,
    );

    function leaveForList() {
        setDeleted({
            ...latest,
            product: latest.product && { ...latest.product, saving: true },
        });
        // Takes the place of this page, so Back doesn't lead to the deleted product.
        void navigate(listHref, { replace: true });
    }

    return (
        <>
            <PageTitle title={title} />
            <PageHeader
                title={title}
                badge={
                    product?.status && (
                        <ProductStatusBadge status={product.status} />
                    )
                }
                back={{ to: listHref, label: 'Back to products' }}
            />
            <ProductLoader
                result={result}
                productsHref={listHref}
                skeleton={<ProductDetailsSkeleton />}
            >
                {(product) => (
                    <ProductDetails
                        product={product}
                        facts={result.facts}
                        factsPending={result.factsPending}
                        factsFailed={result.factsFailed}
                        onRetryFacts={result.refetch}
                        categoryName={categoryName(product.category)}
                        onDelete={() => setProductToDelete(product)}
                    />
                )}
            </ProductLoader>
            <DeleteProduct
                product={productToDelete}
                onConfirm={leaveForList}
                onClose={() => setProductToDelete(null)}
            />
        </>
    );
}
