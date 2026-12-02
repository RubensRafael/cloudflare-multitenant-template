import { useEffect, useState, type FormEvent } from 'react';

import type { SysAdminOutputType } from '@shared/dto';

import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { PasswordInput } from '../../components/common/password-input';
import { ApiError, useApiLazyQuery, useApiMutation, useApiQuery } from '../../hooks/use-api';
import { sysAdminApi } from '../../api/sys-admin.api';

/** Standalone mode: no `AuthProvider`/`AppShell`; one route (`/sys-admin`) handles login and everything else. */
export function SysAdminPage() {
  const [sysAdmin, setSysAdmin] = useState<SysAdminOutputType | null | undefined>(undefined);
  const { execute: checkSession } = useApiLazyQuery(sysAdminApi.me);

  useEffect(() => {
    checkSession()
      .then(setSysAdmin)
      .catch(() => setSysAdmin(null));
  }, []);

  if (sysAdmin === undefined) {
    return <Centered>Loading...</Centered>;
  }

  if (!sysAdmin) {
    return <ScreenLogin onLogin={setSysAdmin} />;
  }

  return <Panel sysAdmin={sysAdmin} onLogout={() => setSysAdmin(null)} />;
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 text-sm text-muted-foreground">
      {children}
    </div>
  );
}

function ScreenLogin({ onLogin }: { onLogin: (sysAdmin: SysAdminOutputType) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { mutate: login, loading } = useApiMutation(sysAdminApi.login, { silent: true });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const { sysAdmin } = await login({ email, password });
      onLogin(sysAdmin);
    } catch (error) {
      setError(error instanceof ApiError ? error.message : 'Could not sign in.');
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Sys Admin</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sysadmin-email">E-mail</Label>
              <Input
                id="sysadmin-email"
                type="email"
                autoFocus
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sysadmin-password">Password</Label>
              <PasswordInput
                id="sysadmin-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in...' : 'Login'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function Panel({ sysAdmin, onLogout }: { sysAdmin: SysAdminOutputType; onLogout: () => void }) {
  const { mutate: logout } = useApiMutation(sysAdminApi.logout, { silent: true });

  async function handleLogout() {
    try {
      await logout();
    } finally {
      onLogout();
    }
  }

  return (
    <div className="min-h-screen bg-muted/30 p-6">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">Sys Admin</h1>
            <p className="text-sm text-muted-foreground">{sysAdmin.email}</p>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            Logout
          </Button>
        </div>

        <Tabs defaultValue="users">
          <TabsList>
            <TabsTrigger value="users">Sys Admins</TabsTrigger>
            <TabsTrigger value="tenants">Tenants</TabsTrigger>
            <TabsTrigger value="features">Features</TabsTrigger>
          </TabsList>
          <TabsContent value="users">
            <TabUsers />
          </TabsContent>
          <TabsContent value="tenants">
            <TabTenants />
          </TabsContent>
          <TabsContent value="features">
            <TabFeatures />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function TabUsers() {
  const { data: sysAdmins, loading, refetch } = useApiQuery(sysAdminApi.listUsers, undefined);
  const { mutate: create, loading: creating } = useApiMutation(sysAdminApi.createUser);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    try {
      await create({ email, password });
      setEmail('');
      setPassword('');
      refetch();
    } catch {
      // useApiMutation already shows the error toast
    }
  }

  return (
    <div className="mt-4 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">New sys admin</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onCreate} className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="new-sysadmin-email">E-mail</Label>
              <Input
                id="new-sysadmin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-sysadmin-password">Password</Label>
              <Input
                id="new-sysadmin-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={creating}>
              {creating ? 'Creating...' : 'Create'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sys admins</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>E-mail</TableHead>
                  <TableHead>Created at</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(sysAdmins ?? []).map((sa) => (
                  <TableRow key={sa.id}>
                    <TableCell>{sa.email}</TableCell>
                    <TableCell>{new Date(sa.createdAt).toLocaleString('en-US')}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function TabTenants() {
  const {
    data: tenants,
    loading: loading,
    refetch,
  } = useApiQuery(sysAdminApi.listTenants, undefined);
  const { mutate: create, loading: creating } = useApiMutation(sysAdminApi.createTenant);
  const { mutate: update, loading: updating } = useApiMutation(sysAdminApi.updateTenant);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [email, setEmail] = useState('');

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    try {
      await create({
        name,
        slug,
        administrator: { name: 'Initial administrator', email },
      });
      setName('');
      setSlug('');
      setEmail('');
      await refetch();
    } catch {
      /* the hook shows the error */
    }
  }

  async function toggleStatus(id: string, status: 'ACTIVE' | 'SUSPENDED') {
    try {
      await update({ id, data: { status } });
      await refetch();
    } catch {
      /* the hook shows the error */
    }
  }

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle className="text-base">Tenants</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onCreate} className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="tenant-name">Workspace</Label>
            <Input
              id="tenant-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tenant-slug">Slug</Label>
            <Input
              id="tenant-slug"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tenant-email">Admin e-mail</Label>
            <Input
              id="tenant-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={creating}>
            {creating ? 'Creating...' : 'Create tenant'}
          </Button>
        </form>
        {loading ? (
          <p className="mt-3 text-sm text-muted-foreground">Loading...</p>
        ) : (
          <Table className="mt-4">
            <TableHeader>
              <TableRow>
                <TableHead>Workspace</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {(tenants ?? []).map((tenant) => (
                <TableRow key={tenant.id}>
                  <TableCell>{tenant.name}</TableCell>
                  <TableCell>
                    <code>{tenant.slug}</code>
                  </TableCell>
                  <TableCell>{tenant.status}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={updating}
                      onClick={() =>
                        void toggleStatus(
                          tenant.id,
                          tenant.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                        )
                      }
                    >
                      {tenant.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

/** `listTenants` already returns `features`, so toggling a single cell only redoes that fetch. */
function TabFeatures() {
  const {
    data: tenants,
    loading: loadingTenants,
    refetch: refetchTenants,
  } = useApiQuery(sysAdminApi.listTenants, undefined);
  const { data: catalog, loading: loadingCatalog } = useApiQuery(
    sysAdminApi.listFeatures,
    undefined,
  );
  const { mutate: toggle, loading: toggling } = useApiMutation(sysAdminApi.toggleFeature, {
    silent: true,
  });
  const [error, setError] = useState<string | null>(null);

  async function onToggle(tenantId: string, key: string, enabled: boolean) {
    setError(null);
    try {
      await toggle({ tenantId, key, data: { enabled } });
      await refetchTenants();
    } catch (error) {
      setError(error instanceof ApiError ? error.message : 'Could not update the feature.');
    }
  }

  const loading = loadingTenants || loadingCatalog;

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle className="text-base">Features per tenant</CardTitle>
      </CardHeader>
      <CardContent>
        {error ? <p className="mb-3 text-sm text-destructive">{error}</p> : null}
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Workspace</TableHead>
                {(catalog ?? []).map((feature) => (
                  <TableHead key={feature.key} title={feature.description}>
                    {feature.name}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {(tenants ?? []).map((tenant) => (
                <TableRow key={tenant.id}>
                  <TableCell>{tenant.name}</TableCell>
                  {(catalog ?? []).map((feature) => {
                    const enabled = tenant.features.includes(feature.key);
                    return (
                      <TableCell key={feature.key}>
                        <Button
                          variant={enabled ? 'default' : 'outline'}
                          size="sm"
                          disabled={toggling}
                          onClick={() => void onToggle(tenant.id, feature.key, !enabled)}
                        >
                          {enabled ? 'Enabled' : 'Disabled'}
                        </Button>
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
