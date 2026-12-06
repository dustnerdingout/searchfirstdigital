"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { deleteKey, saveKey } from "@/lib/data/mentions";
import { checkKey, type EngineId } from "@/lib/mentions/engines";
import { logoFromFile, saveBranding } from "@/lib/data/branding";

export type AccountState = { error?: string; ok?: string };

export async function saveKeyAction(provider: EngineId, _prev: AccountState, form: FormData): Promise<AccountState> {
  const user = await requireUser();
  const key = String(form.get("key") ?? "").trim();
  if (!key) return { error: "Paste your API key first." };
  const problem = await checkKey(provider, key);
  if (problem) return { error: problem };
  try {
    await saveKey(user.id, provider, key);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save that key." };
  }
  revalidatePath("/app/account");
  return { ok: "Saved." };
}

export async function deleteKeyAction(provider: EngineId) {
  const user = await requireUser();
  await deleteKey(user.id, provider);
  revalidatePath("/app/account");
}

export async function saveBrandingAction(_prev: AccountState, form: FormData): Promise<AccountState> {
  const user = await requireUser();
  try {
    const file = form.get("logo");
    const logo = form.get("removeLogo") === "on" ? "remove" : file instanceof File && file.size > 0 ? await logoFromFile(file) : undefined;
    await saveBranding(
      user.id,
      {
        company: String(form.get("company") ?? ""),
        website: String(form.get("website") ?? ""),
        email: String(form.get("email") ?? ""),
        phone: String(form.get("phone") ?? ""),
        color: String(form.get("color") ?? ""),
      },
      logo,
    );
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save branding." };
  }
  revalidatePath("/app/account");
  return { ok: "Branding saved. New reports will use it." };
}
