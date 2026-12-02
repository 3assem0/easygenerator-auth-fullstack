import { Check, Circle } from 'lucide-react';
import { PASSWORD_RULES } from '../lib/auth-rules';

/** Live feedback while typing, so users see the rules before they hit an error. */
export function PasswordChecklist({ password }: { password: string }) {
  return (
    <ul
      className="mt-2 grid grid-cols-1 gap-1 text-xs sm:grid-cols-2"
      aria-label="Password requirements"
    >
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(password);
        const Icon = met ? Check : Circle;
        return (
          <li
            key={rule.id}
            data-met={met}
            className={`flex items-center gap-1.5 transition-colors ${met ? 'text-emerald-600' : 'text-slate-500'}`}
          >
            <Icon aria-hidden="true" className="size-3.5" />
            {rule.label}
            <span className="sr-only">{met ? '(met)' : '(not met)'}</span>
          </li>
        );
      })}
    </ul>
  );
}
