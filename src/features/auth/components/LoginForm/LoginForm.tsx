'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';

import AuthLayout from '../AuthForm/AuthLayout';
import PasswordToggle from '../AuthForm/PasswordToggle';
import styles from '../AuthForm/AuthForm.module.css';
import type { LoginCredentials } from '../../types/auth';
import { login } from '../../api/authApi';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LoginCredentials>({
    defaultValues: {
      email: '',
      password: '',
    },
    mode: 'onTouched',
    reValidateMode: 'onChange',
  });

  useEffect(() => {
    clearErrors('root.server');
  }, [clearErrors]);

  const onSubmit = async (credentials: LoginCredentials) => {
    clearErrors('root.server');

    try {
      await login(credentials);

      reset();
      setShowPassword(false);

      router.replace('/dashboard');
    } catch (error) {
      setError('root.server', {
        type: 'server',
        message: error instanceof Error ? error.message : 'Something went wrong. Please try again.',
      });
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      description="Sign in to your AI Knowledge Hub"
      footer="Don't have an account?"
      link="/register"
      linkText="Sign up"
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className={styles.form}>
        <div className={styles.field}>
          <label htmlFor="email">Email</label>

          <input
            {...register('email', {
              required: 'Email is required',
              pattern: { value: EMAIL_REGEX, message: 'Please enter a valid email address' },
            })}
            id="email"
            type="email"
            placeholder="you@example.com"
            disabled={isSubmitting}
            autoComplete="email"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'email-error' : undefined}
          />

          {errors.email && (
            <span id="email-error" className={styles.fieldError} role="alert">
              {errors.email.message}
            </span>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor="password">Password</label>

          <div className={styles.passwordWrapper}>
            <input
              {...register('password', {
                required: 'Password is required',
              })}
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              disabled={isSubmitting}
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? 'password-error' : undefined}
            />

            <PasswordToggle
              visible={showPassword}
              disabled={isSubmitting}
              onToggle={() => setShowPassword((previous) => !previous)}
            />
          </div>

          {errors.password && (
            <span id="password-error" className={styles.fieldError} role="alert">
              {errors.password.message}
            </span>
          )}
        </div>

        {errors.root?.server && (
          <div className={styles.backendError} role="alert">
            {errors.root.server.message}
          </div>
        )}

        <button type="submit" className={styles.button} disabled={isSubmitting}>
          {isSubmitting ? (
            <span className={styles.loading}>
              <span className={styles.spinner} />
              Signing in...
            </span>
          ) : (
            'Sign in'
          )}
        </button>
      </form>
    </AuthLayout>
  );
}
