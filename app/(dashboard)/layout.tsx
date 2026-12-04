import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Sidebar />
      <div className="md:pl-64">
        <Header />
        <main className="p-4 md:p-8">{children}</main>
      </div>
    </>
  );
}