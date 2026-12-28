import { SettingsForm } from "@/components/admin/SettingsForm";
import { requireAdmin } from "@/lib/auth";
import { getStoreSettings } from "@/lib/queries";

export default async function AdminSettingsPage() {
  await requireAdmin();
  const s = await getStoreSettings();
  return (
    <SettingsForm
      settings={{
        salesPaused: s.salesPaused,
        salesPausedMessage: s.salesPausedMessage,
        accentColor: s.accentColor,
        gridDensity: s.gridDensity === "compact" ? "compact" : "comfortable",
        city: s.city,
        address: s.address,
        mapUrl: s.mapUrl,
        mapLat: s.mapLat,
        mapLng: s.mapLng,
        hoursWeekday: s.hoursWeekday,
        hoursThursday: s.hoursThursday,
        hoursFriday: s.hoursFriday,
        phone: s.phone,
        phoneTurkey: s.phoneTurkey,
        instagramHandle: s.instagramHandle,
        telegramHandle: s.telegramHandle,
      }}
    />
  );
}
