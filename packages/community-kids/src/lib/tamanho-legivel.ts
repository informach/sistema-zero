/** O tamanho de uma criação, do jeito que se lê: "800 B", "120 KB", "1,4 MB". */
export function tamanhoLegivel(bytes: number): string {
  if (bytes < 1000) return `${bytes} B`
  if (bytes < 1_000_000) return `${Math.round(bytes / 1000)} KB`
  return `${(bytes / 1_000_000).toFixed(1).replace('.', ',')} MB`
}
