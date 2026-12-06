import { notFound } from "next/navigation";
import { dbAll, dbGet, dbRun, newId, nowIso } from "@/lib/db/client";
import { bareHost, toStartUrl } from "@/lib/util/url";
import { randomToken } from "@/lib/util/secret";

export type Project = {
  id: string;
  user_id: string;
  name: string;
  domain: string;
  lead_key: string;
  created_at: string;
};

export async function listProjects(userId: string): Promise<Project[]> {
  return dbAll<Project>("SELECT * FROM projects WHERE user_id = ? ORDER BY created_at DESC", [userId]);
}

export async function createProject(userId: string, input: { name?: string; domain: string }): Promise<Project> {
  const startUrl = toStartUrl(input.domain);
  const domain = bareHost(startUrl);
  const project: Project = {
    id: newId(),
    user_id: userId,
    name: input.name?.trim() || domain,
    domain,
    lead_key: randomToken(18),
    created_at: nowIso(),
  };
  await dbRun("INSERT INTO projects (id, user_id, name, domain, lead_key, created_at) VALUES (?, ?, ?, ?, ?, ?)", [
    project.id,
    project.user_id,
    project.name,
    project.domain,
    project.lead_key,
    project.created_at,
  ]);
  return project;
}

/** Load a project the user owns, or 404. Never trust a project id from the client alone. */
export async function getOwnedProject(userId: string, projectId: string): Promise<Project> {
  const project = await dbGet<Project>("SELECT * FROM projects WHERE id = ? AND user_id = ?", [projectId, userId]);
  if (!project) notFound();
  return project;
}

/** Rename a site or fix its domain. Audits, maps, imports and leads stay attached. */
export async function updateProject(userId: string, projectId: string, input: { name?: string; domain: string }): Promise<Project> {
  const project = await getOwnedProject(userId, projectId);
  const domain = bareHost(toStartUrl(input.domain));
  const name = input.name?.trim() || (project.name === project.domain ? domain : project.name);
  await dbRun("UPDATE projects SET name = ?, domain = ? WHERE id = ? AND user_id = ?", [name, domain, project.id, userId]);
  return { ...project, name, domain };
}

export async function getProjectByLeadKey(leadKey: string): Promise<Project | undefined> {
  return dbGet<Project>("SELECT * FROM projects WHERE lead_key = ?", [leadKey]);
}

export async function deleteProject(userId: string, projectId: string): Promise<void> {
  await dbRun("DELETE FROM projects WHERE id = ? AND user_id = ?", [projectId, userId]);
}
