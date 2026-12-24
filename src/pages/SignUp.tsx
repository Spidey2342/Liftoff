import { Link } from 'react-router';
import { ApiError } from '../api/client';
import AuthLayout, { textLink } from '../auth/AuthLayout';
import { Field, FormError, PasswordField, Submit, rules, useForm } from '../auth/fields';
import { useSignUp } from '../auth/useAuth';

/** First name, in letters the pixel font can draw. */
const pixelName = (name: string) => name.trim().split(/\s+/)[0].normalize('NFD').replace(/[^a-z0-9]/gi, '').slice(0, 10);

export default function SignUp() {
  const form = useForm({ name: rules.name, email: rules.email, password: rules.newPassword });
  const signUp = useSignUp();
  const error = signUp.error;
  return (
    <AuthLayout word={pixelName(form.values.name) || 'Hello'} title="Create your account" footer={<>Already have one? <Link to="/sign-in" className={textLink}>Sign in</Link></>}>
      <form noValidate onSubmit={form.submit((v) => signUp.mutate({ ...v, name: v.name.trim(), email: v.email.trim() }))} className="grid gap-5">
        {error && <FormError>{error.message}{error instanceof ApiError && error.code === 'email_taken' && <> <Link to="/sign-in" className={textLink}>Sign in instead</Link></>}</FormError>}
        <Field label="Your name" autoComplete="name" maxLength={60} {...form.bind('name')} />
        <Field label="Email" type="email" autoComplete="email" {...form.bind('email')} />
        <PasswordField label="Password" autoComplete="new-password" meter {...form.bind('password')} />
        <Submit busy={signUp.isPending}>{signUp.isPending ? 'Creating account' : 'Create account'}</Submit>
      </form>
    </AuthLayout>
  );
}
