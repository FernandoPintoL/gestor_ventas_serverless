export function generateDocumentNumber(prefix: string, id: number, date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${prefix}${yyyy}${mm}${dd}${id}`;
}
