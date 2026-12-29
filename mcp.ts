// Lesender MCP-Server. Dieselbe Implementierung läuft im Portal und über stdio.
type Norm = { nr: string; titel: string; text: string }
type Bestand = { stand: string; quelle: string; normen: Norm[]; ortsrecht: Dokument[] }
type Regel = [RegExp, string, string, string[]]
const themen: Regel[] = [
  [/umlauf|schriftlich abstimm/, '§ 36a Abs. 2 und 3, § 40 Abs. 3',
    'Ein Umlaufbeschluss setzt unter anderem eine festgestellte Notlage voraus. Auch eine Sitzung per Video muss unmöglich und der Beschluss unaufschiebbar sein. Drei Viertel der Mitglieder müssen dem Verfahren zustimmen. Wahlen sind ausgeschlossen. Beachten Sie auch Antrag und Bekanntmachung.', ['36a','40']],
  [/befangen|interessenkonflikt|persönlich.{0,6}beteilig|verwandt|mitstimmen/, '§ 38 Abs. 1 bis 3',
    'Ein unmittelbarer persönlicher Vor- oder Nachteil kann Beratung und Abstimmung ausschließen. Der Betroffene muss die Umstände vor der Beratung offenlegen. Der Gemeinderat entscheidet in seiner Abwesenheit. Prüfen Sie den Personenkreis und die Ausnahmen, besonders bei Wahlen.', ['38']],
  [/eilentscheid|dringlichkeitsentscheid|bürgermeister.{0,45}(im notfall|dringend)/, '§ 30',
    'Der Bürgermeister kann anstelle des Rates oder Ausschusses entscheiden, wenn ein Aufschub bis zur Sitzung der Gemeinde Nachteile bringen kann und kein Beschluss nach § 36a gefasst wird. Gründe und Erledigung sind den Ratsmitgliedern unverzüglich mitzuteilen.', ['30','36a']],
  [/einwohnerfrage|bürgerfrage|fragen? (an den gemeinderat|stellen)|fragestunde/, '§ 15 Abs. 1a',
    'Der Gemeinderat soll Einwohnern in öffentlichen Sitzungen Gelegenheit für Fragen und Vorschläge zu Gemeindeangelegenheiten geben. Einzelheiten stehen in der Hauptsatzung.', ['15']],
  [/protokoll|niederschrift/, '§ 42 Abs. 3',
    'Bürger können die Niederschriften öffentlicher Sitzungen bei der Gemeindeverwaltung einsehen. Für Ratsmitglieder gelten weitergehende Rechte. Die Vorschrift allein klärt keine Veröffentlichung im Internet.', ['42','40']],
  [/akteneinsicht|auskunftsrecht|auskunft.{0,32}bürgermeister/, '§ 22 Abs. 3',
    'Bei der Kontrolle des Beschlussvollzugs kann der Gemeinderat Auskunft und Akteneinsicht verlangen. Verlangt ein Viertel seiner Mitglieder dies, muss der Rat tätig werden. Für die Einsicht beauftragt er Ausschüsse oder bestimmte Ratsmitglieder. Individuelle Ansprüche sind gesondert zu prüfen.', ['22']],
  [/einlad|ladungsfrist|einberufungsfrist/, '§ 35 Abs. 2, 3 und 7',
    'Zwischen Zugang der Einladung und Sitzung müssen regulär vier volle Kalendertage liegen. Bei Dringlichkeit gelten besondere Voraussetzungen. Prüfen Sie auch die Vorgaben für eine elektronische Einladung.', ['35']],
  [/sondersitz|zusätzlich.{0,8}sitz|einberuf|sitzung.{0,24}(verlang|beantrag|erzwing)|wie oft.{0,50}(sitz|tag)/, '§ 35 Abs. 1 und 7',
    'Der Bürgermeister beruft den Rat ein. Ein Viertel der Ratsmitglieder kann schriftlich mit Angabe des Gegenstands die unverzügliche Einberufung verlangen. Wurde er in den letzten drei Monaten bereits beraten, muss sich die Sach- oder Rechtslage wesentlich geändert haben. Regulär soll der Rat mindestens vierteljährlich tagen.', ['35']],
  [/tagesordnung/, '§ 35 Abs. 4 bis 7',
    'Eine Fraktion oder ein Viertel der Ratsmitglieder kann einen Tagesordnungspunkt für die nächste Sitzung schriftlich beantragen. Beachten Sie die Ausnahme für bereits beratene Themen sowie die besonderen Regeln für Ergänzungen während der Sitzung.', ['35']],
  [/beschlussfähig|quorum/, '§ 36',
    'Regulär müssen alle zu Ladenden ordnungsgemäß geladen und die Mehrheit der Mitglieder anwesend und stimmberechtigt sein. Für eine zweite Einladung und persönliche Beteiligung gelten Sonderregeln.', ['36','38']],
  [/geheim.{0,18}(abstimm|wahl)|stimmengleich|mehrheit|stimmenthalt|enthalten.{0,12}abstimm/, '§ 39 Abs. 1 und 2',
    'Für Beschlüsse zählt regelmäßig die Mehrheit der Ja- und Nein-Stimmen. Bei Gleichstand ist der Antrag abgelehnt. Enthaltungen sind zulässig. Wahlen und gesetzlich vorgeschriebene besondere Mehrheiten sind gesondert zu betrachten.', ['39','36']],
  [/(öffentlich|zuschau|zuhör|besuch|teilnehm|dabei sein|ausschluss).{0,55}(sitzung|gemeinderat tagt)|(sitzung|gemeinderat tagt).{0,55}(öffentlich|zuschau|zuhör|besuch|teilnehm|dabei sein|ausschluss)/, '§ 40 Abs. 1',
    'Gemeinderatssitzungen sind grundsätzlich öffentlich. Das Wohl der Allgemeinheit oder berechtigte Interessen Einzelner können entgegenstehen. Über den Ausschluss der Öffentlichkeit berät und entscheidet der Rat nicht öffentlich.', ['40','35']],
  [/(beschl[uü]ss|beschluss).{0,40}(veröffent|bekannt|öffentlich)|(veröffent|bekannt).{0,40}beschl[uü]ss/, '§ 40 Abs. 2 und 3',
    'Beschlüsse aus öffentlicher Sitzung sind unverzüglich ortsüblich bekannt zu machen. Bei nicht öffentlichen Beschlüssen entscheidet der Rat, wann die Geheimhaltungsgründe entfallen sind. Für Umlaufbeschlüsse gelten eigene Vorgaben.', ['40']],
  [/bürgermeister.{0,70}(allein|selbst|auftrag|vergeb|vergab|ohne|eigenständig)|auftrag.{0,45}bürgermeister/, '§ 29 Abs. 2 und 4, § 22 Abs. 3',
    'Die Zuständigkeit hängt von der Aufgabe und einer möglichen Übertragung ab. Bei laufenden eigenen Angelegenheiten sind grundsätzliche Bedeutung und erhebliche Verpflichtungen zu prüfen. Ein Betrag allein genügt nicht. Prüfen Sie Hauptsatzung, Beschlüsse, Haushalts- und Vergaberecht.', ['29','22','26']],
  [/bürgerbegehren|bürgerentscheid|ratsreferendum/, '§ 17',
    'Ein Bürgerbegehren kann Angelegenheiten des eigenen Wirkungskreises betreffen. Einzelheiten und weitere Voraussetzungen regelt das ThürEBBG außerhalb dieser Sammlung.', ['17','2']],
]

