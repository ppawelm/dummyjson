import { Link } from 'react-router';
import { paths } from '@/config/paths';

export function Component() {
    return (
        <main>
            <h1>Page not found</h1>
            <p>The page you are looking for does not exist or has moved.</p>
            <Link to={paths.products}>Back to products</Link>
        </main>
    );
}
