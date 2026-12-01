import { readFileSync, appendFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export function checkLock(manifest,lock) {
 const errors=[]
 if(lock.lockfileVersion!==3||!lock.packages?.[''])return ['Expected npm lockfile v3 with root package']
 const root=lock.packages['']
 for(const key of ['dependencies','devDependencies','optionalDependencies','peerDependencies']){
  const declared=manifest[key]||{},locked=root[key]||{}
  for(const name of new Set([...Object.keys(declared),...Object.keys(locked)])){
   if(declared[name]!==locked[name])errors.push(key+': '+name+' differs between manifest and lock')
  }
 }
 if(manifest.dependencies?.baileys){
  const spec=manifest.dependencies.baileys
  const isPinnedSha=/#[a-f0-9]{40}$/i.test(spec)
  const isPinnedSemver=/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(spec)
  if(!isPinnedSha&&!isPinnedSemver)errors.push('Baileys must be pinned to an exact version or full commit SHA')
 }
 return errors
}

const levels=['info','low','moderate','high','critical']
export function summarizeAudit(report) {
 if(!report||report.error||!report.metadata?.vulnerabilities||!report.vulnerabilities||typeof report.vulnerabilities!=='object')throw Error('npm audit unavailable or invalid response')
 const counts={}
 for(const level of levels){
  const n=report.metadata.vulnerabilities[level]
  if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid npm audit severity count')
  counts[level]=n
 }
 const packages=Object.entries(report.vulnerabilities).map(([name,v])=>({
  name,severity:v.severity,direct:!!v.isDirect,range:v.range,
  fix:v.fixAvailable===true?'available':v.fixAvailable===false?'none':v.fixAvailable?.version||'unknown',
  major:!!v.fixAvailable?.isSemVerMajor
 })).sort((a,b)=>levels.indexOf(b.severity)-levels.indexOf(a.severity)||a.name.localeCompare(b.name))
 return {counts,packages,blocked:counts.high+counts.critical>0}
}
const readJson=file=>JSON.parse(readFileSync(file,'utf8'))
const clean=v=>String(v??'').replace(/[|\r\n<>]/g,' ').slice(0,180)
function publish(text){
 console.log(text)
 if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,text+'\n')
}
function main(args){
 const [cmd,first,second,project]=args
 if(cmd==='check'){
  const errors=checkLock(readJson(path.join(first,'package.json')),readJson(path.join(first,'package-lock.json')))
  if(errors.length)throw Error(errors.join('\n'))
  console.log('Lockfile manifest consistency verified')
 }else if(cmd==='report'){
  const production=summarizeAudit(readJson(first)),full=summarizeAudit(readJson(second))
  let out='## Dependency audit: '+clean(project)+'\n\n| Severity | Production | Full tree |\n|---|---:|---:|\n'
  for(const l of levels)out+='| '+l+' | '+production.counts[l]+' | '+full.counts[l]+' |\n'
  out+='\n### Production findings\n\n| Package | Severity | Direct | Fix | Major change |\n|---|---|---|---|---|\n'
  for(const p of production.packages)out+='| '+[p.name,p.severity,p.direct?'yes':'no',p.fix,p.major?'yes':'no'].map(clean).join(' | ')+' |\n'
  publish(out)
  if(production.blocked)process.exitCode=1
 }else throw Error('Usage: dependency-audit.mjs check DIR | report PROD_JSON FULL_JSON PROJECT')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 try{main(process.argv.slice(2))}catch(error){console.error(error.message);process.exitCode=2}
}
