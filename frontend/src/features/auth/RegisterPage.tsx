/**
 * Registration page allowing new users to sign up as an attendee or organiser
 * (with optional organisation name) and Zod client-side validation.
 */

import { UserPlus } from 'lucide-react';
import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorAlert } from '@/components/ui/feedback';
import { Input, Label } from '@/components/ui/form-controls';
import { getErrorMessage } from '@/lib/apiClient';
import { cn } from '@/lib/utils';
import { useAuth } from './useAuth';

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  role: z.enum(['attendee', 'organiser']),
  organisationName: z.string().trim().max(150).optional(),
});

/** Account registration component rendered at /register. */
export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [role, setRole] = React.useState<'attendee' | 'organiser'>('attendee');
  const [organisationName, setOrganisationName] = React.useState('');
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string | undefined>>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const parsed = registerSchema.safeParse({
      fullName,
      email,
      password,
      role,
      organisationName:
        role === 'organiser' && organisationName.trim() ? organisationName : undefined,
    });

    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        fullName: flat.fullName?.[0],
        email: flat.email?.[0],
        password: flat.password?.[0],
        organisationName: flat.organisationName?.[0],
      });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const result = await register(parsed.data);
      navigate(result.user.role === 'organiser' ? '/organiser' : '/', { replace: true });
    } catch (error) {
      setServerError(getErrorMessage(error, 'Registration failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto flex max-w-lg flex-col justify-center px-4 py-12 sm:px-6">
      <Card>
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <UserPlus className="size-5" />
          </div>
          <CardTitle className="font-serif text-2xl">Create your Eventra account</CardTitle>
          <CardDescription>
            Join to discover and book live events—or host and sell tickets as an organiser.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {serverError ? <ErrorAlert message={serverError} className="mb-4" /> : null}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-foreground">Account type</legend>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    {
                      value: 'attendee',
                      title: 'Attendee',
                      desc: 'Discover & book tickets',
                    },
                    {
                      value: 'organiser',
                      title: 'Organiser',
                      desc: 'Create & manage events',
                    },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setRole(option.value)}
                    className={cn(
                      'rounded-lg border p-3 text-left transition-colors cursor-pointer',
                      role === option.value
                        ? 'border-primary bg-primary/10 text-foreground ring-1 ring-primary'
                        : 'border-border bg-card hover:bg-accent/50',
                    )}
                  >
                    <p className="text-sm font-semibold">{option.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{option.desc}</p>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="space-y-1.5">
              <Label htmlFor="reg-name">Full name</Label>
              <Input
                id="reg-name"
                type="text"
                autoComplete="name"
                placeholder="Ada Lovelace"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              {fieldErrors.fullName ? (
                <p className="text-xs text-destructive">{fieldErrors.fullName}</p>
              ) : null}
            </div>

            {role === 'organiser' ? (
              <div className="space-y-1.5">
                <Label htmlFor="reg-org">Organisation name (optional)</Label>
                <Input
                  id="reg-org"
                  type="text"
                  placeholder="Lovelace Live Events"
                  value={organisationName}
                  onChange={(e) => setOrganisationName(e.target.value)}
                />
                {fieldErrors.organisationName ? (
                  <p className="text-xs text-destructive">{fieldErrors.organisationName}</p>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="reg-email">Email address</Label>
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              {fieldErrors.email ? (
                <p className="text-xs text-destructive">{fieldErrors.email}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-password">Password</Label>
              <Input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              {fieldErrors.password ? (
                <p className="text-xs text-destructive">{fieldErrors.password}</p>
              ) : null}
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Creating account...' : 'Create account'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </section>
  );
}