const ignorieren = new Set(('aber als auch auf aus bei bis das dem den der des die durch ein eine einer einen einem eines für gegen haben hat ich ihre kann können könnte man mit muss müssen nach oder sind sich sie soll sollen ist und uns von vor wann warum was welche welcher welchen wer wie wird wir zur zum darf dürfen dürften wenn über thürko thüringer kommunalordnung').split(' '))

type Seite = {nr:number; art:string; link:string; text:string}
type Dokument = {id:string; titel:string; quelle:string; hinweis:string; seiten:Seite[]}

const ortsthemen: [RegExp,string,string[]][] = [
  [/baum|bäum|fällgenehmigung|stammumfang/, 'baumschutzsatzung', ['bäume','geschützte bäume','verbotene maßnahmen','ausnahmen und befreiungen']],
  [/hundesteuer|\bhund(e|es|en)?\b/, 'hundesteuersatzung', ['hund','steuersatz']],
  [/schnee|winterdienst|streupflicht|gehweg.{0,15}räum/, 'strassenreinigung', ['schnee','winterdienst']],
  [/gemeinderaum|gemeinderäum|dorf(gemeinschafts)?haus|gemeinschaftszimmer|saalmiete/, 'gemeinderaeume', ['miete']],
  [/grundsteuer|gewerbesteuer|hebes[aä]tz/, 'hebesatzung', ['steuersätze']],
  [/einwohnerfrage|fragestunde/, 'hauptsatzung', ['einwohnerfragestunde']],
]

