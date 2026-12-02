import { Plus } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Skeleton } from '../../../components/ui/skeleton';
import { Switch } from '../../../components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import { useApiMutation, useApiQuery } from '../../../hooks/use-api';
import { usersApi } from '../../../api/users.api';
import { NewUserDialog } from './new-user-dialog';

const ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Admin',
  SUPERVISOR: 'Supervisor',
  MEMBER: 'Member',
};

export function UsersTab() {
  const { data: users, loading, refetch } = useApiQuery(usersApi.list, undefined);
  const { mutate: update } = useApiMutation(usersApi.update);
  const [dialogOpen, setDialogOpen] = useState(false);

  async function onToggleActive(id: string, active: boolean) {
    await update({ id, data: { active } });
    void refetch();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        {users ? (
          <p className="text-sm text-muted-foreground">{users.length} user(s)</p>
        ) : (
          <Skeleton className="h-4 w-24" />
        )}
        <Button size="sm" onClick={() => setDialogOpen(true)}>
          <Plus className="size-4" />
          New user
        </Button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-12 rounded-lg" />
          ))}
        </div>
      ) : null}

      {users && users.length > 0 ? (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-right">Active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.name}</TableCell>
                  <TableCell className="text-muted-foreground">{user.email}</TableCell>
                  <TableCell>
                    <Badge variant={user.role === 'ADMIN' ? 'default' : 'secondary'}>
                      {ROLE_LABEL[user.role] ?? user.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Switch
                      checked={user.active}
                      onCheckedChange={(active) => void onToggleActive(user.id, active)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}

      <NewUserDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={() => void refetch()}
      />
    </div>
  );
}
