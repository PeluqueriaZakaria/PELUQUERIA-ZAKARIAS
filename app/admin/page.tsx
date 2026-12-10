import type { Metadata } from "next";
import { AdminApp } from "@/components/admin/AdminApp";
import { asset } from "@/lib/asset";

export const metadata: Metadata = { title: "Panel", manifest: asset("/admin.webmanifest"), appleWebApp: { capable: true, title: "Panel Zakarias", statusBarStyle: "default" }, robots: { index: false, follow: false } };

export default function AdminPage() {
  return <AdminApp />;
}
