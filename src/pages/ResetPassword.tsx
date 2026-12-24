import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { authApi } from '../api/auth';
import { ApiError } from '../api/client';
import AuthLayout, { textLink } from '../auth/AuthLayout';
import { FormError, PasswordField, Submit, rules, useForm } from '../auth/fields';

export default function ResetPassword() {
  const token = useSearchParams()[0].get('token') ?? '';
  const form = useForm({ password: rules.newPassword });
  const navigate = useNavigate();
  const cache = useQueryClient();
  const reset = useMutation({
    mutationFn: authApi.resetPassword,
    onSuccess: () => { cache.setQueryData(['session'], null); navigate('/sign-in', { replace: true, state: { passwordChanged: true } }); },
  });
  const expired = !token || (reset.error instanceof ApiError && reset.error.code === 'invalid_token');

  if (expired) {
    return (
      <AuthLayout word="Oops" title="This link has expired" intro="Reset links work once and only for a short time." footer={<Link to="/sign-in" className={textLink}>Back to sign in</Link>}>
        <Link to="/forgot-password" className="btn btn-accent w-full">Get a new link</Link>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout word="Reset" title="Choose a new password">
      <form noValidate onSubmit={form.submit((v) => reset.mutate({ token, password: v.password }))} className="grid gap-5">
        {reset.error && <FormError>{reset.error.message}</FormError>}
        <PasswordField label="New password" autoComplete="new-password" meter {...form.bind('password')} />
        <Submit busy={reset.isPending}>{reset.isPending ? 'Saving' : 'Save new password'}</Submit>
      </form>
    </AuthLayout>
  );
}
