import { Header } from "@/components/layout/header";
import { LandingFrame } from "@/components/layout/landing-frame";
import { requireAuth } from "@/lib/auth";

export default async function MyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAuth();
  return (
    <LandingFrame>
      <Header tone="dark" />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </LandingFrame>
  );
}
