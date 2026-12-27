// node bundle.mjs <script.ts> <out.mjs>: one file Node can run, made with the game's own tools.
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
const { rolldown } = await import(pathToFileURL(createRequire(`${process.cwd()}/game/package.json`).resolve('rolldown')))
const made = await rolldown({ input: process.argv[2], platform: 'node', logLevel: 'silent' })
await made.write({ file: process.argv[3], format: 'esm' })
