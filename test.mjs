import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {lesen} from './daten.mjs'
import {server} from './mcp.ts'

const daten = lesen()
const rpc = server(daten)
const start = {jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'Test',version:'1'}}}
const bereit = {jsonrpc:'2.0',method:'notifications/initialized'}
const liste = {jsonrpc:'2.0',id:2,method:'tools/list'}
const aufruf = frage => ({jsonrpc:'2.0',id:3,method:'tools/call',params:{name:'thuerko_fragen',arguments:{frage}}})
rpc(start)
rpc(bereit)
const fragen = frage => rpc(aufruf(frage)).result.structuredContent

test('Alle Normen sind einzeln adressierbar', () => {
  assert.equal(daten.normen.length,146)
  for(const norm of daten.normen) {
    const [treffer] = fragen('§ '+norm.nr).fundstellen
    assert.equal(treffer.nr,norm.nr)
    assert.equal(treffer.text,norm.text)
  }
  assert.match(fragen('§ 130b Abs. 11').fundstellen[0].text,/für nichtig erklärt/)
  assert.match(fragen('§ 130 b Abs. 10').fundstellen[0].warnung,/nichtig/)
  assert.equal(fragen('35 Abs. 1').fundstellen[0].nr,'35')
  assert.deepEqual(fragen('§ 29 BauGB').fundstellen,[])
  assert.match(fragen('§ 124').fundstellen[0].titel,/aufgehoben/)
  assert.match(fragen('§ 29 Abs. 2').fundstellen[0].auszug,/2\. die Angelegenheiten/)
  assert.match(fragen('§ 15 Abs. 1a').fundstellen[0].auszug,/Einwohnerfragestunde/)
  assert.equal(fragen('§ 40 Abs. 88').fundstellen.length,0)
})
test('Fragen, Stichworte und unbekannte Begriffe', () => {
  for (const [frage,nr] of [
    ['Sind Gemeinderatssitzungen öffentlich?', '40'],
    ['Wann bin ich befangen?', '38'],
    ['Wie kann ich eine zusätzliche Sitzung verlangen?', '35'],
    ['Darf der Bürgermeister allein entscheiden?', '29'],
    ['Wann ist der Rat beschlussfähig?', '36'],
    ['Umlaufverfahren', '36a'], ['Welche Regeln gelten für das Bürgerbegehren?', '17'],
    ['Haushaltssicherungskonzept','53a'],
  ]) assert.equal(fragen(frage).fundstellen[0].nr,nr)
  for (const f of ['§ 999','xyzzy','dürfen wir das?']) assert.deepEqual(fragen(f).fundstellen,[])
})
test('Unzulässige Eingaben und Schreibzugriffe werden abgewiesen', () => {
  assert.equal(server(daten)(liste).error.code,-32002)
  for (const f of [' ',null,34,'a'.repeat(501)]) assert.equal(rpc(aufruf(f)).error.code,-32602)
  assert.equal(rpc({...liste,method:'tools/write'}).error.code,-32601)
})
test('MCP über Standardein- und -ausgabe', () => {
  const input = [start,bereit,liste,aufruf('§ 35')].map(x=>JSON.stringify(x)).join('\n')+'\n'
  const prozess = spawnSync(process.execPath,['server.mjs'],{input,encoding:'utf8'})
  assert.equal(prozess.status,0,prozess.stderr)
  const [init,tools,antwort] = prozess.stdout.trim().split('\n').map(x=>JSON.parse(x))
  assert.equal(init.result.protocolVersion,'2025-11-25')
  assert.equal(tools.result.tools[0].annotations.readOnlyHint,true)
  assert.equal(antwort.result.structuredContent.fundstellen[0].nr,'35')
})

const lokal = (frage,bereich='alle') => rpc({...aufruf(frage),params:{name:'kommunalrecht_fragen',arguments:{frage,bereich}}})
test('Index, PDF-Seiten und Änderungsstände der Gemeinde Elleben', () => {
  assert.equal(daten.ortsrecht.length,16)
  assert.equal(daten.ortsrecht.slice(0,14).flatMap(d=>d.seiten).length,82)
  for(const d of daten.ortsrecht) {
    assert.ok(d.seiten.some(s=>s.text))
    for(const s of d.seiten) assert.equal(s.link,d.quelle+'#page='+s.nr)
  }
  const baum = lokal('Darf ich einen Baum fällen?').result.structuredContent
  assert.deepEqual(baum.fundstellen,[])
  assert.deepEqual(baum.ortsrecht.map(d=>d.id),['baumschutzsatzung'])
  assert.match(baum.ortsrecht[0].seiten[0].text,/Verbotene Maßnahmen/)
  assert.match(baum.ortsrecht[0].hinweis,/50.000,00 EUR/)
  assert.match(baum.ortsrecht[0].seiten.find(s=>s.nr===1).text,/mindestens 80 cm/)
  for(const [frage,id,seite] of [
    ['§ 11 Hauptsatzung','hauptsatzung',15],
    ['Wann muss ich Schnee räumen?','strassenreinigung',7],
    ['Was kostet die Hundesteuer?','hundesteuersatzung',4],
    ['Einwohnerfragestunde','hauptsatzung',11],
    ['Haushaltssatzung 2026','haushalt-2026',2],
  ]) {
    const [doc] = lokal(frage).result.structuredContent.ortsrecht
    assert.equal(doc.id,id)
    assert.equal(doc.seiten[0].nr,seite)
  }
})
test('Abgrenzung von Orts- und Landesrecht', () => {
  assert.equal(rpc(liste).result.tools[1].annotations.readOnlyHint,true)
  const ort = lokal('§ 6','baumschutzsatzung').result.structuredContent
  assert.match(ort.ortsrecht[0].seiten[0].text,/Ausnahmen und Befreiungen/)
  assert.deepEqual(ort.fundstellen,[])
  assert.equal(lokal('§ 6').result.structuredContent.fundstellen[0].nr,'6')
  for (const f of ['§ 999','xyzzy','§ 35','Wann bin ich befangen?']) assert.deepEqual(lokal(f).result.structuredContent.ortsrecht,[])
  assert.equal(lokal('§ 6','../').error.code,-32602)
  assert.equal(lokal('Hund',null).error.code,-32602)
})
test('Zahlbeträge bleiben mit Tabellenzeilen verbunden', () => {
  const seite = (id,nr) => daten.ortsrecht.find(d=>d.id===id).seiten.find(s=>s.nr===nr).text
  assert.match(seite('hebesatzung',1),/Gewerbesteuer – 400 v. H./)
  assert.match(seite('hauptsatzung',15),/OT Riechheim – 205,00 €/)
  assert.match(seite('gemeinderaeume',1),/Gemeinschaftszimmer Gügleben – 35,00 €/)
  assert.match(seite('hundesteuersatzung',4),/ersten Hund 30,00 € für den zweiten Hund 50,00 €/)
  assert.match(seite('sondernutzungsgebuehren',7),/3.09 .*Informationsstände .*3,50 p\/T/)
})
