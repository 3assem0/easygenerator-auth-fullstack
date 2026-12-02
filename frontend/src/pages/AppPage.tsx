import { LogOut, PartyPopper, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useCurrentUser, useLogout } from '../auth/use-auth';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';

export function AppPage() {
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();
  const logout = useLogout();

  const handleLogout = () =>
    logout.mutate(undefined, {
      onSuccess: () => navigate('/signin', { replace: true }),
    });

  return (
    <div className="min-h-full">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Sparkles aria-hidden="true" className="size-5 text-indigo-600" />
            Easygenerator Auth
          </div>
          <Button variant="secondary" onClick={handleLogout} loading={logout.isPending}>
            {!logout.isPending && <LogOut aria-hidden="true" className="size-4" />}
            Log out
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-16">
        {logout.isError && <Alert>Could not log out. Please try again.</Alert>}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-indigo-50">
            <PartyPopper aria-hidden="true" className="size-7 text-indigo-600" />
          </div>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight text-slate-900">
            Welcome to the application.
          </h1>
          {user && (
            <p className="mt-3 text-slate-600">
              Signed in as <span className="font-medium text-slate-900">{user.name}</span> (
              {user.email})
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
