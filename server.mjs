import { createInterface } from 'node:readline'
import { lesen } from './daten.mjs'
import { server } from './mcp.ts'

const anfragen = server(lesen())
for await (const zeile of createInterface({input:process.stdin, crlfDelay:Infinity})) {
  let nachricht
  try {
    nachricht = JSON.parse(zeile)
  } catch {
    console.log(JSON.stringify({jsonrpc:'2.0', id:null, error:{code:-32700, message:'Ungültiges JSON'}}))
    continue
  }
  const antwort = anfragen(nachricht)
  if (antwort) console.log(JSON.stringify(antwort))
}
