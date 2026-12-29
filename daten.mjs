import { readdirSync, readFileSync } from 'node:fs'

const pfad = new URL('./thuerko/', import.meta.url)
export function lesen() {
  const normen = []
  const stand = new Set()
  const quellen = new Set()
  for (const datei of readdirSync(pfad).filter(x => /^\d+[a-z]?\.md$/.test(x)).sort((a,b) => a.localeCompare(b, 'de', {numeric:true}))) {
    const nr = datei.slice(0, -3)
    const [inhalt, meta] = readFileSync(new URL(datei, pfad), 'utf8').split('\n---\n')
    const [kopf, ...teile] = inhalt.trim().split('\n\n')
    const [, nummer, titel] = kopf.match(/^# § (\d+(?: ?[a-z](?= ))?) (.+)$/)
    if (nummer.replace(' ', '') !== nr) throw Error(datei)
    stand.add(meta.match(/Änderung vom (\d+\.\d+\.\d+)/)[1])
    quellen.add(meta.match(/\[Landesrecht Thüringen\]\((https:[^)]+)\)/)[1])
    normen.push({nr, titel, text: teile.join('\n\n').replace(/^(\d+)\\\./gm, '$1.')})
  }
  if (stand.size !== 1 || quellen.size !== 1 || normen.length !== 146) throw Error('Bestand uneinheitlich')
  return {stand: [...stand][0], quelle: [...quellen][0], normen}
}
