"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { checkPassword, createSession } from "@/lib/auth";

const schema = z.object({
  username: z.string().min(1).max(64),
  password: z.string().min(1).max(200),
});

export type LoginState = { error: string } | undefined;

export async function loginAction(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = schema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: "نام کاربری و رمز عبور رو درست وارد کن" };
  }

  const result = await checkPassword("login", parsed.data.username, parsed.data.password);
  if ("error" in result) return result;

  await createSession(result.user);
  redirect("/admin");
}
