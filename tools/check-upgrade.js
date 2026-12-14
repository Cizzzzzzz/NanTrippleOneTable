// Validate v1 -> v2 on a new copy. Never writes to the supplied live database.
import { DatabaseSync,backup } from 'node:sqlite'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import {openStore} from '../server/db.js'
import {samples} from './samples.js'
import {execute} from '../server/runtime.js'
const [input,output]=process.argv.slice(2)
if(!input||!output||existsSync(output))throw Error('check-upgrade <source.sqlite> <new-test-copy.sqlite>')
const original=new DatabaseSync(input,{readOnly:true})
await backup(original,output)
original.close()
const db=openStore(output)
try{
 const saved=db.all('SELECT id,game,version,window,state FROM matches WHERE ended IS NULL')
 const errors=samples(db)
 assert.deepEqual(errors,[])
 assert.equal(db.one('SELECT count(*) n FROM releases LEFT JOIN engines USING(game,version) WHERE engines.game IS NULL').n,0)
 assert.deepEqual(saved,db.all('SELECT id,game,version,window,state FROM matches WHERE ended IS NULL'))
 for(const match of saved){
   const seats=db.all('SELECT seat FROM participants WHERE match=? ORDER BY seat',match.id).map(p=>p.seat)
   const {worker}=db.one('SELECT worker FROM engines WHERE game=? AND version=?',match.game,match.version)
   const state=JSON.parse(match.state)
   const out=await execute(worker,{op:'project',seats,state})
   assert.deepEqual(out.state,state)
   assert.equal(out.views.length,1+seats.length)
   console.log(match.game,match.version,'window',match.window,'projections',out.views.length)
 }
 assert.deepEqual(db.all('PRAGMA foreign_key_check'),[])
 assert.equal(db.one('PRAGMA integrity_check').integrity_check,'ok')
 console.log('migration OK')
}finally{db.db.close()}
