import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';

import { RequestResetInput, type RequestResetInputType } from '@shared/dto';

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
import { useApiMutation } from '../../hooks/use-api';
import { authApi } from '../../api/auth.api';
import { AuthLayout } from './components/auth-layout';

export function ForgotPasswordPage() {
  const { mutate, loading } = useApiMutation(authApi.requestReset);
  const [sent, setSent] = useState(false);

  const form = useForm<RequestResetInputType>({
    resolver: zodResolver(RequestResetInput),
    defaultValues: { email: '' },
  });

  async function onSubmit(data: RequestResetInputType) {
    // Always "sent": the backend never reveals whether the e-mail exists (always 204).
    await mutate(data).catch(() => {});
    setSent(true);
  }

  return (
    <AuthLayout>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Forgot your password?</CardTitle>
          <CardDescription>We will send a reset link to your email.</CardDescription>
        </CardHeader>
        {sent ? (
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              If that email has an account, a password reset link has been sent. Check your inbox.
            </p>
            <Link to="/login" className="text-sm font-medium text-primary hover:underline">
              Back to sign in
            </Link>
          </CardContent>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" autoComplete="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
              <CardFooter className="flex flex-col gap-3">
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Sending...' : 'Send link'}
                </Button>
                <Link to="/login" className="text-sm text-muted-foreground hover:text-foreground">
                  Back to sign in
                </Link>
              </CardFooter>
            </form>
          </Form>
        )}
      </Card>
    </AuthLayout>
  );
}
