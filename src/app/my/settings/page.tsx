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
    <div className="mx-auto w-full max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight text-white">{t.my.settings}</h1>
      <p className="mt-1 text-sm text-white/55">{t.my.settingsSub}</p>

      <div
        className="mt-8 rounded-xl border border-white/12 bg-[#161717] p-6"
        style={{ backgroundColor: "#161717" }}
      >
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#cfff04] text-xl font-bold text-black">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">{personName(user)}</h2>
            <p className="text-sm text-white/55">{user.email}</p>
          </div>
        </div>

        <div className="mt-6 space-y-4 border-t border-white/10 pt-6">
          <ProfileForm name={user.name} lastName={user.lastName} phone={user.phone} />
          <div>
            <label className="text-sm font-medium text-white/55">{t.common.email}</label>
            <p className="mt-1 text-white">{user.email}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-white/55">{t.common.role}</label>
            <p className="mt-1">
              <span className="rounded-full border border-[#cfff04]/40 px-3 py-1 text-sm font-medium text-[#cfff04]">
                {roleLabel}
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
