import type { Metadata } from "next";
import { Account } from "@/components/account/Account";
import { Header } from "@/components/site/Header";
import { MobileNav } from "@/components/site/MobileNav";

export const metadata: Metadata = { title: "Mis citas", robots: { index: false, follow: false } };

export default function MisCitasPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-xl px-5 pb-28 pt-10">
        <Account />
      </main>
      <MobileNav />
    </>
  );
}
