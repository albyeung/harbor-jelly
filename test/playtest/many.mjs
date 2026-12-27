// Runs many plans, each in a process of its own, some at a time. A worker is a module that takes a plan by message and sends its result back (`worker.ts`).
import { fork } from 'node:child_process'
import { availableParallelism, tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { rolldown } from 'rolldown'

const here = dirname(fileURLToPath(import.meta.url))
export const folder = join(tmpdir(), `harbor-playtest-${process.pid}`)
// A third of the processor is left alone unless told otherwise.
export const usual = () => Math.max(1, Math.floor((availableParallelism() * 2) / 3))

// Makes one file of a module and all it needs. `source` is found from this folder.
export async function pack(source, file) {
  const build = await rolldown({ input: join(here, source), platform: 'node', logLevel: 'silent' })
  await build.write({ file, format: 'esm' })
}

// Plays every plan and hands each result on as it comes. Returns how many there were.
export async function play(worker, plans, jobs, heard) {
  const bundle = join(folder, `${basename(worker, '.ts')}.mjs`)
  await pack(worker, bundle)
  const left = [...plans]
  let done = 0
  await Promise.all(Array.from({ length: Math.min(plans.length, jobs) }, () => new Promise((finish, fail) => {
    const child = fork(bundle)
    let current = null
    child.on('message', (result) => {
      if (result !== 'ready') {
        heard(result)
        done++
      }
      current = left.shift()
      if (current) child.send(current)
      else {
        child.disconnect()
        finish()
      }
    })
    child.on('exit', (code) => code && fail(new Error(`A run failed: ${JSON.stringify(current)}`)))
  })))
  return done
}
