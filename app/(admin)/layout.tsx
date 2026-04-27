import Sidebar from '@/components/Sidebar';
import { ToastProvider } from '@/components/Toast';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <div className="min-h-screen bg-[#FAFAF8] flex">
        <Sidebar />
        <main className="flex-1 lg:ml-16 xl:ml-60 min-h-screen transition-all duration-200">
          <div className="p-6 lg:p-8 max-w-screen-2xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </ToastProvider>
  );
}
