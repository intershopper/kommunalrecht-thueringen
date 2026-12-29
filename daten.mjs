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
  return {stand: [...stand][0], quelle: [...quellen][0], normen, ortsrecht: ortsrechtLesen()}
}

function ortsrechtLesen() {
  const basis = new URL('./ortsrecht/elleben/', import.meta.url)
  const datei = name => readFileSync(new URL(name, basis), 'utf8')
  const index = JSON.parse(datei('index.json'))
  const ids = new Set()
  return index.map(({id,titel,quelle,hinweis,seiten}) => {
    if (!/^[a-z0-9-]+$/.test(id) || ids.has(id) ||
        !/^https:\/\/vg-riechheimer-berg\.de\/images\/(?:satzungen\/elleben|amtsblatt\/2026)\/[\w-]+\.pdf$/.test(quelle))
      throw Error('Ungültiger Indexeintrag: '+id)
    ids.add(id)
    const [kopf,...teile] = datei(id+'.md').trim().split('\n## [Seite ')
    if (!kopf.startsWith('# '+titel+'\n') || !kopf.includes('> '+hinweis+'\n') || teile.length !== seiten.length)
      throw Error('Metadaten oder Seitenzahl prüfen: '+id)
    const inhalt = teile.map((teil,i) => {
      const nr = seiten[i]
      const link = quelle+'#page='+nr
      const marke = nr+']('+link+') · '
      if (!teil.startsWith(marke)) throw Error('Seitenverweis prüfen: '+id+' '+nr)
      const [art,...abschnitte] = teil.slice(marke.length).trim().split('\n\n')
      const text = abschnitte.join('\n\n').replace(/^### /gm,'').replace(/^(\d+)\\\./gm,'$1.')
      if (!text) throw Error('Leere Seite: '+id+' '+nr)
      return {nr,art,link,text:text.startsWith('> ') ? '' : text}
    })
    return {id,titel,quelle,hinweis,seiten:inhalt}
  })
}
