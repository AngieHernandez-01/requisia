export function normalizeProjectSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .trim()
    .toLocaleLowerCase('es');
}

export function matchesProjectName(name: string, query: string): boolean {
  const normalizedQuery = normalizeProjectSearch(query);
  return normalizedQuery.length === 0 || normalizeProjectSearch(name).includes(normalizedQuery);
}
