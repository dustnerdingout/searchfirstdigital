import { Logo } from "@/components/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-16">
      <div className="mb-8">
        <Logo size={40} />
      </div>
      <div className="card w-full max-w-sm p-7 shadow-[0_1px_0_#e9e1d6,0_12px_32px_-18px_rgba(23,30,32,0.25)]">{children}</div>
    </main>
  );
}
