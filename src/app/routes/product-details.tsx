import { useParams } from 'react-router';
import { PageTitle } from '@/app/page-title';

export function Component() {
    const { id } = useParams();
    return (
        <>
            <PageTitle title="Product details" />
            <h1>Product {id}</h1>
        </>
    );
}
