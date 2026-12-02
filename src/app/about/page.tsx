import { Header } from "@/components/layout/header";
import { LandingFrame } from "@/components/layout/landing-frame";
import { getI18n } from "@/lib/i18n";

export default async function AboutPage() {
  const { t } = await getI18n();

  return (
    <LandingFrame>
      <Header tone="dark" />
      <main className="mx-auto w-full max-w-3xl px-4 py-12">
        <h1 className="text-3xl font-semibold tracking-tight text-white">{t.aboutPage.title}</h1>
        <p className="mt-4 text-lg text-white/85">{t.aboutPage.lead}</p>
        <p className="mt-3 text-sm leading-relaxed text-white/65">{t.aboutPage.body}</p>
      </main>
    </LandingFrame>
  );
}
