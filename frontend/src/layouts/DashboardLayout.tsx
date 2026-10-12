import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';

export default function DashboardLayout() {
  return (
    <div className="flex min-h-screen bg-surface">
      <Sidebar />
      <div className="flex-1 pl-[260px]">
        <TopBar />
        <main className="relative pt-16 w-full px-space-margin py-space-lg">
          <div className="flex flex-col w-full gap-y-space-lg max-w-[1480px] mx-auto pb-space-xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
