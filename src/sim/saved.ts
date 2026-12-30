// What a save may hold.

// Throws where something in a save is of another kind than the same thing in a company that has just begun.
export function fits(data: unknown, model: unknown, where: string): void {
  if (data === undefined || model === null || model === undefined) return
  const kind = (one: unknown) => (one === null ? 'nothing' : Array.isArray(one) ? 'list' : typeof one)
  if (kind(data) !== kind(model) || (typeof data === 'number' && !Number.isFinite(data))) throw new Error(`${where} is ${kind(data)} and not ${kind(model)}`)
  if (kind(model) !== 'object') return
  for (const [key, value] of Object.entries(model as object)) fits((data as Record<string, unknown>)[key], value, `${where}.${key}`)
}