function ortssuche(daten: Bestand, eingabe: string, bereich:string) {
  const frage = eingabe.toLowerCase().trim().replace(/\s+/g,' ')
  const nummer = frage.match(/(?:§+|paragraf|paragraph)\s*(\d+[a-z]?)\b/)?.[1] ?? frage.match(/^(\d+[a-z]?)(?:\s+abs.*)?$/)?.[1]
  const genannt = daten.ortsrecht.filter(d => frage.includes(d.titel.toLowerCase()) ||
    (d.id.length > 6 && frage.includes(d.id)))
  const thema = ortsthemen.find(([muster]) => muster.test(frage))
  const gezielt = genannt.length > 0 || !!thema
  const nurLand = bereich === 'alle' && (frage.includes('thürko') || frage.includes('kommunalordnung') ||
    (!!nummer && !gezielt && !/ortsrecht|satzung|geschäftsordnung/.test(frage)))
  const nurOrt = bereich !== 'alle' || (!nurLand && (gezielt || /ortsrecht|geschäftsordnung/.test(frage)))
  const woerter = [...new Set(frage.match(/[a-zäöüß]{3,}/g) ?? [])]
    .filter(w => !ignorieren.has(w) && !['elleben','hier','gemeinde','ortsrecht','abs','absatz','bin','mein','meinen','mir','darfst','sein','mich','eine','diese','diesen','gilt','kostet'].includes(w))
    .map(w => w.length > 5 ? w.replace(/(ern|en|es|e|n|s)$/,'') : w)
  const treffer = nurLand ? [] : daten.ortsrecht.flatMap(doc => {
    const einzeln = bereich === doc.id
    if (!einzeln && bereich !== 'elleben' && bereich !== 'alle') return []
    if (!einzeln && genannt.length && !genannt.includes(doc)) return []
    const passend = thema && thema[1] === doc.id
    if (thema && !passend && !einzeln && !genannt.length) return []
    const begriffe = passend ? [...woerter,...thema[2]] : woerter
    const titel = doc.titel.toLowerCase()
    const seiten = doc.seiten.flatMap(seite => {
      const text = seite.text.toLowerCase()
      if (!text) return []
      const paragraph = nummer && text.split('\n').some(s => s.startsWith('§ '+nummer+' ') || s === '§ '+nummer)
      if (nummer && !paragraph) return []
      let wert = paragraph ? 10 : 0
      for (const w of begriffe) {
        if (text.includes(w)) wert += 3
        if (titel.includes(w) && (text.includes(w) || seite.nr === doc.seiten[0]?.nr)) wert += 2
      }
      if (!wert) return []
      if (passend && doc.id === 'baumschutzsatzung' && text.includes('verbotene maßnahmen')) wert += 6
      if (seite.art.includes('Änderung')) wert += 4
      return [{seite,wert}]
    }).sort((a,b) => b.wert-a.wert || (a.seite.art.includes('Änderung') ? b.seite.nr-a.seite.nr : a.seite.nr-b.seite.nr))
    if (!seiten.length) return []
    const {id,hinweis,quelle} = doc
    return [{id,titel:doc.titel,hinweis,quelle,wert:seiten[0]!.wert+(passend ? 20 : 0),
      seiten:seiten.slice(0,4).map(s => s.seite)}]
  }).sort((a,b) => b.wert-a.wert).slice(0,4)
  return {nurOrt,treffer}
}


