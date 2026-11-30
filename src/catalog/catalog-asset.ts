/** Resolve a public catalog file beneath this build's mount point. */
export function catalogAsset(path: string) {
  return import.meta.env.BASE_URL + path.slice(1);
}
