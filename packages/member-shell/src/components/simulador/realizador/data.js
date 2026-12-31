export function sheet(rows = [], name = 'Página 1') {
  return { name, rows, format: {} }
}
export function slide(title = '', body = '', layout = 0, image = '') {
  return { title, body, layout, image, notes: '', theme: 0 }
}
export const blank = [() => '', () => [sheet()], () => [slide()], () => null]
