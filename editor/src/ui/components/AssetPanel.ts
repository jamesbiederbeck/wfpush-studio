import type { Project, ProjectFile } from "../state/projects.js";
import { saveProject } from "../state/projects.js";

export function renderAssetPanel(
  container: HTMLElement,
  project: Project,
  onFilesChanged: (files: ProjectFile[]) => void,
): void {
  function render(files: ProjectFile[]) {
    container.innerHTML = `
      <div class="asset-panel">
        <h4>Assets</h4>
        <div id="drop-zone" class="drop-zone">
          Drop PNG / TTF files here
        </div>
        <ul class="asset-list">
          ${files.map((f) => `
            <li class="asset-item" data-name="${escHtml(f.name)}">
              ${f.name.endsWith(".png") ? `<img src="${URL.createObjectURL(f.blob)}" class="asset-thumb" />` : "🔤"}
              <span>${escHtml(f.name)}</span>
              <button class="asset-remove" data-name="${escHtml(f.name)}">×</button>
            </li>
          `).join("")}
        </ul>
      </div>
    `;

    const dropZone = container.querySelector("#drop-zone") as HTMLElement;

    dropZone.addEventListener("dragover", (e) => { e.preventDefault(); dropZone.classList.add("drag-over"); });
    dropZone.addEventListener("dragleave", () => dropZone.classList.remove("drag-over"));
    dropZone.addEventListener("drop", async (e) => {
      e.preventDefault();
      dropZone.classList.remove("drag-over");
      const newFiles = await Promise.all(
        Array.from(e.dataTransfer?.files ?? [])
          .filter((f) => f.name.endsWith(".png") || f.name.endsWith(".ttf") || f.name.endsWith(".otf"))
          .map(async (f) => ({ name: f.name, blob: new Blob([await f.arrayBuffer()], { type: f.type }) })),
      );
      const updated = [...files.filter((f) => !newFiles.find((n) => n.name === f.name)), ...newFiles];
      await saveProject({ ...project, files: updated });
      onFilesChanged(updated);
      render(updated);
    });

    container.querySelectorAll(".asset-remove").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const name = (btn as HTMLElement).dataset["name"]!;
        const updated = files.filter((f) => f.name !== name);
        await saveProject({ ...project, files: updated });
        onFilesChanged(updated);
        render(updated);
      });
    });
  }

  render(project.files);
}

function escHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
