import {lessons} from './lessons.js'
import {packs} from './scenarios.js'
import {levels} from './placement.js'
export const steps=[3,6,2,2]
export const names=['Clip','Turn','Text','Task']
export const goalsByLevel=[
 ['Listen for the main detail.','Follow the sequence and pick out details.','Identify the speaker’s reasons and constraints.','Listen for reservations or implied criticism.'],
 ['Answer in two short sentences.','Give a reason and a concrete example.','Explain your position, then consider an alternative.','Qualify your claim and respond to a possible objection.'],
 ['Find a key detail in a short text.','Follow the main point and supporting details.','Connect cause, evidence and conclusion.','Identify a hidden assumption or limitation.'],
 ['Use short, clear sentences.','Link your ideas with a reason and an example.','Structure your response and justify a proposal.','Balance different perspectives and adapt the register.']
]
const hard=[
['Welche paradoxe Wirkung hatte die falsche Anzeige?|Sie veranlasste die Gruppe, guten Rat einzuholen|Sie führte zur Stornierung|Sie garantierte einen Sitzplatz','Welcher Maßstab wird kritisiert?|Ein Idealwert ignoriert unterschiedliche Voraussetzungen|Durchschnittswerte sind grundsätzlich unbrauchbar|Der längste Weg gilt als Normalfall'],
['Wie ist die Einladung einzuordnen?|Organisatorische Vorbereitung ohne Zusage|Eine verbindliche Stellenzusage|Eine formale Absage','Was wird Ali positiv ausgelegt?|Das rechtzeitige Benennen eines Hindernisses|Die Teilnahme an allen Seminaren|Die Forderung nach einer Ausnahme'],
['Was empfindet die Person als ironisch?|Die versprochene Erleichterung wird zum Hindernis|Die Band kann schneller spielen als geplant|Das Konzert bleibt im Freien','Was wird an gleichen Beiträgen hinterfragt?|Gleich hohe Kosten können ungleichen Nutzen verdecken|Ein Bus lässt sich nicht gemeinsam finanzieren|Die Fahrt muss für alle kostenpflichtig sein'],
['Warum wird eine Zwischenlösung vorgezogen?|Der Vorstand soll sich nicht auf ungeprüfte Angaben stützen|Sie verhindert sämtliche Rückfragen|Sie ersetzt die Abstimmung dauerhaft','Wovon hängt der Wert der Dokumentation ab?|Davon, ob Lernen oder Schuldzuweisung im Vordergrund steht|Davon, ob die Karten rot sind|Von der Anzahl der gedruckten Seiten'],
['Was erschwert den Vergleich nach dem Wechsel?|Erlernte Strategien bleiben möglicherweise erhalten|Die Aufgaben sind nicht mehr anonym|Die Testdauer wird halbiert','Warum kann eine niedrige Meldezahl täuschen?|Sie kann mangelnde Bereitschaft zur Kritik spiegeln|Sie beweist eine bessere Leistung|Sie weist immer auf geringere Kosten hin'],
['Was soll die offene Frage erkennen lassen?|Wie sich die Vermutung überprüfen lässt|Dass der Gruppe die Zeit ausgegangen ist|Dass die Daten vollständig sind','Wodurch gewinnt die Arbeit an Glaubwürdigkeit?|Die Schlussfolgerung entspricht der Reichweite der Daten|Sie verallgemeinert die Beobachtungen|Sie ersetzt die Befragung durch eine Behauptung'],
['Worum geht es vor allem beim Zusatz?|Die spätere Zuordnung von Kosten|Die sofortige Renovierung|Die Erstattung des Umzugs','Wo liegt der Kern des Konflikts?|Ob für bisherige oder künftige Nutzung gezahlt wird|Ob die Kasse aufgelöst werden muss|Wer den Stromanbieter wählt'],
['Warum kann eine Rückfrage hilfreicher sein als Lob?|Sie deckt eine konkrete Unklarheit auf|Sie macht die Prüfung überflüssig|Sie verschiebt die Frist','Was könnte in der Kurzfassung verloren gehen?|Der vorläufige Charakter einer Aussage|Das Datum jeder Sitzung|Der Name des Teams'],
['Welche Verwechslung droht?|Ein Personalengpass wird für zusätzliche Nachfrage gehalten|Zusätzliche Anrufe gelten als freie Zeit|Die Gruppe verwechselt Anfang und Ende des Tests','Worauf kommt es bei der Bewertung an?|Welche Wahlmöglichkeiten vorher bestanden|Wie viele Gäste im Hotel wohnen|Ob tagsüber ein Kalender verfügbar ist'],
['Wie sicher ist die Prognose für morgen?|Regen garantiert noch keinen regulären Betrieb|Der Betrieb ist definitiv eingestellt|Alle Fahrten wurden bestätigt','Warum lässt sich der Effekt der Schilder schwer bestimmen?|Zwei Maßnahmen wurden gleichzeitig eingeführt|Die Wege sind gleich lang|Die Besucherzahlen sind unbekannt und unverändert'],
['Warum könnte die Meldung noch wichtig sein?|Der Inhalt könnte beschädigt sein|Die Sendung fehlt weiterhin|Der Empfänger ist umgezogen','Welche Kosten bleiben leicht unsichtbar?|Entgangene Käufe durch abgeschreckte Stammkunden|Der ausgewiesene Preis eines Regals|Der Wert eingelagerter Pakete'],
['Was macht einen Irrtum für den Tutor nützlich?|Der Gedankengang lässt sich daran untersuchen|Er verkürzt die Sprechstunde|Er beweist fehlende Vorbereitung','Was relativiert den Rückgang der Trefferquote?|Der Maßstab hat sich verändert|Die Studentin hat das Lernen aufgegeben|Sie hat immer dieselben Aufgaben bearbeitet']
]
const easyWrite=[
 'Du kommst später ins Büro. Sag warum und nenne eine neue Zeit.','Bedanke dich für das Gespräch. Wann kannst du arbeiten?','Lade einen Freund an den Hafen ein. Nenne Ort und Zeit.','Der Bericht kommt später. Sag, wann du ihn schickst.','Beschreibe eine Aufgabe, bei der ein Computer hilft.','Frag deine Dozentin nach dem nächsten Treffen.','Sag dem Vermieter freundlich ab. Nenne einen Grund.','Bitte einen Kollegen, einen Satz zu ändern.','Sag, wann du frei haben möchtest und warum.','Beschreibe deinen Lieblingsweg am Fluss.','Dein Paket fehlt. Bitte um Hilfe.','Lade jemanden zum Lernen ein. Nenne zwei Dinge zum Mitbringen.'
]
const relaxed=[
 'Wie spät ist es?','Wann können Sie beginnen?','Was machen wir bei Regen?','Wann ist der Bericht fertig?','Was macht der Computer?','Wann ist der Kurs?','Was kostet die Wohnung?','Welche Seite fehlt?','Wann arbeiten Sie gern?','Wo ist die Brücke?','Welche Farbe hat die Tür?','Was lernen wir heute?'
]
const simple=[
'Was ist passiert?','Was brauchen Sie noch?','Was ist das Problem?','Welche Idee haben Sie?','Wann geht das?','Was machen wir jetzt?'
]
export const vocabulary=index=>[...lessons[index].words,...packs[index].words]