function suchen(daten: Bestand, eingabe: string, bereich = 'thuerko') {
  const ort = bereich === 'thuerko' ? {nurOrt:false,treffer:[]} : ortssuche(daten,eingabe,bereich)
  const frage = eingabe.toLowerCase().trim().replace(/\s+/g,' ')
  // Auch Schreibweisen wie „§ 130 b“ und „35 Abs. 1“ müssen eindeutig sein.
  const nummer = (frage.match(/(?:§+|paragraf|paragraph)\s*(\d+ ?[a-z]?)\b/)?.[1] ??
    frage.match(/^(\d+ ?[a-z]?)(?= ?(?:abs\b|absatz\b|thürko\b|$))/)?.[1])?.trim().replace(' ','')
  const abs = frage.match(/(?:absatz|abs\.?)\s*(\d+[a-z]?)/)?.[1]
  const anderesGesetz = /\b(bgb|stgb|baugb|gg|dsgvo|vwvfg|thürebbg|thürkwg)\b/.test(frage) && !frage.includes('thürko')
  const thema = ort.nurOrt || nummer || anderesGesetz || /kreistag|landrat|landkreis|ortsteilrat|ortschaftsrat|ausschuss/.test(frage)
    ? undefined : themen.find(([muster]) => muster.test(frage))
  const woerter = [...new Set(frage.match(/[a-zäöüß]{3,}/g) ?? [])].filter(w => !ignorieren.has(w))
  const treffer = ort.nurOrt || anderesGesetz ? [] : daten.normen.map(norm => {
    const titel = norm.titel.toLowerCase()
    const volltext = norm.text.toLowerCase()
    const absatz = norm.nr === nummer && abs ? norm.text.split(/\n\n(?=\(\d+[a-z]?\) )/).find(t => t.startsWith('('+abs+') ')) : undefined
    let punkte = 0
    if (nummer) punkte = norm.nr === nummer && (!abs || absatz) ? 1 : 0
    else if (thema) {
      const stelle = thema[3].indexOf(norm.nr)
      if (stelle >= 0) punkte = 10 - stelle
    } else for (const wort of woerter) {
      const stamm = wort.length > 5 ? wort.replace(/(ern|en|er|es|e|n|s)$/, '') : wort
      punkte += titel.includes(stamm) ? 8 : volltext.includes(stamm) ? 1 : 0
    }
    return {norm, punkte, absatz}
  }).filter(x => x.punkte > 0).sort((a,b) => b.punkte-a.punkte).slice(0,5)
  const fundstellen = treffer.map(({norm,absatz}) => ({
    ...norm, auszug: absatz ?? '',
    warnung: norm.nr === '130b' ? 'Absätze 10 und 11 sind für nichtig erklärt. Siehe Fußnote.' : '',
    link: 'https://www.landesrecht.online/TH/Th%C3%BCrKO/' + norm.nr,
  }))
  return {
    stand: daten.stand, quelle: daten.quelle, ortsrecht:ort.treffer,
    bezug: thema?.[1] ?? '',
    hinweis: thema?.[2] ?? (fundstellen.length || ort.treffer.length
      ? 'Lesen Sie die Fundstellen im Zusammenhang. Aus den Treffern allein ergibt sich keine Erlaubnis.'
      : 'Keine passende Fundstelle gefunden. Versuchen Sie einen anderen Begriff oder eine Paragraphennummer. Die Frage bleibt offen.'),
    grenze: 'Unamtliche Arbeitsfassung. Keine verbindliche Rechtsberatung. Aktuelles Landesrecht, örtliche Satzungen und weitere Vorschriften prüfen.',
    fundstellen,
  }
}

