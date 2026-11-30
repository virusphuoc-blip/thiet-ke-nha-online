import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { ProjectData, SavedProjectEntry } from '../types/floorplan';
import { totalFloorArea } from '../utils/geometry';

export async function listCloudProjects(uid: string): Promise<SavedProjectEntry[]> {
  if (!db) return [];
  const colRef = collection(db, 'users', uid, 'projects');
  const q = query(colRef, orderBy('updatedAt', 'desc'));
  const snap = await getDocs(q);
  const results: SavedProjectEntry[] = [];
  snap.forEach((d) => {
    const raw = d.data() as SavedProjectEntry;
    if (raw && raw.data) {
      results.push({ ...raw, id: d.id, source: 'cloud' });
    }
  });
  return results;
}

export async function saveCloudProject(
  uid: string,
  project: ProjectData,
): Promise<SavedProjectEntry> {
  if (!db) {
    throw new Error('Firebase chưa được cấu hình');
  }
  const now = new Date().toISOString();
  const area = project.specs?.totalFloorArea || Number(totalFloorArea(project.rooms).toFixed(1));
  const entry: SavedProjectEntry = {
    id: project.id,
    name: project.name,
    updatedAt: now,
    roomCount: project.rooms.length,
    furnitureCount: project.furniture.length,
    totalArea: Number(area.toFixed(1)),
    floors: project.specs?.floors ?? 1,
    style: project.specs?.style ?? 'modern',
    thumbnail: project.thumbnail,
    source: 'cloud',
    data: { ...project, updatedAt: now },
  };
  const docRef = doc(db, 'users', uid, 'projects', project.id);
  await setDoc(docRef, entry);
  return entry;
}

export async function deleteCloudProject(uid: string, projectId: string): Promise<void> {
  if (!db) return;
  const docRef = doc(db, 'users', uid, 'projects', projectId);
  await deleteDoc(docRef);
}
