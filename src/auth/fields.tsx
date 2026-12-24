import { useId, useState, type ComponentProps, type FormEvent, type ReactNode } from 'react';
import { CircleNotchIcon, EyeIcon, EyeSlashIcon, WarningCircleIcon } from '@phosphor-icons/react';

type Props = Omit<ComponentProps<'input'>, 'id' | 'name'> & { name: string; label: string; error?: string; aside?: ReactNode; end?: ReactNode; below?: ReactNode };

export function Field({ label, error, aside, end, below, ...input }: Props) {
  const id = useId();
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between"><label htmlFor={id} className="font-semibold">{label}</label>{aside}</div>
      <div className={`flex items-center rounded-2xl bg-black/45 shadow-[inset_0_2px_10px_#000] ring-1 transition-shadow focus-within:ring-2 ${error ? 'ring-[#ff8297]' : 'ring-white/20 focus-within:ring-accent'}`}>
        <input id={id} {...input} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
          className="min-h-13 w-full min-w-0 rounded-2xl bg-transparent px-4 text-base outline-none placeholder:text-white/45" />
        {end}
      </div>
      {error ? <p id={`${id}-error`} className="mt-2 flex items-center gap-1.5 text-sm text-[#ff9aab]"><WarningCircleIcon weight="fill" size={16} className="shrink-0" aria-hidden />{error}</p> : below}
    </div>
  );
}

export function PasswordField({ meter, value, ...props }: Omit<Props, 'type' | 'end' | 'below' | 'value'> & { meter?: boolean; value: string }) {
  const [visible, setVisible] = useState(false);
  const Eye = visible ? EyeSlashIcon : EyeIcon;
  return (
    <Field {...props} value={value} type={visible ? 'text' : 'password'}
      end={<button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'} className="grid size-12 shrink-0 place-items-center text-white/75 hover:text-white"><Eye size={21} weight="fill" aria-hidden /></button>}
      below={meter && (
        <div className="mt-2.5 flex items-center gap-3">
          <span className="flex gap-1" aria-hidden>
            {Array.from({ length: 8 }, (_, i) => <span key={i} className={`size-3.5 rounded-[4px] transition-colors duration-300 ${i < value.length ? 'bg-accent shadow-[0_0_8px_var(--accent)]' : 'bg-white/12'}`} />)}
          </span>
          <span className="text-sm text-white/75">{value.length >= 8 ? 'Long enough' : 'At least 8 characters'}</span>
        </div>
      )} />
  );
}

export function Submit({ busy, children }: { busy: boolean; children: ReactNode }) {
  return <button type="submit" disabled={busy} className="btn btn-accent w-full disabled:opacity-75">{busy && <CircleNotchIcon weight="bold" size={20} className="animate-spin" aria-hidden />}{children}</button>;
}
export function FormError({ children }: { children: ReactNode }) {
  return <div role="alert" className="flex gap-2.5 rounded-2xl bg-[#ff5470]/16 p-4 text-[0.95rem] ring-1 ring-[#ff5470]/45"><WarningCircleIcon weight="fill" size={21} color="#ff8297" className="mt-px shrink-0" aria-hidden /><div>{children}</div></div>;
}

export const rules = {
  name: (v: string) => (v.trim() ? undefined : 'Tell us what to call you.'),
  email: (v: string) => (/^\S+@\S+\.\S+$/.test(v.trim()) ? undefined : 'Enter an email like you@example.com.'),
  newPassword: (v: string) => (v.length >= 8 ? undefined : 'Use at least 8 characters.'),
  password: (v: string) => (v ? undefined : 'Enter your password.'),
};

/** Small form helper: checks on submit, clears an error as you fix it, and moves focus to the first problem. */
export function useForm<K extends string>(checks: Record<K, (v: string) => string | undefined>, start: Partial<Record<K, string>> = {}) {
  const names = Object.keys(checks) as K[];
  const filled = (from: Partial<Record<K, string>>) => Object.fromEntries(names.map((n) => [n, from[n] ?? ''])) as Record<K, string>;
  const [values, setValues] = useState(() => filled(start));
  const [errors, setErrors] = useState<Partial<Record<K, string>>>({});
  const set = (name: K, value: string) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => ({ ...e, [name]: e[name] ? checks[name](value) : undefined }));
  };
  return {
    values, set,
    reset: (to: Partial<Record<K, string>> = {}) => { setValues(filled(to)); setErrors({}); },
    bind: (name: K) => ({ name, value: values[name], error: errors[name], onChange: (e: { target: { value: string } }) => set(name, e.target.value) }),
    submit: (go: (values: Record<K, string>) => void) => (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const found = Object.fromEntries(names.map((n) => [n, checks[n](values[n])])) as Partial<Record<K, string>>;
      setErrors(found);
      const first = names.find((n) => found[n]);
      if (first) (e.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus();
      else go(values);
    },
  };
}