export type Antwort = ReturnType<typeof suchen>
const werkzeug = {
  name: 'thuerko_fragen',
  description: 'Sucht in der ThürKO nach Frage, Stichwort oder § mit Absatz. Arbeitshinweise getrennt vom Wortlaut. Keine verbindliche Rechtsauskunft.',
  inputSchema: {type:'object', properties:{frage:{type:'string',minLength:1,maxLength:500}},required:['frage'],additionalProperties:false},
  annotations: {readOnlyHint:true, destructiveHint:false, openWorldHint:false},
}

type Nachricht = {jsonrpc: string; id?: string|number; method: string; params?: {protocolVersion?:string; clientInfo?:{name:string;version:string}; capabilities?:object; name?:string; arguments?:{frage?:string;bereich?:string}}}

export function server(daten: Bestand) {
  const bereiche = ['alle','elleben',...daten.ortsrecht.map(d => d.id)]
  const gemeinsam = {
    ...werkzeug, name:'kommunalrecht_fragen',
    description:'Sucht in ThürKO und Ortsrecht Elleben. Ohne Gesetzesnamen beziehen sich Paragraphennummern standardmäßig auf die ThürKO. Für Ortsrecht bereich elleben oder Dokument-ID angeben. Ungeprüfte Abschriften, Änderungen und Originalseiten prüfen.',
    inputSchema:{...werkzeug.inputSchema,properties:{...werkzeug.inputSchema.properties,
      bereich:{type:'string',enum:bereiche,default:'alle'}}},
  }
  let bereit = false
  let gestartet = false
  return (anfrage: Nachricht) => {
    const basis = { jsonrpc:'2.0', id:anfrage?.id ?? null }
    const fehler = (code:number,message:string) => ({...basis,error:{code,message}})
    if (!anfrage || anfrage.jsonrpc !== '2.0' || typeof anfrage.method !== 'string')
      return fehler(-32600,'Ungültige Anfrage')
    const {id,method,params} = anfrage
    if (id === undefined) {
      if (method === 'notifications/initialized' && gestartet) bereit = true
      return
    }
    if (method === 'ping') return {...basis,result:{}}
    if (method === 'initialize') {
      gestartet = true
      const version = params?.protocolVersion ?? ''
      return {...basis,result:{
        protocolVersion:['2025-11-25','2025-06-18','2025-03-26','2024-11-05'].includes(version) ? version : '2025-11-25',
        capabilities:{tools:{}}, serverInfo:{name:'thuerko',version:'1.1.0'},
      }}
    }
    if (!bereit) return fehler(-32002,'Initialisierung fehlt')
    if (method === 'tools/list') return {...basis,result:{tools:[werkzeug,gemeinsam]}}
    if (method !== 'tools/call') return fehler(-32601,'Unbekannte Methode')
    const frage = params?.arguments?.frage
    const kombiniert = params?.name === gemeinsam.name
    const bereich = kombiniert && params?.arguments?.bereich !== undefined ? params.arguments.bereich : 'alle'
    if ((!kombiniert && params?.name !== werkzeug.name) || typeof frage !== 'string' || !frage.trim() ||
        frage.length > 500 || !bereiche.includes(bereich) ||
        Object.keys(params?.arguments ?? {}).some(k => k !== 'frage' && !(kombiniert && k === 'bereich')))
      return fehler(-32602,'Werkzeug und Frage prüfen (1 bis 500 Zeichen)')
    const antwort = suchen(daten, frage, kombiniert ? bereich : undefined)
    return {...basis,result:{
      structuredContent:antwort,
      content:[{type:'text',text:JSON.stringify(antwort)}],
    }}
  }
}
