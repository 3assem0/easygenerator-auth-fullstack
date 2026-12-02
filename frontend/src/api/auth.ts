import type { SignInValues, SignUpValues } from '../lib/schemas';
import { apiRequest } from './client';

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export const authApi = {
  signUp: (values: SignUpValues) =>
    apiRequest<User>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(values),
    }),

  signIn: (values: SignInValues) =>
    apiRequest<User>('/auth/signin', {
      method: 'POST',
      body: JSON.stringify(values),
    }),

  logout: () => apiRequest<void>('/auth/logout', { method: 'POST' }),

  me: () => apiRequest<User>('/users/me'),
};
