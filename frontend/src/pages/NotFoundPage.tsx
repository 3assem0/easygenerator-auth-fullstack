import { Link } from 'react-router';
import { FullPageMessage } from '../components/FullPageMessage';

export function NotFoundPage() {
  return (
    <FullPageMessage>
      <p className="text-sm font-semibold text-indigo-600">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-slate-900">Page not found</h1>
      <Link to="/" className="mt-4 font-medium text-indigo-600 hover:underline">
        Go to the application
      </Link>
    </FullPageMessage>
  );
}
