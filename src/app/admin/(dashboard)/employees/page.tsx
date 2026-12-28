import { EmployeesManager } from "@/components/admin/EmployeesManager";
import { requireAdmin } from "@/lib/auth";
import { getEmployees } from "@/lib/queries";

export default async function AdminEmployeesPage() {
  const [employees, session] = await Promise.all([getEmployees(), requireAdmin()]);
  return <EmployeesManager employees={employees} currentUserId={session.sub} />;
}
