import { BookOpen, LogOut } from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router';

import { navItems } from '@client/config/routes';

import { Avatar, AvatarFallback } from '../ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '../ui/sidebar';
import { useAuth } from '../../hooks/use-auth';
import { initialsOf } from '../../lib/format';

export function AppShell({ children }: { children: ReactNode }) {
  const { user, isAdmin, hasFeature, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  async function onLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  const itemsVisible = navItems.filter(
    (item) => (!item.adminOnly || isAdmin) && (!item.feature || hasFeature(item.feature)),
  );

  // `Intl.DateTimeFormat` returns everything in lowercase; only the first letter of the sentence is capitalized (CSS `capitalize` would capitalize every word).
  const dataFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  }).format(new Date());
  const today = dataFormatted.charAt(0).toUpperCase() + dataFormatted.slice(1);

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-2 px-6 py-7">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-primary">
              <BookOpen className="size-4" />
            </span>
            <div className="flex min-w-0 flex-col text-sidebar-foreground">
              <span
                className="truncate text-sm leading-tight font-semibold"
                title={user?.companyName}
              >
                {user?.companyName ?? 'Starter'}
              </span>
              <span className="text-xs leading-tight opacity-70">Multi-tenant starter</span>
            </div>
          </div>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              {itemsVisible.map((item) => {
                const active = location.pathname === item.path;
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.path}>
                    {active ? (
                      <span
                        aria-hidden
                        className="absolute inset-y-1 left-0 w-1 rounded-r bg-orange-600"
                      />
                    ) : null}
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      className="h-auto rounded-xl px-3 py-2.5"
                    >
                      <NavLink to={item.path}>
                        {Icon ? <Icon className="size-4" /> : null}
                        <span>{item.label}</span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton size="lg">
                <Avatar className="size-6">
                  <AvatarFallback className="bg-white text-primary">
                    {user ? initialsOf(user.name) : ''}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate">{user?.name}</span>
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" className="w-56">
              <DropdownMenuItem onSelect={() => void onLogout()}>
                <LogOut className="size-4" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarFooter>
      </Sidebar>

      {/* `asChild`: avoids a second <main> landmark (only one per document). */}
      <SidebarInset asChild>
        <div>
          <header className="flex items-center justify-between gap-4 border-b px-6 py-4">
            <div className="flex items-center gap-3">
              <SidebarTrigger className="-ml-1" />
              <span className="text-sm text-muted-foreground">{today}</span>
            </div>
            <div className="flex items-center gap-4">
              <Avatar className="size-8">
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {user ? initialsOf(user.name) : ''}
                </AvatarFallback>
              </Avatar>
            </div>
          </header>
          <main className="flex-1 p-6">{children}</main>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
