"use client";

import { useActionState } from "react";
import Image from "next/image";
import { Field, inputClass, primaryButton } from "@/components/admin/ui";
import { loginAction, type LoginState } from "./actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, undefined);

  return (
    <main className="energy-root flex min-h-dvh items-center justify-center px-4 py-8 text-[15px] leading-[1.7]">
      <form action={action} className="flex w-full max-w-[360px] flex-col gap-[18px]">
        <Image
          src="/brand/energie-logo-dark.png"
          alt="انرژی"
          width={1984}
          height={321}
          sizes="200px"
          loading="eager"
          className="mb-2.5 h-7 w-auto self-start"
        />
        <h1 className="text-[22px] font-extrabold leading-[1.6]">ورود به پنل</h1>
        <Field label="نام کاربری">
          <input
            name="username"
            dir="ltr"
            required
            autoFocus
            autoComplete="username"
            autoCapitalize="none"
            className={inputClass}
          />
        </Field>
        <Field label="رمز عبور">
          <input name="password" type="password" dir="ltr" required autoComplete="current-password" className={inputClass} />
        </Field>
        {state?.error && (
          <p role="alert" className="text-sm text-sale">
            {state.error}
          </p>
        )}
        <button type="submit" disabled={pending} className={`${primaryButton} mt-1.5`}>
          {pending ? "در حال ورود…" : "ورود"}
        </button>
      </form>
    </main>
  );
}
