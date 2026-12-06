import Link from "next/link";
import { Logo } from "@/components/Logo";
import { requireUser } from "@/lib/auth/session";
import { logoutAction } from "../(auth)/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Logo href="/app" size={30} />
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden text-ink-soft sm:inline">{user.name || user.email}</span>
            <Link href="/app/account" className="text-ink-soft hover:text-ink">Account</Link>
            <Link href="/app/billing" className="text-ink-soft hover:text-ink">Billing</Link>
            <form action={logoutAction}>
              <button className="text-ink-soft hover:text-ink">Log out</button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">{children}</div>
    </div>
  );
}
