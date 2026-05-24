import Dexie, { type Table } from "dexie";

export interface ProjectFile {
  name: string;
  blob: Blob;
}

export interface Project {
  id?: number;
  slug: string;
  label: string;
  xml: string;
  files: ProjectFile[];
  lastBuilt?: Date;
  lastInstalled?: Date;
}

class ProjectsDb extends Dexie {
  projects!: Table<Project, number>;

  constructor() {
    super("wfpush-projects");
    this.version(1).stores({ projects: "++id, slug" });
  }
}

export const db = new ProjectsDb();

export async function listProjects(): Promise<Project[]> {
  return db.projects.toArray();
}

export async function getProject(id: number): Promise<Project | undefined> {
  return db.projects.get(id);
}

export async function saveProject(p: Project): Promise<number> {
  if (p.id !== undefined) {
    await db.projects.put(p);
    return p.id;
  }
  return db.projects.add(p);
}

export async function deleteProject(id: number): Promise<void> {
  await db.projects.delete(id);
}

const DEFAULT_XML = `<?xml version="1.0" encoding="utf-8"?>
<WatchFace width="450" height="450">
    <Scene>
        <!-- Add your watch face elements here -->
        <PartText x="125" y="200" width="200" height="50"
            pivotX="0.5" pivotY="0.5">
            <Text align="CENTER">
                <Font family="SYNC_TO_DEVICE" size="36" color="#FFFFFFFF">
                    <Template>%s<Parameter expression="[CLOCK_HOUR_0_11]" />:<Parameter expression="[CLOCK_MINUTE]" /></Template>
                </Font>
            </Text>
        </PartText>
    </Scene>
</WatchFace>
`;

export async function duplicateProject(source: Project): Promise<Project> {
  const copy: Project = {
    slug: `face_${Date.now()}`,
    label: `${source.label} (copy)`,
    xml: source.xml,
    files: source.files.map(f => ({ name: f.name, blob: f.blob.slice() })),
  };
  copy.id = await db.projects.add(copy);
  return copy;
}

export async function createDefaultProject(slug: string, label: string): Promise<Project> {
  const project: Project = { slug, label, xml: DEFAULT_XML, files: [] };
  const id = await saveProject(project);
  return { ...project, id };
}
