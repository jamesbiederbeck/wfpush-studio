import { EditorState } from "@codemirror/state";
import { EditorView, lineNumbers, highlightActiveLine } from "@codemirror/view";
import { xml } from "@codemirror/lang-xml";
import type { Project } from "../state/projects.js";
import { saveProject } from "../state/projects.js";

let editorView: EditorView | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

export function mountXmlEditor(container: HTMLElement, project: Project, onChange: (xml: string) => void): void {
  if (editorView) {
    editorView.destroy();
    editorView = null;
  }

  const updateListener = EditorView.updateListener.of((update) => {
    if (!update.docChanged) return;
    const newXml = update.state.doc.toString();
    onChange(newXml);
    // Auto-save after 500ms idle
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      if (project.id !== undefined) {
        await saveProject({ ...project, xml: newXml });
      }
    }, 500);
  });

  const state = EditorState.create({
    doc: project.xml,
    extensions: [xml(), lineNumbers(), highlightActiveLine(), updateListener],
  });

  editorView = new EditorView({ state, parent: container });
}

export function getEditorContent(): string {
  return editorView?.state.doc.toString() ?? "";
}
