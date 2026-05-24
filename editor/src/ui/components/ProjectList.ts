import { listProjects, createDefaultProject, deleteProject, duplicateProject, type Project } from "../state/projects.js";
import { SAMPLE_PROJECT } from "../../samples/index.js";

export function renderProjectList(
  container: HTMLElement,
  onSelect: (project: Project) => void,
): void {
  async function refresh() {
    const projects = await listProjects();
    container.innerHTML = `
      <div class="project-list">
        <div class="project-list-header">
          <span>Projects</span>
          <button id="pl-new">+</button>
        </div>
        <ul>
          <li class="project-item project-sample" data-sample="1">
            <span class="project-name">${escHtml(SAMPLE_PROJECT.label)}</span>
            <button class="project-duplicate" data-sample="1" title="Duplicate">⎘</button>
          </li>
          ${projects.map(
            (p) => `<li data-id="${p.id}" class="project-item">
              <span class="project-name">${escHtml(p.label)}</span>
              <button class="project-duplicate" data-id="${p.id}" title="Duplicate">⎘</button>
              <button class="project-delete" data-id="${p.id}" title="Delete">×</button>
            </li>`,
          ).join("")}
        </ul>
      </div>
    `;

    container.querySelector("#pl-new")!.addEventListener("click", async () => {
      const slug = `face_${Date.now()}`;
      const label = prompt("Project name:", "My Watch Face") ?? slug;
      const project = await createDefaultProject(slug.replace(/\W/g, "_"), label);
      onSelect(project);
      refresh();
    });

    container.querySelectorAll(".project-item").forEach((el) => {
      (el as HTMLElement).addEventListener("click", async (e) => {
        const target = e.target as HTMLElement;
        if (target.classList.contains("project-delete") || target.classList.contains("project-duplicate")) return;
        if ((el as HTMLElement).dataset["sample"]) {
          onSelect(SAMPLE_PROJECT);
          return;
        }
        const id = parseInt((el as HTMLElement).dataset["id"]!, 10);
        const { getProject } = await import("../state/projects.js");
        const project = await getProject(id);
        if (project) onSelect(project);
      });
    });

    container.querySelectorAll(".project-duplicate").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        let source: Project;
        if ((btn as HTMLElement).dataset["sample"]) {
          source = SAMPLE_PROJECT;
        } else {
          const id = parseInt((btn as HTMLElement).dataset["id"]!, 10);
          const { getProject } = await import("../state/projects.js");
          source = (await getProject(id))!;
        }
        const copy = await duplicateProject(source);
        await refresh();
        onSelect(copy);
      });
    });

    container.querySelectorAll(".project-delete").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const id = parseInt((btn as HTMLElement).dataset["id"]!, 10);
        if (confirm("Delete this project?")) {
          await deleteProject(id);
          refresh();
        }
      });
    });
  }

  refresh();
}

function escHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
