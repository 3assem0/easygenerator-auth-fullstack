import { LockKeyhole, ShieldCheck, Sparkles, Zap } from 'lucide-react';

const highlights = [
  { icon: ShieldCheck, text: 'Passwords hashed with Argon2id' },
  { icon: LockKeyhole, text: 'Session kept in an httpOnly cookie' },
  { icon: Zap, text: 'Instant feedback while you type' },
];

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-full lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-2 text-lg font-semibold">
          <Sparkles aria-hidden="true" className="size-5" />
          Easygenerator Auth
        </div>
        <div>
          <h2 className="max-w-md text-4xl font-semibold leading-tight">
            Create, share and learn — starting with a secure account.
          </h2>
          <ul className="mt-8 space-y-3 text-indigo-100">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <Icon aria-hidden="true" className="size-5 text-indigo-200" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-indigo-200">Full Stack Test Task · Assem Ayman</p>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-white/10 blur-3xl"
        />
      </aside>

      <main className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-2 text-sm text-slate-600">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
