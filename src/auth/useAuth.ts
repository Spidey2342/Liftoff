import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi, type User } from '../api/auth';

const KEY = ['session'];

export function useSession() {
  const q = useQuery({ queryKey: KEY, queryFn: async () => (await authApi.session()).user, staleTime: Infinity });
  return { user: q.data ?? null, isLoading: q.isPending, failed: q.isError, retry: q.refetch };
}

function useEnter<T>(fn: (input: T) => Promise<{ user: User }>) {
  const cache = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: ({ user }) => cache.setQueryData(KEY, user) });
}
export const useSignUp = () => useEnter(authApi.signUp);
export const useSignIn = () => useEnter(authApi.signIn);

export function useSignOut() {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: authApi.signOut,
    // Clear everything, so the next person on this device sees none of it.
    onSuccess: () => {
      cache.setQueryData(KEY, null);
      cache.removeQueries({ predicate: (q) => q.queryKey[0] !== KEY[0] });
    },
  });
}
