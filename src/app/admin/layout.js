'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '../../components/ui/sidebar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { 
  LayoutDashboard,
  Users,
  BookOpen,
  Settings,
  Trophy,
  Plus,
  Bell,
  LogOut,
  User,
  HelpCircle,
  Crown,
  Receipt,
  Wallet,
  FileText,
  FolderOpen,
  CreditCard,
  Smartphone,
  Trash2
} from 'lucide-react';
import ProtectedRoute from '../../components/ProtectedRoute';
import { NotificationBell } from '../../components/NotificationBell';

const navigation = [
  { 
    name: 'Dashboard', 
    href: '/admin', 
    icon: LayoutDashboard,
    description: 'Main dashboard overview'
  },
  { 
    name: 'Users', 
    href: '/admin/users', 
    icon: Users,
    description: 'Manage user accounts and profiles'
  },
  { 
    name: 'Categories', 
    href: '/admin/categories', 
    icon: Settings,
    description: 'Quiz categories and subjects'
  },
  { 
    name: 'Quizzes', 
    href: '/admin/quizzes', 
    icon: BookOpen,
    description: 'Manage quiz content and settings'
  },
  { 
    name: 'Questions', 
    href: '/admin/questions', 
    icon: HelpCircle,
    description: 'Quiz questions and answers'
  },
  { 
    name: 'Quiz Attempts', 
    href: '/admin/quiz-attempts', 
    icon: Trophy,
    description: 'User quiz attempts and scores'
  },
  { 
    name: 'Transactions', 
    href: '/admin/transactions', 
    icon: Receipt,
    description: 'Financial transactions and payments'
  },
  { 
    name: 'Wallets', 
    href: '/admin/wallets', 
    icon: Wallet,
    description: 'User wallets and balances'
  },
  { 
    name: 'Subscriptions', 
    href: '/admin/subscriptions', 
    icon: CreditCard,
    description: 'Manage subscription plans and users'
  },
  { 
    name: 'Blogs', 
    href: '/admin/blogs', 
    icon: FileText,
    description: 'Manage blog content and articles'
  },
  { 
    name: 'Blog Categories', 
    href: '/admin/blog-categories', 
    icon: FolderOpen,
    description: 'Organize blog categories'
  },
  { 
    name: 'Notifications', 
    href: '/admin/notifications', 
    icon: Bell,
    description: 'View and manage all notifications'
  },
  { 
    name: 'App Download', 
    href: '/admin/app-download', 
    icon: Smartphone,
    description: 'Manage APK download for Razorpay verification'
  },
  { 
    name: 'Configurations', 
    href: '/admin/configs', 
    icon: Settings,
    description: 'Manage API keys and app configurations'
  },
  { 
    name: 'Deleted Accounts', 
    href: '/admin/deleted-accounts', 
    icon: Trash2,
    description: 'View deleted user accounts'
  },
];

function AppSidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  const handleLogout = async () => {
    await signOut({ callbackUrl: '/login' });
  };

  return (
    <Sidebar variant="inset">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-4 py-2">
          <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Crown className="size-4" />
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-semibold">PadhAQ Admin</span>
            <span className="truncate text-xs text-muted-foreground">Management Panel</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigation.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <SidebarMenuItem key={item.name}>
                    <SidebarMenuButton asChild isActive={isActive}>
                      <Link href={item.href}>
                        <item.icon />
                        <span>{item.name}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                  <Avatar className="h-8 w-8 rounded-lg">
                    <AvatarImage src="" alt={session?.user?.name || 'Admin'} />
                    <AvatarFallback className="rounded-lg">
                      {session?.user?.name?.charAt(0) || 'A'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">{session?.user?.name || 'Admin'}</span>
                    <span className="truncate text-xs">{session?.user?.role || 'Administrator'}</span>
                  </div>
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
                side="bottom"
                align="end"
                sideOffset={4}
              >
                <DropdownMenuLabel className="p-0 font-normal">
                  <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <Avatar className="h-8 w-8 rounded-lg">
                      <AvatarImage src="" alt={session?.user?.name || 'Admin'} />
                      <AvatarFallback className="rounded-lg">
                        {session?.user?.name?.charAt(0) || 'A'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold">{session?.user?.name || 'Admin'}</span>
                      <span className="truncate text-xs">{session?.user?.phone || 'Administrator'}</span>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <User />
                  Account
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Settings />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export default function AdminLayout({ children }) {

  return (
    <ProtectedRoute requireAuth={true}>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
            <div className="flex items-center gap-2 px-4">
              <SidebarTrigger className="-ml-1" />
              <div className="h-4 w-px bg-sidebar-border" />
              <h1 className="text-lg font-semibold">Admin Dashboard</h1>
            </div>

            <div className="ml-auto flex items-center gap-2 px-4">
              {/* Notifications */}
              <NotificationBell />
            </div>
          </header>

          <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </ProtectedRoute>
  );
}