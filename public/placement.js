// Independent, low-stakes routing checks. None of these texts occur in the practice pack.
export const levels=['A2','B1','B2','C1']
export const defaults=[1,1,2,1]
export function upgrade(s){
 s.profile??=defaults.map(rank=>({rank,source:'Starter',trail:[],changes:[]}))
 s.placement??={};s.modules??={};s.autoLevel??=true;s.levelLog??=[]
 return s
}
export function setRank(s,i,rank,source,date){
 const p=s.profile[i]
 if(!p||!Number.isInteger(rank)||!levels[rank])throw Error('Invalid level.')
 p.changes.push({date,from:p.rank,to:rank,source})
 p.rank=rank;p.source=source;p.trail=[]
 delete s.placement[i]
}
export function assessStep(run,score){
 let rank=run.rank,pass=score>=2
 run.steps.push({rank,score})
 if(pass&&rank>0&&rank<3){run.rank++;return null}
 if(!pass&&rank===1){run.rank=0;return null}
 return pass?rank:Math.max(rank-1,0)
}
export function progression(s,i,index,score,date,rank,assisted=false){
 const p=s.profile[i]
 if(!s.autoLevel||p.rank!==rank||assisted||!Number.isFinite(score))return ''
 p.trail=p.trail.filter(x=>x.index!==index).concat({index,date,score}).slice(-3)
 if(p.trail.length!==3||new Set(p.trail.map(x=>x.date)).size<2)return ''
 if(p.trail.every(x=>x.score>=80)&&rank<3){
  setRank(s,i,rank+1,i%2?'Self-rated progress':'Practice progress',date)
  return 'New practice level · '+levels[rank+1]
 }
 if(p.trail.every(x=>x.score<55)&&rank>0)return 'Consider trying '+levels[rank-1]+' in Skill levels.'
 return ''
}
const quiz=(text,...items)=>({text,items:items.map(x=>x.split('|'))})
const task=(prompt,...checks)=>({prompt,checks})
export const tests=[
[
quiz('Hallo, hier ist Lena aus der Bücherei. Dein Buch ist da. Heute schließen wir schon um vier. Morgen kannst du bis sieben kommen. Bring bitte deinen Ausweis mit. Das Buch bleibt bis Freitag für dich hier.',
'Wo arbeitet Lena?|In der Bücherei|In der Schule|Im Reisebüro',
'Bis wann ist morgen geöffnet?|Bis sieben Uhr|Bis vier Uhr|Bis neun Uhr',
'Was sollst du mitbringen?|Einen Ausweis|Das alte Buch|Eine Tasche'),
quiz('Hallo Tom, ich bin’s, Sara. Du, wegen des Kochkurses am Donnerstag gibt es eine Änderung. Die Küche in der Schule wird gerade renoviert. Wir treffen uns deshalb im Gemeindehaus, und zwar schon um halb sechs statt um sechs. Kannst du auf dem Weg noch frische Kräuter besorgen? Alles andere bringt der Kursleiter mit. Falls du direkt von der Arbeit kommst und es knapp wird, sag kurz Bescheid. Dann gehe ich selbst einkaufen.',
'Was ändert sich außer dem Ort?|Die Anfangszeit|Der Wochentag|Der Kursleiter',
'Wann geht es los?|Um 17.30 Uhr|Um 18.00 Uhr|Um 18.30 Uhr',
'Wann kauft Sara selbst ein?|Wenn Tom es zeitlich nicht schafft|Wenn der Kursleiter absagt|Wenn die Küche fertig ist'),
quiz('Eigentlich wollte ich den Proberaum kündigen. Seit der Mieterhöhung lohnt er sich für uns kaum noch. Dann hat sich aber eine zweite Band gemeldet, die ausgerechnet an den Abenden proben möchte, an denen wir sowieso nicht können. Klingt perfekt, oder? Der Haken ist nur, dass die Hausverwaltung einer gemeinsamen Nutzung erst zustimmt, wenn geklärt ist, wer für Schäden aufkommt. Bis wir das schriftlich haben, würde ich mit dem Kauf des neuen Schlagzeugs lieber noch warten.',
'Was hat die ursprüngliche Entscheidung ins Wanken gebracht?|Eine Gelegenheit, Kosten zu teilen|Die Rücknahme der Mieterhöhung|Ein Umzug der Hausverwaltung',
'Was steht noch aus?|Eine verbindliche Regelung zur Haftung|Ein neuer Probenplan für beide Bands|Die Lieferung des Schlagzeugs',
'Wie bewertet der Sprecher die Anschaffung?|Unter den Umständen noch verfrüht|Finanziell prinzipiell ausgeschlossen|Trotz aller Bedenken sofort nötig'),
quiz('Dass die Ausstellung neuerdings so viel Zulauf hat, dürfte die Leitung freuen. Ausgerechnet den verlängerten Öffnungszeiten würde ich den Erfolg allerdings nur bedingt zuschreiben. Wer schon einmal am ersten Sonntag des Monats dort war, ahnt, worauf ich hinauswill. Seit der Eintritt an diesem Tag entfällt, bilden sich bereits vor dem Aufschließen Schlangen. Nun wird erwogen, die zusätzlichen Abendstunden ganz zu streichen. Damit täte man ausgerechnet jenen einen Bärendienst, die sich sonntags um Angehörige kümmern. Ob man diese Menschen mit der bisherigen Besucherbefragung überhaupt erreicht hat, sei dahingestellt.',
'Welche Erklärung legt der Sprecher nahe?|Auch der kostenlose Sonntag zieht Publikum an|Vor allem abendliche Führungen sind ausgebucht|Die Besucherzahlen sind geschönt',
'Welche Haltung vertritt er zu den Abendstunden?|Ihr Nutzen geht über die reine Besucherzahl hinaus|Sie haben sich nachweislich nicht bewährt|Sie sollten den freien Sonntag ersetzen',
'Was bezweifelt er zuletzt?|Dass die Betroffenen angemessen vertreten waren|Dass überhaupt eine Befragung stattfand|Dass die Abendgäste Eintritt zahlen')
],[
task('Stell dich einer neuen Person im Kurs vor. Sag, wo du wohnst, was du gern machst und wann du Zeit hast.','I gave basic personal information.','I spoke in complete, understandable sentences.','I gave a time and asked a question without a script.'),
task('Du kannst morgen nicht zum Sprachkurs kommen. Hinterlasse eine Sprachnachricht. Erkläre den Grund, schlage einen Ersatztermin vor und frage nach den Hausaufgaben.','I explained the problem and gave a reason.','I proposed a time and asked about the homework.','I connected my sentences and spoke without reading a script.'),
task('Deine Lerngruppe will nur noch online arbeiten. Vergleiche Präsenztreffen und Online-Treffen. Reagiere auf den Einwand, dass die Anfahrt zu lange dauert, und schlage einen Kompromiss vor.','I weighed both options with a concrete example.','I addressed the objection and offered a compromise.','I spoke coherently with few disruptive pauses and varied connectors.'),
task('Eine Hochschule will die Anwesenheit digital erfassen. Nehmen Sie differenziert Stellung. Greifen Sie das Argument auf, Fehlzeiten seien ein Frühwarnsignal. Fassen Sie Ihren Standpunkt anschließend für Erstsemester in einfacheren Worten zusammen.','I distinguished legitimate aims from unintended effects.','I addressed the counterargument precisely and shifted register for new students.','I spoke fluently, qualifying claims and reformulating spontaneously.')
],[
quiz('Unser Schwimmbad bekommt neue Duschen. Am Montag bleibt es deshalb geschlossen. Ab Dienstag ist das große Becken wieder offen. Der Kinderbereich bleibt bis Donnerstag zu. Eintrittskarten gibt es während der Arbeiten nur online.',
'Warum ist das Bad am Montag zu?|Wegen Bauarbeiten|Wegen eines Wettkampfs|Wegen eines Feiertags',
'Was ist ab Dienstag geöffnet?|Das große Becken|Der Kinderbereich|Die Kasse',
'Wo bekommt man Karten?|Im Internet|Am Eingang|Im Rathaus'),
quiz('Für das Sommerfest sucht die Fachschaft noch Helferinnen und Helfer. Wer am Samstag beim Aufbau hilft, bekommt eine kostenlose Mahlzeit. Die Anmeldung endet am Mittwoch. Auch wer sich erst danach entscheidet, kann am Sonntag beim Aufräumen helfen. Für diese Schicht ist keine Anmeldung nötig. Bei schlechtem Wetter findet das Fest in der Mensa statt. Der Treffpunkt für den Aufbau bleibt trotzdem der Hof vor der Bibliothek.',
'Wofür bekommt man ein Essen?|Für den Aufbau|Für die Anmeldung|Für das Aufräumen',
'Was ist nach Mittwoch ohne Anmeldung möglich?|Am Sonntag aufräumen|Am Samstag einen Stand buchen|Kostenlose Getränke bestellen',
'Wo trifft sich das Aufbauteam bei Regen?|Vor der Bibliothek|In der Mensa|Im Fachschaftsbüro'),
quiz('Ein Betrieb hat die bisherige Kernarbeitszeit abgeschafft. Beschäftigte können ihren Arbeitstag seitdem freier einteilen, müssen jedoch für jede Schicht eine gemeinsame Übergabe organisieren. Nach sechs Monaten meldeten die meisten Teams weniger Überstunden. In der Kundenbetreuung nahm die Zahl der Überstunden hingegen zu. Dort beanspruchen kurzfristige Absprachen besonders viel Zeit. Der Betriebsrat befürwortet deshalb, die Regelung beizubehalten, sofern für stark voneinander abhängige Teams verbindliche Überschneidungszeiten eingeführt werden.',
'Welche Pflicht besteht weiterhin?|Die Übergabe abzustimmen|Täglich zur selben Zeit zu beginnen|Jede Überstunde abzumelden',
'Warum weicht die Kundenbetreuung ab?|Spontane Koordination kostet Zeit|Sie darf die neue Regelung nicht nutzen|Sie hat ihre Öffnungszeiten verkürzt',
'Was fordert der Betriebsrat?|Eine gezielte Ergänzung für bestimmte Teams|Die Rückkehr zur alten Regel für alle|Die Abschaffung sämtlicher Übergaben'),
quiz('Dass kommunale Fördermittel vorzugsweise Projekten zufließen, deren Wirkung sich beziffern lässt, leuchtet auf den ersten Blick ein. Wer Rechenschaft ablegen muss, greift gern zu Kennzahlen. Nur gerät dabei leicht aus dem Blick, dass ein Nachbarschaftstreff, der Konflikte bereits im Ansatz entschärft, seinen Erfolg gerade daran erkennen müsste, was ausbleibt. Rückläufige Beschwerden wiederum könnten ebenso gut auf Resignation hindeuten. Man müsste die Zahlen folglich um Beobachtungen ergänzen, deren Vergleichbarkeit zwar begrenzt ist, deren Fehlen aber den Anschein einer Eindeutigkeit erzeugt, die der Sache kaum gerecht wird.',
'Welche Funktion hat der Einstieg?|Er räumt einer später eingeschränkten Position Plausibilität ein|Er weist jede Form der Rechenschaft zurück|Er nimmt das Ergebnis einer Umfrage vorweg',
'Warum ist Prävention schwer zu messen?|Der vermiedene Konflikt ist nicht direkt beobachtbar|Nachbarschaftstreffs führen keine Statistiken|Die Zielgruppe wächst ständig',
'Was nimmt die Autorin bewusst in Kauf?|Geringere Vergleichbarkeit für mehr Kontext|Weniger Beobachtungen für eindeutigere Zahlen|Den völligen Verzicht auf Kennzahlen')
],[
task('Schreib einer Freundin eine Nachricht. Lade sie am Samstag zum Essen ein. Nenne Ort und Uhrzeit und bitte um eine Antwort.','I included a place and time.','I invited my friend and requested a reply.','My sentences are understandable without translation.'),
task('Du hast den Schlüssel zur Fahrradgarage verloren. Schreibe der Hausverwaltung. Erkläre, was passiert ist, frage nach einem Ersatz und schlage einen Termin vor.','I explained the situation in a clear sequence.','I requested a replacement and suggested a time.','I used an appropriate greeting, connected sentences and a closing.'),
task('Die Uni möchte eine ruhige Lernzone in einen Gruppenraum umwandeln. Schreibe der Studierendenvertretung. Wäge beide Bedürfnisse ab und begründe eine Alternative mit einem Beispiel.','I developed both positions and included a concrete example.','I justified an alternative and structured my argument clearly.','I used varied connectors, suitable register and mostly accurate complex sentences.'),
task('Eine Bibliothek erwägt, wenig genutzte Bücher auszusortieren. Verfassen Sie eine Stellungnahme, die den Begriff „Nutzung“ problematisiert, einen Einwand entkräftet und eine umsetzbare Empfehlung formuliert.','I distinguished immediate usage from longer-term value.','I answered a counterargument and made a qualified recommendation.','My register, syntax and vocabulary were precise and consistently controlled.')
]]
export const lengths=[['20–35 sec','40–60 sec','1–2 min','2–3 min'],['25–40','50–80','90–130','140–200']]

