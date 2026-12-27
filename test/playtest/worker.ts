import './browser'
import { run, type Plan } from './session'

declare const process: { on: (event: 'message', heard: (plan: Plan) => void) => void; send?: (message: unknown) => void }

// Plans come in one at a time from `run.mjs`, and each result goes back as it is done.
process.on('message', (plan: Plan) => {
  const began = performance.now()
  process.send!({ ...run(plan), seconds: (performance.now() - began) / 1000 })
})
process.send!('ready')
