import {readdir,lstat,unlink,rmdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
export const TEMP_RETENTION_MS=24*60*60*1000

// Only caller-selected application-owned temp directory; never follows symlinks.
// Age is an additional safeguard, not a guarantee that no long-running file is active.
export async function pruneTemp(root,{now=Date.now(),minAge=TEMP_RETENTION_MS,maxEntries=2000}={}){
 const path=resolve(root),stats={removed:0,skipped:0,errors:0,visited:0}
 if(!Number.isSafeInteger(now)||!Number.isSafeInteger(minAge)||minAge<TEMP_RETENTION_MS||!Number.isSafeInteger(maxEntries)||maxEntries<1)throw Error('Invalid cleanup limits')
 const rootStat=await lstat(path).catch(error=>{if(error.code==='ENOENT')return null;throw error})
 if(!rootStat||!rootStat.isDirectory()||rootStat.isSymbolicLink())return stats
 async function walk(dir,depth){
  if(depth>8)return
  for(const item of await readdir(dir,{withFileTypes:true})){
   if(stats.visited>=maxEntries)return
   stats.visited++
   const file=join(dir,item.name)
   try{
    const info=await lstat(file)
    if(info.isSymbolicLink()){stats.skipped++;continue}
    if(info.isDirectory()){
     await walk(file,depth+1)
     if(now-info.mtimeMs>=minAge)await rmdir(file).catch(error=>{if(!['ENOTEMPTY','EEXIST','ENOENT'].includes(error.code))throw error})
    }else if(info.isFile()&&now-info.mtimeMs>=minAge){
     await unlink(file);stats.removed++
    }else stats.skipped++
   }catch(error){if(error.code!=='ENOENT')stats.errors++}
  }
 }
 await walk(path,0)
 return stats
}
