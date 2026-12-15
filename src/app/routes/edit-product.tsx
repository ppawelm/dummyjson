import { useParams } from 'react-router';

export function Component() {
    const { id } = useParams();
    return <h1>Edit product {id}</h1>;
}
