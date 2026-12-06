import Sidebar from "./Sidebar";
import Header from "./Header";
import BottomNav from "./BottomNav";

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Sidebar />

      <div className="min-w-0 lg:pl-64">
        <Header />
        <main className="min-w-0 p-4 pb-20 sm:p-6 sm:pb-20 lg:p-8 lg:pb-8">
          {children}
        </main>
      </div>

      <BottomNav />
    </>
  );
}