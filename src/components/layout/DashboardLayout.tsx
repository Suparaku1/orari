import { ReactNode } from 'react';
import { SidebarProvider, SidebarTrigger, SidebarInset } from '@/components/ui/sidebar';
import AppSidebar from './AppSidebar';
import Footer from '@/components/Footer';

interface DashboardLayoutProps {
  children: ReactNode;
}

const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  return (
    <SidebarProvider defaultOpen={true}>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <SidebarInset className="flex-1 flex flex-col">
          {/* Mobile header with trigger */}
          <header className="lg:hidden sticky top-0 z-50 flex items-center gap-4 border-b bg-card/80 backdrop-blur-xl px-4 py-3">
            <SidebarTrigger className="-ml-1" />
            <span className="font-semibold">Menu</span>
          </header>
          
          {/* Main content */}
          <main className="flex-1">
            {children}
          </main>
          
          <Footer />
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default DashboardLayout;
