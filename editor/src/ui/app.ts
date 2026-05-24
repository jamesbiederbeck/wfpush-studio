import "reflect-metadata";
import { renderProjectList } from "./components/ProjectList.js";
import { mountXmlEditor } from "./components/XmlEditor.js";
import { renderAssetPanel } from "./components/AssetPanel.js";
import { renderBuildPanel } from "./components/BuildPanel.js";
import { renderSettings } from "./components/Settings.js";
import { loadSettings, type Settings } from "./state/settings.js";
import type { Project } from "./state/projects.js";

let currentProject: Project | null = null;
let currentSettings: Settings = loadSettings();

function init() {
  const app = document.getElementById("app")!;

  app.innerHTML = `
    <aside class="sidebar" id="sidebar">
      <div id="project-list"></div>
      <div id="settings-panel"></div>
    </aside>
    <main class="editor-main" id="editor-main">
      <div id="xml-editor" class="xml-editor"></div>
      <div class="right-panel">
        <div id="asset-panel"></div>
        <div id="build-panel"></div>
      </div>
    </main>
  `;

  injectStyles();

  renderProjectList(document.getElementById("project-list")!, (project) => {
    currentProject = project;
    mountXmlEditor(document.getElementById("xml-editor")!, project, (xml) => {
      if (currentProject) currentProject = { ...currentProject, xml };
    });
    renderAssetPanel(document.getElementById("asset-panel")!, project, (files) => {
      if (currentProject) currentProject = { ...currentProject, files };
    });
    renderBuildPanel(
      document.getElementById("build-panel")!,
      () => currentProject!,
      () => currentSettings,
    );
  });

  renderSettings(document.getElementById("settings-panel")!, (s) => {
    currentSettings = s;
  });
}

function injectStyles() {
  const style = document.createElement("style");
  style.textContent = `
    #app { display: flex; height: 100vh; overflow: hidden; }
    .sidebar { width: 220px; min-width: 180px; background: #111; border-right: 1px solid #333; display: flex; flex-direction: column; overflow-y: auto; }
    .editor-main { flex: 1; display: flex; overflow: hidden; }
    .xml-editor { flex: 1; overflow: auto; font-size: 13px; }
    .right-panel { width: 260px; background: #161616; border-left: 1px solid #333; display: flex; flex-direction: column; gap: 8px; padding: 8px; overflow-y: auto; }

    .project-list { padding: 8px; }
    .project-list-header { display: flex; justify-content: space-between; align-items: center; color: #aaa; font-size: 11px; margin-bottom: 6px; }
    .project-item { display: flex; justify-content: space-between; align-items: center; padding: 5px 6px; cursor: pointer; border-radius: 4px; color: #ddd; font-size: 13px; }
    .project-item:hover { background: #222; }
    .project-delete { background: none; border: none; color: #666; cursor: pointer; font-size: 16px; }
    .project-delete:hover { color: #e55; }

    .settings-panel { padding: 8px; border-top: 1px solid #333; }
    .settings-panel h3 { color: #aaa; font-size: 11px; margin-bottom: 6px; }
    .settings-panel label { display: block; color: #aaa; font-size: 11px; margin-bottom: 4px; }
    .settings-panel input { width: 100%; background: #1a1a1a; border: 1px solid #444; color: #ddd; padding: 3px 5px; border-radius: 3px; font-size: 12px; margin-top: 2px; }
    .settings-panel button { margin-top: 6px; width: 100%; }

    .asset-panel h4 { color: #aaa; font-size: 11px; margin-bottom: 6px; }
    .drop-zone { border: 2px dashed #444; border-radius: 6px; padding: 12px; text-align: center; color: #666; font-size: 12px; cursor: pointer; }
    .drop-zone.drag-over { border-color: #4CAF50; color: #4CAF50; }
    .asset-list { list-style: none; margin-top: 8px; }
    .asset-item { display: flex; align-items: center; gap: 6px; padding: 3px 0; color: #ccc; font-size: 12px; }
    .asset-thumb { width: 28px; height: 28px; object-fit: cover; border-radius: 3px; }
    .asset-remove { background: none; border: none; color: #666; cursor: pointer; margin-left: auto; }

    .build-panel { padding-top: 8px; border-top: 1px solid #333; }
    .btn-primary { width: 100%; background: #1565C0; color: white; border: none; padding: 8px; border-radius: 4px; cursor: pointer; font-size: 14px; }
    .btn-primary:hover { background: #1976D2; }
    .build-status { margin-top: 8px; font-size: 11px; white-space: pre-wrap; }
    .build-status.error { color: #ef5350; }
    .build-status.info { color: #aaa; }

    button { background: #333; color: #ddd; border: 1px solid #555; border-radius: 3px; padding: 3px 8px; cursor: pointer; font-size: 12px; }
    button:hover { background: #444; }
    ul { list-style: none; margin: 0; padding: 0; }
  `;
  document.head.appendChild(style);
}

init();
