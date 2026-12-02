import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';

import { ResetPasswordInput } from '@shared/dto';

import { Button } from '../../components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../../components/ui/form';
import { Input } from '../../components/ui/input';
import { ApiError, useApiMutation } from '../../hooks/use-api';
import { authApi } from '../../api/auth.api';
import { AuthLayout } from './components/auth-layout';

const NovaPasswordInput = ResetPasswordInput.pick({ newPassword: true });
type NovaPasswordInputType = { newPassword: string };

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const { mutate, loading } = useApiMutation(authApi.resetPassword);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  const form = useForm<NovaPasswordInputType>({
    resolver: zodResolver(NovaPasswordInput),
    defaultValues: { newPassword: '' },
  });

  async function onSubmit(data: NovaPasswordInputType) {
    setError(null);
    try {
      await mutate({ token, newPassword: data.newPassword });
      setCompleted(true);
      toast.success('Password reset successfully.');
    } catch (error) {
      setError(error instanceof ApiError ? error.message : 'Could not reset the password.');
    }
  }

  if (!token) {
    return (
      <AuthLayout>
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>Invalid link</CardTitle>
            <CardDescription>This reset link is incomplete or has expired.</CardDescription>
          </CardHeader>
          <CardFooter>
            <Link
              to="/forgot-password"
              className="text-sm font-medium text-primary hover:underline"
            >
              Request a new link
            </Link>
          </CardFooter>
        </Card>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Reset password</CardTitle>
          <CardDescription>Choose a new password with at least 8 characters.</CardDescription>
        </CardHeader>
        {completed ? (
          <CardContent>
            <Link to="/login" className="text-sm font-medium text-primary hover:underline">
              Go to sign in
            </Link>
          </CardContent>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="newPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>New password</FormLabel>
                      <FormControl>
                        <Input type="password" autoComplete="new-password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {error ? <p className="text-sm text-destructive">{error}</p> : null}
              </CardContent>
              <CardFooter>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Saving...' : 'Reset password'}
                </Button>
              </CardFooter>
            </form>
          </Form>
        )}
      </Card>
    </AuthLayout>
  );
}
