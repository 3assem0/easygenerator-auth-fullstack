import { Navigate, Outlet, useLocation } from 'react-router';
import { FullPageMessage } from '../components/FullPageMessage';
import { Spinner } from '../components/ui/Spinner';
import { useCurrentUser } from './use-auth';

function SessionGate({ children }: { children: (signedIn: boolean) => React.ReactNode }) {
  const { data: user, isPending, isError, refetch } = useCurrentUser();

  if (isPending) {
    return (
      <FullPageMessage>
        <Spinner className="size-6 text-indigo-600" label="Checking your session" />
      </FullPageMessage>
    );
  }

  if (isError) {
    return (
      <FullPageMessage>
        <p className="text-slate-700">We could not check your session.</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-3 font-medium text-indigo-600 hover:underline"
        >
          Try again
        </button>
      </FullPageMessage>
    );
  }

  return <>{children(Boolean(user))}</>;
}

/** Only for signed-in users; everyone else goes to sign-in and comes back afterwards. */
export function ProtectedRoute() {
  const location = useLocation();
  return (
    <SessionGate>
      {(signedIn) =>
        signedIn ? <Outlet /> : <Navigate to="/signin" replace state={{ from: location }} />
      }
    </SessionGate>
  );
}

/** Sign-in / sign-up pages: a signed-in user has nothing to do there. */
export function GuestRoute() {
  return (
    <SessionGate>{(signedIn) => (signedIn ? <Navigate to="/" replace /> : <Outlet />)}</SessionGate>
  );
}
