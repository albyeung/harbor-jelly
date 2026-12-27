import '../playtest/browser'
import { course, type Course } from './course'

declare const process: { on: (event: 'message', heard: (plan: Course) => void) => void; send?: (message: unknown) => void }
process.on('message', (plan: Course) => process.send!(course(plan)))
process.send!('ready')
