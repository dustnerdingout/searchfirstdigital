import { Logo } from "@/components/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-mist px-4 py-16">
      <div className="mb-8">
        <Logo size={40} />
      </div>
      <div className="card w-full max-w-sm p-8 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_-12px_rgba(0,0,0,0.08)]">{children}</div>
    </main>
  );
}
