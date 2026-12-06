import "server-only";
import { requireUser } from "@/lib/auth/session";
import { getOwnedProject } from "@/lib/data/projects";
import { canWhiteLabel, getBranding } from "@/lib/data/branding";

export async function reportContext(projectId: string) {
  const user = await requireUser();
  const project = await getOwnedProject(user.id, projectId);
  const [branding, whiteLabel] = await Promise.all([getBranding(user.id), canWhiteLabel(user.id)]);
  return { user, project, brand: { branding, whiteLabel } };
}
