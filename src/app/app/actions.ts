"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { createProject } from "@/lib/data/projects";
import { authorizeNewSite } from "@/lib/billing/credits";
import { domainExists } from "@/lib/util/domain-check";
import { bareHost, toStartUrl } from "@/lib/util/url";

export type FormState = { error?: string };

export async function createProjectAction(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  let id: string;
  try {
    const allowed = await authorizeNewSite(user.id);
    if (!allowed.ok) return { error: allowed.error };
    const host = bareHost(toStartUrl(String(form.get("domain") ?? "")));
    if (!(await domainExists(host))) {
      return { error: `We couldn't find ${host}. Check the spelling and make sure the site is live.` };
    }
    const project = await createProject(user.id, {
      name: String(form.get("name") ?? ""),
      domain: String(form.get("domain") ?? ""),
    });
    id = project.id;
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not add that site." };
  }
  redirect(`/app/${id}`);
}
