import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { CompanySettingsInput, type CompanySettingsInputType } from '@shared/dto';

import { Button } from '../../../components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../../../components/ui/form';
import { Input } from '../../../components/ui/input';
import { useAuth } from '../../../hooks/use-auth';

export function GeneralTab() {
  const { user, updateCompanyName } = useAuth();
  const form = useForm<CompanySettingsInputType>({
    resolver: zodResolver(CompanySettingsInput),
    defaultValues: { companyName: user?.companyName ?? 'Starter' },
  });

  async function onSubmit({ companyName }: CompanySettingsInputType) {
    await updateCompanyName(companyName);
    toast.success('Company name updated.');
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="max-w-lg space-y-4 rounded-lg border p-4"
      >
        <FormField
          control={form.control}
          name="companyName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Company name</FormLabel>
              <FormControl>
                <Input {...field} maxLength={80} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Saving...' : 'Save'}
        </Button>
      </form>
    </Form>
  );
}
