import { MoreMenu } from "@/components/admin/AdminNav";
import { PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getNavCounts } from "@/lib/queries";

export default async function AdminMorePage() {
  const [session, counts] = await Promise.all([requireAdmin(), getNavCounts()]);
  return (
    <>
      <PageHead title="بیشتر" />
      <MoreMenu username={session.username} counts={counts} />
    </>
  );
}
