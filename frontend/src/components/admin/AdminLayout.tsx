import { LayoutDashboard, Newspaper, ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '../ui/sidebar';
import { useIsAdmin } from './adminAuth';
import { hasUnsavedChanges } from './unsavedChanges';

interface AdminLayoutProps {
  children: React.ReactNode;
  onNavigate: (screen: string, params?: any) => void;
  active: 'dashboard' | 'articles';
}

export function AdminLayout({ children, onNavigate, active }: AdminLayoutProps) {
  const { t } = useTranslation('adminArticles');
  const isAdmin = useIsAdmin();

  // Bug fix: sidebar navigation bypassed ArticleEditor's unsaved-changes
  // check entirely. Mirror the confirm that ArticleEditor's own back button
  // already does, using the shared flag ArticleEditor keeps up to date.
  const navigateWithConfirm = (screen: string, params?: any) => {
    if (hasUnsavedChanges() && !window.confirm(t('form.discardConfirm'))) return;
    onNavigate(screen, params);
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6 bg-background">
        <div className="max-w-md text-center rounded-2xl p-6 border bg-card">
          <h2 className="text-2xl font-semibold text-foreground mb-3">{t('accessDenied.title')}</h2>
          <p className="text-muted-foreground mb-4">{t('accessDenied.description')}</p>
          <button
            onClick={() => onNavigate('home')}
            className="px-4 py-2 rounded-full bg-primary text-primary-foreground"
          >
            {t('accessDenied.backHome')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell min-h-screen">
      <SidebarProvider>
        <Sidebar collapsible="icon">
          <SidebarHeader className="px-3 py-3">
            <span className="text-sm font-semibold text-sidebar-foreground">{t('header.title')}</span>
          </SidebarHeader>
          <SidebarContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive={active === 'dashboard'} onClick={() => navigateWithConfirm('admin-dashboard')}>
                  <LayoutDashboard />
                  <span>{t('sidebar.dashboard')}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton isActive={active === 'articles'} onClick={() => navigateWithConfirm('admin-articles')}>
                  <Newspaper />
                  <span>{t('sidebar.articles')}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarContent>
          <SidebarFooter className="px-3 py-3">
            <SidebarMenuButton onClick={() => navigateWithConfirm('bai-viet')}>
              <ArrowLeft />
              <span>{t('sidebar.backToSite')}</span>
            </SidebarMenuButton>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset>
          <div className="sticky top-0 z-10 flex items-center gap-2 border-b bg-background px-4 py-3">
            <SidebarTrigger />
          </div>
          <div className="p-6">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}

export default AdminLayout;
