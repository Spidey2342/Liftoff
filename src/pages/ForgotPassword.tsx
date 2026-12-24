import { useMutation } from '@tanstack/react-query';
import { Link } from 'react-router';
import { authApi } from '../api/auth';
import AuthLayout, { textLink } from '../auth/AuthLayout';
import { Field, FormError, Submit, rules, useForm } from '../auth/fields';

export default function ForgotPassword() {
  const form = useForm({ email: rules.email });
  const ask = useMutation({ mutationFn: authApi.forgotPassword });
  const footer = <Link to="/sign-in" className={textLink}>Back to sign in</Link>;

  if (ask.isSuccess) {
    return (
      <AuthLayout word="Sent" title="Check your email" footer={footer}
        intro={<>If <strong className="break-all text-white">{form.values.email.trim()}</strong> has an account, a reset link is on its way.</>}>
        {ask.data?.demoToken && (
          <div className="mb-4 rounded-2xl bg-white/8 p-4">
            <p className="text-white/80">The demo can’t send email, so here’s the link it would contain.</p>
            <Link to={`/reset-password?token=${ask.data.demoToken}`} className="btn btn-accent mt-4 w-full">Open the reset link</Link>
          </div>
        )}
        <button onClick={() => ask.reset()} className="btn w-full bg-white/12 hover:bg-white/20">Use a different email</button>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout word="Reset" title="Reset your password" intro="Enter your email and we’ll send you a link to choose a new one." footer={footer}>
      <form noValidate onSubmit={form.submit((v) => ask.mutate({ email: v.email.trim() }))} className="grid gap-5">
        {ask.error && <FormError>{ask.error.message}</FormError>}
        <Field label="Email" type="email" autoComplete="email" {...form.bind('email')} />
        <Submit busy={ask.isPending}>{ask.isPending ? 'Sending link' : 'Send reset link'}</Submit>
      </form>
    </AuthLayout>
  );
}
