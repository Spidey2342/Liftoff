import { api } from './client';

export interface User { id: string; name: string; email: string }

export const authApi = {
  session: () => api<{ user: User | null }>('GET', '/auth/session'),
  signUp: (input: { name: string; email: string; password: string }) => api<{ user: User }>('POST', '/auth/sign-up', input),
  signIn: (input: { email: string; password: string }) => api<{ user: User }>('POST', '/auth/sign-in', input),
  signOut: () => api<void>('POST', '/auth/sign-out'),
  updateName: (input: { name: string }) => api<{ user: User }>('PATCH', '/me', input),
  changeEmail: (input: { email: string; password: string }) => api<{ user: User }>('POST', '/me/email', input),
  changePassword: (input: { current: string; next: string }) => api<void>('POST', '/me/password', input),
  deleteAccount: (input: { password: string }) => api<void>('POST', '/me/delete', input),
  /** `demoToken` only comes from the mock API, which has no way to send an email. */
  forgotPassword: (input: { email: string }) => api<{ demoToken?: string }>('POST', '/auth/forgot-password', input),
  resetPassword: (input: { token: string; password: string }) => api<void>('POST', '/auth/reset-password', input),
};
