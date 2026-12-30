// Stand-ins for the little of the browser that the simulation touches, for tests and playtests: a canvas for the ships'
// nameplates, and a save that lives only in this process, so that no player's save can ever be reached.
const context = new Proxy({}, { get: () => () => {}, set: () => true })
const saved = new Map<string, string>()
Object.assign(globalThis, {
  document: { createElement: () => ({ width: 0, height: 0, getContext: () => context }) },
  localStorage: {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
    removeItem: (key: string) => void saved.delete(key),
  },
})
export const wipe = () => saved.clear()
