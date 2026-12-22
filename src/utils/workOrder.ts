import type { Project } from '../types';

export function sortWorkProjects(projects: Project[], ids: string[]): Project[] {
  const positions = new Map(ids.map((id, index) => [id, index]));
  return [...projects].sort((a, b) => {
    const aIndex = positions.get(a.id);
    const bIndex = positions.get(b.id);
    if (aIndex === undefined && bIndex === undefined) return 0;
    if (aIndex === undefined) return -1;
    if (bIndex === undefined) return 1;
    return aIndex - bIndex;
  });
}