export function material(index,i,r,k){
 const l=lessons[index],p=packs[index]
 const out={...l,words:vocabulary(index),focus:goalsByLevel[i][r],questions:[]}
 if(i===1){
  let prompt=p.turns[k]
  if(r===0)prompt=k===0?relaxed[index]:simple[k]+' ('+p.turns[k]+')'
  if(r===2&&k===1)prompt+=' Was spricht für und gegen Ihre Wahl?'
  if(r===3)prompt+=' '+['Benennen Sie eine stillschweigende Annahme.','Unterscheiden Sie Wunsch und Voraussetzung.','Relativieren Sie eine erste Einschätzung.','Greifen Sie einen Einwand diplomatisch auf.','Erläutern Sie eine unbeabsichtigte Folge.','Formulieren Sie Ihre Antwort für ein anderes Publikum um.'][k]
  out.speak=r===3?prompt:r===2&&k===2?l.speak+' '+prompt:prompt
  out.example=r===0?['Ich denke, …','Ich brauche …','Das Problem ist …','Wir können …','Es geht am …','Zuerst möchte ich …'][k]:k===0?['Ich muss spätestens um …','An der Stelle reizt mich besonders …','Wie wäre es, wenn wir uns …','Ich könnte Ihnen heute schon …','Im Alltag hilft es mir vor allem bei …','In meinem Vortrag geht es um …','Ich könnte ab dem …','Soweit ich mich erinnere, habe ich …','Am besten würde mir … passen, weil …','Ich schlage vor, wir treffen uns …','Laut Sendungsverfolgung …','Ich würde gerne erklären, wie …'][index]:['','Was diese Frage angeht, …','Für mich ist dabei wichtig, dass …','Eine Möglichkeit wäre, …','Wenn ich das richtig verstehe, …','Zusammenfassend würde ich sagen, …'][k]
 }else if(i===3){
  out.write=r===0?(k?'Schreiben Sie eine kurze Nachfrage zum Thema „'+l.title+'“. Stellen Sie zwei Fragen.':easyWrite[index]):(k?p.letter[0]:l.write)
  if(r>=2)out.write+=' '+(k?'Erklären Sie auch, welche Alternative infrage käme.':'Gehen Sie auf eine mögliche Rückfrage ein.')
  if(r===3)out.write+=' Formulieren Sie einen Vorbehalt, ohne Ihre Hauptaussage abzuschwächen.'
  out.model=k?p.letter[1]:l.model
 }else{
  const a=p.pieces[i===0?k:k+3]
  const parts=a.slice(0,r+1).map(x=>x==='@'?(i===0?l.audio:l.text):x)
  out[i===0?'audio':'text']=parts.join(i===0?' ':'\n\n')
  out.questions.push(a[4].split('|'))
  if(r>=2||r===1&&a[5]==='*')out.questions.push(a[5]==='*'?(i===0?l.aq:l.rq):a[5].split('|'))
  if((r>=1&&k>0)||(r>=2&&k===0)){
   const follow=extra[index][i===0?k:k+3].split('|')
   out.questions.splice(1,0,follow)
  }
  if(r===3&&k===steps[i]-1)out.questions.push(hard[index][i/2].split('|'))
  if(i===2){
   const w=out.words[(k+r*2)%10]
   out.questions.push(['What does “'+w.split('|')[0]+'” mean?',w.split('|')[1],...out.words.filter(x=>x!==w).slice(-2).map(x=>x.split('|')[1])])
   // Reconstruct a real sentence from the paragraph, with its finite verb hidden.
   let lines=parts.at(-1).match(/[^.!?]+[.!?]*/g)
   let found=lines.find(t=>/\b(ist|hat|sind|war|haben|wird|werden|kann|können|soll|sollen|muss|müssen|wurde|wurden|lässt|lassen|gibt)\b/.test(t))
   if(found){
    let m=found.match(/\b(ist|hat|sind|war|haben|wird|werden|kann|können|soll|sollen|muss|müssen|wurde|wurden|lässt|lassen|gibt)\b/)[0]
    let group=[['ist','sind','sein'],['hat','haben','habt'],['war','waren','wart'],['wird','werden','werdet'],['kann','können','kannst'],['soll','sollen','sollst'],['muss','müssen','musst'],['wurde','wurden','wurdest'],['lässt','lassen','lasst'],['gibt','geben','gebt']].find(g=>g.includes(m))
    out.questions.push(['Verb form · '+found.trim().replace(new RegExp('\\b'+m+'\\b'),'___'),m,...group.filter(x=>x!==m)])
   }
  }
 }
 return out
}
export function readLevel(s,i){return levels[s.profile[i].rank]}


