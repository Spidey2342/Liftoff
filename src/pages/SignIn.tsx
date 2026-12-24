import { Link, useLocation, useSearchParams } from 'react-router';
import { USING_DEMO_DATA } from '../api/client';
import AuthLayout, { textLink } from '../auth/AuthLayout';
import { Field, FormError, PasswordField, Submit, rules, useForm } from '../auth/fields';
import { useSignIn } from '../auth/useAuth';
import { CheckCircleIcon } from '@phosphor-icons/react';

export default function SignIn() {
  const form = useForm({ email: rules.email, password: rules.password });
  const signIn = useSignIn();
  const changed = (useLocation().state as { passwordChanged?: boolean } | null)?.passwordChanged;
  const deleted = useSearchParams()[0].has('deleted');
  const news = changed ? 'Password changed. Sign in with the new one.' : deleted ? 'Your account and everything in it is gone. Thanks for flying with us.' : null;
  const enterDemo = async () => {
    const { DEMO_LOGIN } = await import('../mocks/auth');
    signIn.mutate(DEMO_LOGIN);
  };
  return (
    <AuthLayout word="Hello" title="Welcome back" footer={<>New here? <Link to="/sign-up" className={textLink}>Create an account</Link></>}>
      <form noValidate onSubmit={form.submit((v) => signIn.mutate({ ...v, email: v.email.trim() }))} className="grid gap-5">
        {signIn.error ? <FormError>{signIn.error.message}</FormError>
          : news && <p role="status" className="flex items-center gap-2.5 rounded-2xl bg-white/10 p-4"><CheckCircleIcon weight="fill" size={21} className="shrink-0 text-accent" aria-hidden />{news}</p>}
        <Field label="Email" type="email" autoComplete="email" {...form.bind('email')} />
        <PasswordField label="Password" autoComplete="current-password" {...form.bind('password')} />
        <Submit busy={signIn.isPending}>{signIn.isPending ? 'Signing in' : 'Sign in'}</Submit>
        <Link to="/forgot-password" className="mx-auto flex min-h-11 items-center text-white/80 underline underline-offset-4 hover:text-white">Forgot your password?</Link>
        {USING_DEMO_DATA && <button type="button" onClick={enterDemo} disabled={signIn.isPending} className="btn -mt-3 bg-white/12 hover:bg-white/20">Use the demo account</button>}
      </form>
    </AuthLayout>
  );
}
