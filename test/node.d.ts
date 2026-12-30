// The tests run in Node, and need just this of it: a way to open the mockup's files, which are written for `require`.
declare module 'node:module' {
  export function createRequire(from: string): (file: string) => ReturnType<typeof JSON.parse>
}
