import { zodResolver } from '@hookform/resolvers/zod';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { normalizeHttpError } from '../api/httpClient';
import { useAuth } from '../hooks/useAuth';
import { authSchema, type AuthFormData } from '../schemas/authSchema';
import './LoginPage.scss';

interface LocationState {
  from?: { pathname: string; search?: string };
  message?: string;
}

export const LoginPage: React.FC = () => {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | null;

  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AuthFormData>({
    resolver: zodResolver(authSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/profile" replace />;
  }

  const onSubmit = async (data: AuthFormData) => {
    setServerError(null);
    try {
      await login(data);
      const targetPath = state?.from
        ? `${state.from.pathname}${state.from.search ?? ''}`
        : '/profile';
      navigate(targetPath, { replace: true });
    } catch (err) {
      setServerError(normalizeHttpError(err).message);
    }
  };

  const handleFillDemo = () => {
    setValue('username', 'emilys', { shouldValidate: true });
    setValue('password', 'emilyspass', { shouldValidate: true });
  };

  return (
    <div className="login-page">
      <div className="login-page__card">
        <h1 className="login-page__title">Вхід у Study Planner</h1>
        <p className="login-page__subtitle">
          Авторизуйтеся через DummyJSON API для керування завданнями та доступу
          до профілю.
        </p>

        {state?.message && (
          <div className="login-page__notice" role="status">
            {state.message}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="login-page__field">
            <label className="login-page__label" htmlFor="login-username">
              Ім&apos;я користувача (username)
            </label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              className={`login-page__input ${
                errors.username ? 'login-page__input--invalid' : ''
              }`}
              placeholder="emilys"
              disabled={isSubmitting}
              {...register('username')}
            />
            {errors.username && (
              <span className="login-page__error">
                {errors.username.message}
              </span>
            )}
          </div>

          <div className="login-page__field">
            <label className="login-page__label" htmlFor="login-password">
              Пароль
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              className={`login-page__input ${
                errors.password ? 'login-page__input--invalid' : ''
              }`}
              placeholder="••••••"
              disabled={isSubmitting}
              {...register('password')}
            />
            {errors.password && (
              <span className="login-page__error">
                {errors.password.message}
              </span>
            )}
          </div>

          {serverError && (
            <div className="login-page__server-error" role="alert">
              {serverError}
            </div>
          )}

          <button
            type="submit"
            className="login-page__submit-btn"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Виконується вхід...' : 'Увійти'}
          </button>
        </form>

        <div className="login-page__demo-box">
          <span>
            Тестовий акаунт: <code>emilys</code> / <code>emilyspass</code>
          </span>
          <button
            type="button"
            className="login-page__demo-btn"
            onClick={handleFillDemo}
          >
            Заповнити
          </button>
        </div>
      </div>
    </div>
  );
};
