import { TextsForm } from "@/components/admin/TextsForm";
import { requireAdmin } from "@/lib/auth";
import { getStoreSettings } from "@/lib/queries";
import { parseSiteTexts } from "@/lib/siteTexts";

export default async function AdminTextsPage() {
  await requireAdmin();
  const { siteTexts } = await getStoreSettings();
  return <TextsForm texts={parseSiteTexts(siteTexts)} />;
}
