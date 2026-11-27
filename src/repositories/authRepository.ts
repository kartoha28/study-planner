import { httpClient } from '../api/httpClient';
import type { AuthResponse, LoginCredentials, User } from '../types/auth';

export const authRepository = {
  async login(
    credentials: LoginCredentials,
    signal?: AbortSignal,
  ): Promise<AuthResponse> {
    return httpClient.post<AuthResponse>(
      '/auth/login',
      {
        username: credentials.username,
        password: credentials.password,
        expiresInMins: 60,
      },
      { signal },
    );
  },

  async getMe(signal?: AbortSignal): Promise<User> {
    return httpClient.get<User>('/auth/me', {
      signal,
      requiresAuth: true,
    });
  },
};
