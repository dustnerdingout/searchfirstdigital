import Link from "next/link";
import { loadProject } from "./data";
import { ProjectNav } from "./ProjectNav";

export default async function ProjectLayout({ children, params }: LayoutProps<"/app/[projectId]">) {
  const { projectId } = await params;
  const project = await loadProject(projectId);
  return (
    <>
      <div className="mb-2 flex items-center gap-2 text-sm text-muted">
        <Link href="/app" className="hover:text-ink">Sites</Link>
        <span aria-hidden>/</span>
        <span className="font-semibold text-ink">{project.name}</span>
        {project.name !== project.domain && <span className="hidden sm:inline">· {project.domain}</span>}
      </div>
      <ProjectNav projectId={project.id} />
      {children}
    </>
  );
}
