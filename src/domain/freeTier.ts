export const FREE_TIER_MAX_PROJECTS = 1
export const FREE_TIER_MAX_WORKERS = 2

export function canCreateProject(currentCount: number): boolean {
  return currentCount < FREE_TIER_MAX_PROJECTS
}

export function canCreateWorker(currentCount: number): boolean {
  return currentCount < FREE_TIER_MAX_WORKERS
}
