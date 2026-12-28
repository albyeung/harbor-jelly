import { rolldown } from 'rolldown'
const [i,o]=process.argv.slice(2); const b=await rolldown({input:i,platform:'node',logLevel:'silent'}); await b.write({file:o,format:'esm'})