// The follow-up question must refer to material heard or read at the new level.
const extra=[
['Wie kommt man trotz der Baustelle zu den Bussen?|Durch die Unterführung|Über das Parkdeck|Nur mit einem Taxi','Warum will Eda zum Schalter?|Um eine schnellere Verbindung zu finden|Um den Bäcker zu bezahlen|Um jemanden abzuholen','Was bewahrt die Person auf?|Eine Bestätigung der Verspätung|Den Kassenbon vom Café|Den Schlüssel für ein Schließfach','Was ist besonders beim Umstieg schwierig?|App und Anzeige stimmen nicht überein|Es gibt keine Busse|Die Fahrkarten fehlen','Welche Information fehlt auf den Schildern?|Wie lange man zu Fuß braucht|Wie teuer der Bus ist|Wie viele Koffer erlaubt sind'],
['Was wird vor einer Rückfrage erwartet?|Ein eigener Versuch|Eine perfekte Lösung|Eine Besprechung mit dem Vorstand','Was kam erst später als Wunsch auf?|Erinnerungen|Ein Kalender|Ein anderer Projektname','Was soll die Person zum Gespräch mitbringen?|Den Stundenplan|Die Präsentation|Das Zeugnis','Was kam besser an als eine pauschale Zusage?|Ein konkreter Plan zum Anpassen der Stunden|Ein sofortiger Arbeitsbeginn|Eine längere Anfahrt','Was möchte Ali dienstags tun?|Von zu Hause arbeiten|Ein Seminar leiten|Ins Büro kommen'],
['Weshalb soll man nach der Suppe fragen?|Sie könnte schon ausverkauft sein|Sie ist nur für die Band|Sie wird erst morgen gekocht','Warum fängt das Konzert später an?|Die Band ist unterwegs aufgehalten worden|Es fehlen Gäste|Das Essen ist nicht fertig','Wer darf zuerst hinein?|Gäste mit Karten|Besucher ohne Karten|Nur die ersten zehn Personen','Warum will die Stadt ähnliche Wochenenden vergleichen?|Um den Einfluss des Wetters einzuschätzen|Um die Speisekarten zu ändern|Um Parkplätze zu zählen','Wer bezahlt den ersten Versuch?|Drei Cafés zusammen|Die Konzertgäste|Die Bahn'],
['Warum sind die Überschriften vorab wichtig?|Der Vorstand braucht Orientierung|Der Drucker ist kaputt|Alle Zahlen sind bereits da','Was fehlt für den zweiten Teil?|Der genaue Betrag|Ein neues Team|Der Name der Kollegin','Wer prüft die Zahlen?|Frau Lang|Die angesprochene Person|Alle gemeinsam','Was unterscheidet die zweite Gruppe?|Der Termin ist vorgegeben|Sie schreibt keine Berichte|Sie besteht nur aus Vorgesetzten','Was mussten die Mitarbeiter früher abwarten?|Eine Entscheidung des Chefs|Die Lieferung der Karten|Das Ende der Woche'],
['Welche Nachrichten werden zusätzlich markiert?|Später umsortierte Anfragen|Alle Bestellungen|Ungelesene private Nachrichten','Was hat das Programm missverstanden?|Eine ironische Bemerkung|Die Lieferadresse|Den Preis des Pakets','Wie werden die Antworten gespeichert?|Anonym|Unter dem Kundennamen|Nur auf Papier','Wann zählt eine Anfrage bisher als erledigt?|Sobald die erste Antwort verschickt ist|Erst nach positiver Rückmeldung|Beim Eingang der Nachricht','Was hindert manche am Melden?|Sie wissen nicht, was danach geschieht|Das Formular ist kostenpflichtig|Sie müssen ihren Namen nennen'],
['Was bekommt man bei Abwesenheit?|Eine schriftliche Zusammenfassung|Ein Video der Sitzung|Eine Ersatzprüfung','Warum ist ein Vergleich schwierig?|Die Texte behandeln unterschiedliche Gruppen|Beide Artikel sind identisch|Der zweite Text fehlt','Was ist für das Ende angedacht?|Eine offene Frage|Eine lange Definition|Ein weiterer Vortrag','Was unterscheidet die beiden Parallelkurse?|Die Gruppengröße|Das Bewertungssystem|Die Regeln für Rückmeldungen','Was untersucht der Student am Ende?|Welche Musik seine Freunde wählen|Wie gut sie rechnen|Wie sich die Noten ändern'],
['Was nimmt der Vormieter mit?|Den Kühlschrank|Den Aufzug|Die gesamte Küche','Warum soll ein zweiter Besuch stattfinden?|Um den Lärm am Abend einzuschätzen|Um die Miete zu zahlen|Um die Küche zu streichen','Was soll im Bad dokumentiert werden?|Ein Fleck an der Wand|Ein kaputtes Fenster|Ein fehlender Schlüssel','Wie gehen die Freunde mit der fehlenden Angabe um?|Sie rechnen mehrere Varianten durch|Sie setzen den Verbrauch auf null|Sie brechen die Suche ab','Welche Kostenfrage ist noch offen?|Ob neue Bewohner direkt mitzahlen|Ob Wasser enthalten ist|Wer den Stromanbieter kennt'],
['Wie soll die Suche nach den wichtigen Sätzen leichter werden?|Durch Markierungen|Durch ein Telefonat mit dem Chef|Durch Löschen der alten Fassung','Wo stehen die Beispiele jetzt?|Unter der Tabelle|In der alten Mail|Auf dem Handy','Was macht die Kollegin als Testleserin geeignet?|Sie kennt die erste Fassung nicht|Sie hat selbst den Text geschrieben|Sie hat die Zahlen geprüft','Was erkennen die Kollegen beim zweiten Versuch?|Sie haben dasselbe Ziel|Sie brauchen einen neuen Chef|Sie sind sich in allem einig','Was muss man jetzt nicht mehr abwarten?|Das nächste Treffen|Eine neue Liste|Die Abgabe'],
['Wie viele Personen braucht der Empfang mindestens?|Zwei|Drei|Eine','Warum muss die Person dienstags früher gehen?|Die Betreuung endet|Sie fährt zur Mutter|Der Sport beginnt','Welcher Ausgleich ist für die Spätschicht geplant?|Späterer Beginn am Folgetag|Mehr Urlaub|Ein freier Monat','Warum wertet man Abteilungen getrennt aus?|Die Arbeitszeiten unterscheiden sich|Alle Antworten enthalten Namen|Die Firma hat mehrere Standorte','Wer darf zuerst wählen?|Wer am vorigen Freitag gearbeitet hat|Wer zuletzt eingestellt wurde|Nur die Leitung'],
['Wer sollte auf der befestigten Strecke bleiben?|Fahrer mit schmalen Reifen|Wer eine Karte dabei hat|Wer zu Fuß geht','Was sollte man am Kiosk besorgen?|Wasser|Brot|Fahrkarten','Welche Alternative haben größere Gruppen?|Über die nächste Brücke fahren|Die Räder im Bus mitnehmen|Ein größeres Boot bestellen','Was möchte die Initiative zunächst ändern?|Die gefährlichsten Kurven|Alle Wege gleichzeitig|Nur die Parkplätze','Was änderte sich eine Woche später?|Der alte Weg war wieder voll|Der zweite Weg war gesperrt|Die Helfer kamen zum ersten Mal'],
['Warum konnte Paul den Hof schlecht prüfen?|Die Lampe war kaputt|Er hatte keinen Schlüssel|Die Tür war zugemauert','Was macht die Adresse schwierig?|Zwei Eingänge haben dieselbe Nummer|Der Straßenname fehlt|Die Apotheke ist umgezogen','Welche Alternative gibt es nach sechs?|Das Paket am nächsten Tag im Büro abholen|Das Paket zurückschicken|Bei der Post übernachten','Wem würde ein Code auf Papier helfen?|Menschen ohne Smartphone|Nur dem Fahrer|Den App-Entwicklern','Was blockiert Platz im Regal?|Späte Abholung|Ein defektes Schloss|Eine neue Kasse'],
['Was wird statt einer Lösung erbeten?|Ein Hinweis auf den ersten Fehler|Eine neue Aufzeichnung|Eine Zusammenfassung der Vorlesung','Was kommt direkt nach der Einzelarbeit?|Ein Vergleich zu zweit|Eine Pause|Ein Blick ins Lösungsbuch','Was wird zuerst besprochen?|Fragen mehrerer Personen|Nur Einzelprobleme|Die nächste Prüfung','Wozu dient das Gegenbeispiel?|Zur Anwendung auf einen neuen Fall|Zum Abschreiben der Definition|Zur Einteilung der Gruppen','Was ergänzt die Studentin nach einer Woche?|Kleine Zeichnungen|Eine mündliche Prüfung|Musik beim Lernen']
]

