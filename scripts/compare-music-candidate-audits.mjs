import { readFileSync } from 'node:fs'
import { summarizeAudit } from './dependency-audit.mjs'
const [baselinePath, candidatePath] = process.argv.slice(2)
if (!baselinePath || !candidatePath) throw new Error('Expected baseline and candidate audit JSON')
const read = path => summarizeAudit(JSON.parse(readFileSync(path, 'utf8')))
const baseline = read(baselinePath), candidate = read(candidatePath)
console.log(JSON.stringify({ baseline, candidate }, null, 2))
if (candidate.blocked) process.exitCode = 1
