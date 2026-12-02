import { requireAuth } from "@/lib/auth";
import { personName } from "@/lib/person";
import { getI18n } from "@/lib/i18n";
import { ProfileForm } from "./profile-form";

export default async function MySettingsPage() {
  const user = await requireAuth();
  const { t } = await getI18n();

  const roleLabel =
    user.role === "ADMIN"
      ? t.menu.roleAdmin
      : user.role === "ORGANIZER"
        ? t.menu.roleOrganizer
        : t.menu.roleStudent;

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
      <div
        className="rounded-xl border border-white/12 bg-[#161717] p-6 sm:p-8"
        style={{ backgroundColor: "#161717", color: "#ffffff" }}
      >
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#cfff04] text-xl font-bold text-black">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-white">{t.my.settings}</h1>
          <p className="mt-1 text-sm text-white/55">{personName(user)}</p>
          <span className="mt-3 inline-flex rounded-full border border-[#cfff04]/40 px-3 py-0.5 text-xs font-medium text-[#cfff04]">
            {roleLabel}
          </span>
        </div>
        <ProfileForm name={user.name} lastName={user.lastName} phone={user.phone} email={user.email} />
      </div>
    </div>
  );
}
