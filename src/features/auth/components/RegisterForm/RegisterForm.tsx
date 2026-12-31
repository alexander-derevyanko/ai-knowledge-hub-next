'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';

import AuthLayout from '../AuthForm/AuthLayout';
import PasswordToggle from '../AuthForm/PasswordToggle';
import styles from '../AuthForm/AuthForm.module.css';
import type { RegisterCredentials } from '../../types/auth';
import { register as registerAccount } from '../../api/authApi';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<RegisterCredentials>({
    defaultValues: {
      name: '',
      email: '',
      password: '',
      organizationName: '',
    },
    mode: 'onTouched',
    reValidateMode: 'onChange',
  });

  const onSubmit = async (credentials: RegisterCredentials) => {
    clearErrors('root.server');

    try {
      await registerAccount(credentials);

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
      title="Create your account"
      description="Start building your personal AI Knowledge Hub"
      footer="Already have an account?"
      link="/login"
      linkText="Sign in"
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className={styles.form}>
        <div className={styles.field}>
          <label htmlFor="name">Full name</label>
          <input
            {...register('name', {
              required: 'Name is required',
              maxLength: {
                value: 100,
                message: 'Name must not exceed 100 characters',
              },
              validate: (value) => value.trim().length > 0 || 'Name is required',
              setValueAs: (value: string) => value.trim(),
            })}
            id="name"
            type="text"
            placeholder="John Doe"
            disabled={isSubmitting}
            autoComplete="name"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'name-error' : undefined}
          />
          {errors.name && (
            <span id="name-error" className={styles.fieldError} role="alert">
              {errors.name.message}
            </span>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor="email">Email</label>
          <input
            {...register('email', {
              required: 'Email is required',
              maxLength: {
                value: 254,
                message: 'Email must not exceed 254 characters',
              },
              pattern: {
                value: EMAIL_REGEX,
                message: 'Please enter a valid email address',
              },
              setValueAs: (value: string) => value.trim(),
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
                minLength: {
                  value: 8,
                  message: 'Password must contain at least 8 characters',
                },
                maxLength: {
                  value: 128,
                  message: 'Password must not exceed 128 characters',
                },
              })}
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Create a password"
              disabled={isSubmitting}
              autoComplete="new-password"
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

        <div className={styles.field}>
          <label htmlFor="organizationName">Organization name</label>
          <input
            {...register('organizationName', {
              required: 'Organization name is required',
              maxLength: {
                value: 100,
                message: 'Organization name must not exceed 100 characters',
              },
              validate: (value) => value.trim().length > 0 || 'Organization name is required',
              setValueAs: (value: string) => value.trim(),
            })}
            id="organizationName"
            type="text"
            placeholder="My Workspace"
            disabled={isSubmitting}
            autoComplete="organization"
            aria-invalid={!!errors.organizationName}
            aria-describedby={errors.organizationName ? 'organization-error' : undefined}
          />
          {errors.organizationName && (
            <span id="organization-error" className={styles.fieldError} role="alert">
              {errors.organizationName.message}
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
              Creating account...
            </span>
          ) : (
            'Create account'
          )}
        </button>
      </form>
    </AuthLayout>
  );
}
