"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { changePassword, createEmployee, deleteEmployee } from "@/app/admin/(dashboard)/employees/actions";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Field, iconButton, inputClass, linkButton, PageHead, primaryButton, SectionTitle } from "@/components/admin/ui";
import { useSave } from "@/components/admin/useSave";
import { toFa } from "@/lib/format";
import { MIN_PASSWORD, PASSWORD_HINT, passwordProblem } from "@/lib/password";

type Employee = { id: string; username: string; weekSales: number };
const EMPTY = { username: "", password: "", ownPassword: "" };

/** Only once it is long enough: until then the hint says what it needs. */
const problemSoFar = (password: string, username: string) =>
  password.length >= MIN_PASSWORD ? passwordProblem(password, username) : null;

export function EmployeesManager({ employees, currentUserId }: { employees: Employee[]; currentUserId: string }) {
  const [pending, save] = useSave();
  const [fresh, setFresh] = useState(EMPTY);
  const [deleting, setDeleting] = useState<Employee | null>(null);
  const [changing, setChanging] = useState<Employee | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [ownPassword, setOwnPassword] = useState("");

  return (
    <>
      <PageHead title="کارکنان" back="/admin/more" />

      <div className="max-w-[760px]">
        <p className="pb-3 text-sm text-ink-soft">
          هر کارمند با حساب خودش وارد بشه تا فروش‌ها توی گزارش به اسم خودش ثبت بشه. همه حساب‌ها به کل پنل دسترسی دارن.
        </p>
        <ul>
          {employees.map((e) => (
            <li key={e.id} className="flex min-h-[68px] items-center gap-2 border-t border-line">
              <div className="min-w-0 flex-1 leading-[1.6]">
                <span dir="ltr" className="text-base font-bold">
                  {e.username}
                </span>
                <div className="text-[13px] text-ink-soft">
                  {e.id === currentUserId && "خودت، "}
                  {toFa(e.weekSales)} فروش در ۷ روز اخیر
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNewPassword("");
                  setOwnPassword("");
                  setChanging(e);
                }}
                aria-label={`رمز جدید برای ${e.username}`}
                className={linkButton}
              >
                رمز جدید
              </button>
              {e.id !== currentUserId && (
                <button type="button" onClick={() => setDeleting(e)} aria-label={`حذف ${e.username}`} className={iconButton}>
                  <Trash2 aria-hidden="true" size={19} strokeWidth={1.8} />
                </button>
              )}
            </li>
          ))}
        </ul>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(() => createEmployee(fresh), `حساب ${fresh.username.trim()} ساخته شد`, () => setFresh(EMPTY));
          }}
          className="flex flex-col gap-4 border-t border-line py-6"
        >
          <SectionTitle>کارمند جدید</SectionTitle>
          <div className="grid items-start gap-3 sm:grid-cols-2">
            <Field label="نام کاربری">
              <input
                dir="ltr"
                value={fresh.username}
                onChange={(e) => setFresh({ ...fresh, username: e.target.value })}
                autoComplete="off"
                autoCapitalize="none"
                placeholder="maryam"
                className={inputClass}
              />
            </Field>
            <Field
              label="رمز عبور"
              hint={PASSWORD_HINT}
              error={problemSoFar(fresh.password, fresh.username)}
            >
              <input
                dir="ltr"
                type="password"
                value={fresh.password}
                onChange={(e) => setFresh({ ...fresh, password: e.target.value })}
                autoComplete="new-password"
                className={inputClass}
              />
            </Field>
            <Field label="رمز فعلی خودت" hint="برای اینکه مطمئن بشیم خودتی">
              <input
                dir="ltr"
                type="password"
                value={fresh.ownPassword}
                onChange={(e) => setFresh({ ...fresh, ownPassword: e.target.value })}
                autoComplete="current-password"
                className={inputClass}
              />
            </Field>
            <button
              type="submit"
              disabled={
                pending ||
                !fresh.username.trim() ||
                !fresh.ownPassword ||
                passwordProblem(fresh.password, fresh.username) !== null
              }
              className={`${primaryButton} sm:mt-[26px]`}
            >
              افزودن
            </button>
          </div>
        </form>
      </div>

      {changing && (
        <ConfirmDialog
          title={changing.id === currentUserId ? "رمز جدید برای خودت" : `رمز جدید برای ${changing.username}`}
          confirm="عوض کردن رمز"
          disabled={!ownPassword || passwordProblem(newPassword, changing.username) !== null}
          pending={pending}
          onClose={() => setChanging(null)}
          onConfirm={() =>
            save(() => changePassword(changing.id, newPassword, ownPassword), "رمز عوض شد", () => setChanging(null))
          }
        >
          <div className="flex flex-col gap-4">
            <Field label="رمز فعلی خودت">
              <input
                dir="ltr"
                type="password"
                autoFocus
                value={ownPassword}
                onChange={(e) => setOwnPassword(e.target.value)}
                autoComplete="current-password"
                className={inputClass}
              />
            </Field>
            <Field
              label="رمز جدید"
              hint={`${PASSWORD_HINT}. هر جا با رمز قبلی وارد شده باشه، بیرون می‌ره.`}
              error={problemSoFar(newPassword, changing.username)}
            >
              <input
                dir="ltr"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                className={inputClass}
              />
            </Field>
          </div>
        </ConfirmDialog>
      )}

      {deleting && (
        <ConfirmDialog
          title={`حساب ${deleting.username} حذف بشه؟`}
          confirm="حذف حساب"
          pending={pending}
          onClose={() => setDeleting(null)}
          onConfirm={() => save(() => deleteEmployee(deleting.id), "حساب حذف شد", () => setDeleting(null))}
        >
          همون لحظه از پنل بیرون می‌ره. فروش‌هایی که ثبت کرده توی گزارش می‌مونه.
        </ConfirmDialog>
      )}
    </>
  );
}
