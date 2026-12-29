/** The fixture must contain the item before a scenario reads or mutates it. */
export function requiredFixtureItem<T>(items: readonly T[], index: number): T {
  const item = items[index]
  if (item === undefined) throw new Error(`Fixture sem item na posição ${index}.`)
  return item
}
