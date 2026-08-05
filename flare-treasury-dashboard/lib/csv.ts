// ---------------------------------------------------------------------------
// Minimal CSV export helper — pure frontend, no backend round trip needed
// since the data is already in memory on the history page.
// ---------------------------------------------------------------------------

/**
 * Converts an array of objects into a CSV string using the given columns
 * (in order). Values are JSON-stringified so commas/quotes/newlines inside
 * a field are safely escaped, and column headers come from `columns`.
 */
export function toCSV<T extends Record<string, any>>(
  rows: T[],
  columns: (keyof T)[]
): string {
  const header = columns.join(',')
  const body = rows
    .map((row) => columns.map((col) => JSON.stringify(row[col] ?? '')).join(','))
    .join('\n')
  return `${header}\n${body}` 
}

/**
 * Triggers a browser download of `csv` as a file named `filename`.
 */
export function downloadCSV(filename: string, csv: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
