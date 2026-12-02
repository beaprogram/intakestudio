"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  beginDraft,
  getSession,
  logIn,
  logOut,
  publish,
  updateDraft,
} from "../lib/db.mjs";

const name = "intake_session";

async function active() {
  const store = await cookies();
  return getSession(store.get(name)?.value);
}

export async function signIn(data: FormData) {
  const token = await logIn(String(data.get("profile")));
  (await cookies()).set(name, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "1",
    maxAge: 28800,
    path: "/",
  });
  redirect("/");
}

export async function signOut() {
  const jar = await cookies();
  await logOut(jar.get(name)?.value);
  jar.delete(name);
  redirect("/");
}
export async function currentUser() {
  return active();
}
export async function newDraft(formId: string) {
  const user = await active();
  if (user?.role !== "applicant") redirect("/");
  const id = await beginDraft(user, formId);
  redirect("/apply/" + id);
}
export type ActionState = {
  message: string;
  errors: Record<string, string>;
  revision: number;
  saved?: boolean;
  submitted?: boolean;
};
export async function saveDraft(
  id: string,
  prev: ActionState,
  data: FormData,
): Promise<ActionState> {
  const user = await active();
  if (user?.role !== "applicant")
    return { ...prev, message: "Sign in again to continue.", saved: false };
  const fields = Object.fromEntries(
    [...data.entries()]
      .filter((x) => x[0].startsWith("field."))
      .map(([key, value]) => [key.slice(6), value]),
  );
  const result = await updateDraft(
    user,
    id,
    prev.revision,
    fields,
    data.get("mode") === "submit",
  );
  if (result.saved) revalidatePath("/");
  return { ...prev, ...result };
}
export async function publishForm(
  formId: string,
  _state: { message: string },
  data: FormData,
) {
  const user = await active();
  if (user?.role !== "staff")
    return { message: "A staff account is required." };
  try {
    const version = await publish(
      user,
      formId,
      JSON.parse(String(data.get("fields"))),
    );
    revalidatePath("/staff");
    return { message: "Published version " + version + "." };
  } catch (error) {
    return {
      message: error instanceof Error ? error.message : "Publication failed.",
    };
  }
}
