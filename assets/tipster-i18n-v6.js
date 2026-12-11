/* BetInsight tipster i18n – presentation-only pilot. No API, auth or value writes. */
(() => {
  'use strict';
  // Language selector is available on every visit. German is the default.
  const key='bi.tipster.ui.language.v1';
  const langs=['de','en'];
  const names={de:'Deutsch',en:'English'};
  const dict={
    'Bitte auswählen':'Please select','Bitte wählen':'Please select','Auswählen':'Select','Alle':'All',
    'Fußball':'Football','Fussball':'Football','Tennis':'Tennis','Basketball':'Basketball','Eishockey':'Ice hockey',
    'Deutschland':'Germany','England':'England','Spanien':'Spain','Italien':'Italy','Frankreich':'France','Niederlande':'Netherlands','Griechenland':'Greece','Rumänien':'Romania','Portugal':'Portugal','Brasilien':'Brazil','Schweiz':'Switzerland','Österreich':'Austria','Belgien':'Belgium','Türkei':'Türkiye','International':'International',
    'Doppelte Chance':'Double Chance','Draw No Bet':'Draw No Bet','Beide treffen':'Both Teams to Score','Beide Teams treffen':'Both Teams to Score',
    'Gesamtzahl Tore':'Total Goals','Gesamttore':'Total Goals','Teamtore':'Team Goals','Handicap':'Handicap','Asian Handicap':'Asian Handicap',
    'Eigener Markt':'Custom Market','Kombi-Wette':'Accumulator','Kombiwette':'Accumulator','Kombi':'Accumulator',
    'Exaktes Endergebnis':'Correct Score','Exaktes Ergebnis':'Correct Score','Qualifikation':'Qualification','Qualifiziert sich':'To Qualify','Qualifiziert sich / kommt weiter':'To Qualify',
    'Halbzeit/Endstand':'Half Time / Full Time','Halbzeit / Endstand':'Half Time / Full Time',
    '1. Halbzeit 1X2':'First Half 1X2','1. Halbzeit Beide treffen':'First Half Both Teams to Score','1. Halbzeit · Beide Teams treffen':'First Half Both Teams to Score',
    'Heimteam':'Home Team','Auswärtsteam':'Away Team','Unentschieden':'Draw','Ja':'Yes','Nein':'No','Über':'Over','Unter':'Under',
    'Eckbälle':'Corners','Gelbe Karten':'Yellow Cards','Rote Karten':'Red Cards','Karten':'Cards','Fouls':'Fouls','Torschüsse':'Shots','Schüsse aufs Tor':'Shots on Target',
    'Matchsieger':'Match Winner','Satzsieger':'Set Winner','Gewonnen':'Won','Verloren':'Lost','Offen':'Pending','Abgesagt':'Cancelled','Entwurf':'Draft','Veröffentlicht':'Published','Archiviert':'Archived',
    'Heute':'Today','Morgen':'Tomorrow','Alle Ligen':'All leagues','Alle Länder':'All countries',
    '← Zurück zum Admin Center':'← Back to Admin Center','BetInsight – Tippbereich':'BetInsight – Prediction area',
    'BetInsight – Mein Backoffice':'BetInsight – My back office',
    'Melde dich mit deinem persönlichen Admin-Code an.':'Sign in with your personal admin code.',
    'Persönlichen Admin-Code eingeben':'Enter your personal admin code','Anmelden':'Sign in','Abmelden':'Sign out',
    'Adminbereich':'Admin area','Was möchtest du machen?':'What would you like to do?',
    'Wähle den gewünschten Bereich. Deine sichere Sitzung gilt für maximal 8 Stunden und bleibt nur in diesem Browser-Tab aktiv.':'Choose an area. Your secure session lasts up to 8 hours and remains active only in this browser tab.',
    'Tipp platzieren':'Submit prediction','Neuen Wett-Tipp erfassen, prüfen und als Entwurf speichern.':'Enter, review and save a new prediction as a draft.',
    'Bereich öffnen →':'Open area →','Mein Backoffice':'My back office','Mein Backoffice öffnen':'Open my back office',
    'Provisionen, Guthaben, Auszahlungsmöglichkeiten, Wallets und persönliche Einstellungen.':'Commissions, balances, payout options, wallets and personal settings.',
    'Backoffice öffnen →':'Open back office →',
    'Dein Admin-Code wird weder im HTML noch im Browser noch in Make gespeichert. Vor dem Versand wird er lokal im Browser gehasht. Danach arbeitet der Browser ausschließlich mit einer zufälligen, zeitlich begrenzten Session.':'Your admin code is not stored in the HTML, browser or Make. It is hashed locally before transmission. The browser then uses only a random, time-limited session.',
    'Du wurdest abgemeldet.':'You have been signed out.'
  };
  Object.assign(dict,{"Spielergebnis":"Match result","Gesamttore · Über / Unter":"Total goals · Over / Under","Weitere häufige Märkte":"Other common markets","1. Halbzeit":"First half","Spezialmärkte":"Special markets","Draw No Bet · Unentschieden = Einsatz zurück":"Draw No Bet · Stake refunded on a draw","Teamtore · Über / Unter":"Team goals · Over / Under","1. Halbzeit · 1X2":"First half · 1X2","Korrektes Ergebnis":"Correct score","Ecken gesamt":"Total corners","Ecken gesamt · Über / Unter":"Total corners · Over / Under","Karten gesamt":"Total cards","Karten gesamt · Über / Unter":"Total cards · Over / Under","Kombi-Wette · 2–10 Auswahlen":"Accumulator · 2–10 selections","Zuerst Liga auswählen":"Select a league first","Zuerst Heimteam auswählen":"Select a home team first","Zuerst Markt auswählen":"Select a market first","Liga auswählen":"Select league","Heimteam auswählen":"Select home team","Auswärtsteam auswählen":"Select away team","Markt auswählen":"Select market","Liga wird geladen …":"Loading league …","Keine Mannschaften verfügbar":"No teams available","Lädt …":"Loading …","API-Fehler":"API error","Eigene Auswahl":"Custom selection","Österreich Bundesliga":"Austrian Bundesliga","Schweiz Super League":"Swiss Super League","Brasilien Serie A":"Brazil Série A","Brasilien Serie B":"Brazil Série B","Whitelist/API-Anbieter · automatisch":"Whitelisted/API provider · automatic","Krypto-Anbieter · manuell":"Crypto provider · manual","Sonstiger eigener Buchmacher · manuell":"Other bookmaker · manual","Internet / Bild / Sport-KI · manuell":"Internet / image / sports AI · manual","Bis Spielende":"Until the end of the match","Eigene Dauer":"Custom duration","Vor Freischaltung":"Before unlock","Nach Freischaltung":"After unlock","Basis":"Basic","Premium · 2 Anbieter":"Premium · 2 providers","Premium Plus · 5 Anbieter + Links":"Premium Plus · 5 providers + links","1. Liga und Mannschaften auswählen":"1. Select league and teams","2. Markt, Tipp und Tippgeber-Quote":"2. Market, prediction and reference odds","3. Original-Felder & Live-Alarm":"3. Original fields & live alert","4. Kundenvorschau":"4. Customer preview","5. Tipp veröffentlichen":"5. Publish prediction","Liga / Wettbewerb *":"League / competition *","Sportart":"Sport","Heimteam *":"Home team *","Auswärtsteam *":"Away team *","Spieldatum *":"Match date *","Anpfiff *":"Kick-off *","Markt *":"Market *","Auswahl *":"Selection *","Linie / Handicap *":"Line / handicap *","Eigener Markt *":"Custom market *","Eigene Auswahl / Ergebnis *":"Custom selection / result *","Quelle der Tippgeber-Quote *":"Reference odds source *","Buchmacher / Quelle *":"Bookmaker / source *","Krypto-Anbieter *":"Crypto provider *","Quote *":"Odds *","Quelle / Link (optional)":"Source / link (optional)","Interne Notiz":"Internal note","Preis in Units *":"Price in Units *","Analyse (optional)":"Analysis (optional)","Aktueller Spielstand *":"Current score *","Spielminute *":"Match minute *","Alarm gültig *":"Alert valid for *","Eigene Dauer in Minuten *":"Custom duration in minutes *","Anzeigezustand":"Display state","Mitgliedschaft":"Membership","🔎 Spiel abrufen":"🔎 Retrieve match","📊 Quoten abrufen":"📊 Retrieve odds","＋ Weitere Auswahl hinzufügen":"＋ Add another selection","👁 Kundenvorschau aktualisieren":"👁 Refresh customer preview","Vorschau":"Preview","🚀 Tipp veröffentlichen":"🚀 Publish prediction","Veröffentlichung läuft …":"Publishing …","✓ Veröffentlicht":"✓ Published","Abbrechen":"Cancel","Tipps verwalten":"Manage predictions","Odds-fähigen Tipp vorbereiten":"Prepare prediction with odds","Noch kein Spiel bestätigt.":"No match confirmed yet.","Noch kein API-Spiel bestätigt.":"No API match confirmed yet.","Noch keine Vorschau.":"No preview yet.","Noch keine Kundenvorschau erstellt.":"No customer preview yet.","Tipp wird sicher veröffentlicht …":"Publishing prediction securely …","✓ Tipp LIVE veröffentlicht.":"✓ Prediction published.","✓ Tipp LIVE veröffentlicht und Live-Alarm vorbereitet.":"✓ Prediction published and live alert prepared.","⚪ LIVE-ALARM AUS":"⚪ LIVE ALERT OFF","🔴 LIVE-ALARM AN":"🔴 LIVE ALERT ON","Optional: kurze oder vollständige Analyse eintragen...":"Optional: enter a brief or full analysis...","z. B. Tor in beiden Halbzeiten":"e.g. goal in both halves","z. B. Ja oder 2:1":"e.g. Yes or 2:1","z. B. 2.5 oder -1":"e.g. 2.5 or -1","z. B. BetFury, eigener Anbieter, Sport-KI":"e.g. BetFury, own provider, sports AI","Übersicht":"Overview","Registrierungen gesamt":"Total registrations","Verfügbares Guthaben":"Available balance","Reserviert":"Reserved","Normaler Unit-Pool-Anteil":"Standard Unit pool share","Nächster Sammeltermin":"Next scheduled payout","Mein Tippgeber-Fortschritt":"My tipster progress","Tipps diese Woche · LED-Anzeige":"Predictions this week · progress indicator","Aktiv":"Active","Aktuell:":"Current:","Mindestziel:":"Minimum target:","Wunschwert:":"Target:","Bonuspunkte Woche:":"Weekly bonus points:","Grundanteil fest":"Fixed base share","Menge aktuell":"Current volume","Qualität aktuell":"Current quality","Gesamtanteil":"Total share","Bonuspunkte gesammelt":"Bonus points earned","Auszahlungsstandard":"Payout preference","Guthaben nach Währung und Netzwerk":"Balances by currency and network","Währung":"Currency","Netzwerk":"Network","Verfügbar":"Available","Aktueller Wallet-Wert":"Current wallet value","Wert beim letzten Laden":"Value at last refresh","Fehlt bis Auszahlung":"Remaining until payout","Mindestauszahlung":"Minimum payout","Wallet-Adresse":"Wallet address","Auszahlung möglich":"Payout available","Guthaben werden geladen.":"Loading balances.","Letzte Aktivitäten":"Recent activity","Noch keine echten Aktivitäten vorhanden.":"No activity yet.","Provisionen":"Commissions","Datum":"Date","Paket":"Package","Eingang nach Plisio":"Receipts after Plisio","Betriebskostenbeitrag":"Operating cost contribution","Verteilbarer Netto":"Distributable net amount","Deine Sofortgutschrift":"Your immediate credit","Freigegebener Unit-Anteil":"Released Unit share","Auszahlungen pro Währung":"Payouts by currency","Auszahlungsdaten werden geladen.":"Loading payout data.","Auszahlungsverlauf":"Payout history","Beantragt":"Requested","Art":"Type","Brutto":"Gross","Netzwerkgebühr":"Network fee","Netto":"Net","Auszahlungsverlauf wird geladen.":"Loading payout history.","Wallet hinterlegen":"Set wallet","Wallet hinterlegen oder ändern":"Set or change wallet","Wallet-Adresse vollständig eintragen":"Enter complete wallet address","Diese Wallet verwenden für":"Use this wallet for","Automatische Auszahlung":"Automatic payout","Auszahlung am 5., 15. oder 25.":"Payout on the 5th, 15th or 25th","Dein Mindest-Auszahlungswert":"Your minimum payout amount","Eigener Betrag in EUR":"Custom amount in EUR","Was die Auswahl bedeutet":"What this option means","Aktuelle Woche":"Current week","Testphase":"Trial","Pausiert":"Paused","Abrechnungswoche":"Settlement week","Angemeldet als":"Signed in as","Persönlicher Admin-Code":"Personal admin code","– nicht Profil-/Dashboard-Token":"– not the profile/dashboard token","🔐 Sichere Sitzung wird geprüft":"🔐 Checking secure session","Deine sichere Admin-Sitzung wird geprüft. Danach kannst du einen Tipp direkt veröffentlichen.":"Checking your secure admin session. You can then publish a prediction.","← Admin Center":"← Admin Center","Liga auswählen – danach lädt BetInsight die aktuell vorhandenen Spiele. Heim- und Auswärtsteam sind dann direkt auswählbar.":"Select a league to load available matches. You can then select the home and away teams.","Datum und Anpfiff werden aus dem ausgewählten API-Spiel übernommen. Damit gibt es keine Tippfehler bei Mannschaften oder Spielzeiten.":"The date and kick-off are taken from the selected API match to prevent team or time entry errors.","Nach Bestätigung des Spiels werden die Mannschaftsnamen hier automatisch übernommen.":"Team names are filled in automatically once the match is confirmed.","Buchmacherquote automatisch abrufen":"Retrieve bookmaker odds automatically","Nach Markt und Tipp werden alle verfügbaren Anbieter für genau diese Auswahl geladen. Der Tippgeber bestimmt, welche Quote seine Referenzquote ist.":"After choosing a market and selection, available providers are loaded. The tipster selects the reference odds.","🔗 Kombi-Wette – Einzelwetten":"🔗 Accumulator – individual bets","Mindestens 2, maximal 10 Auswahlen. Die Gesamtquote wird automatisch aus den Einzelquoten berechnet.":"At least 2 and at most 10 selections. Total odds are calculated automatically.","Wie im Original: Die Analyse wird nach Freischaltung angezeigt.":"The analysis is shown after unlocking.","🔴 Live-Alarm für Premium-Mitglieder":"🔴 Live alert for Premium members","1 bis 240 Minuten.":"1 to 240 minutes."});
  Object.assign(dict,{"⚽ Fußball":"⚽ Football","⚽ Fußball: bisheriger Ablauf bleibt unverändert.":"⚽ Football: the existing workflow remains unchanged.","Spiel bereit zum Abruf.":"Match ready to retrieve.","＋ Spiel nicht gefunden? Eigenes Spiel anlegen":"＋ Match not found? Add a match manually","+ Spiel nicht gefunden? Eigenes Spiel anlegen":"+ Match not found? Add a match manually","− Eigene Eingabe schließen":"− Close manual entry","↩ Zur API-Auswahl zurück":"↩ Return to API selection","Manuelles Spiel":"Manual match","Spielart *":"Match type *","Länderspiel":"International match","Freundschaftsspiel Nationalmannschaften":"International friendly","Vereins-Freundschaftsspiel":"Club friendly","Testspiel":"Friendly match","Sonstiges":"Other","Wettbewerb / Bezeichnung *":"Competition / name *","Heimteam / Team 1 *":"Home team / team 1 *","Auswärtsteam / Team 2 *":"Away team / team 2 *","Anpfiff (Deutschland) *":"Kick-off (German time) *","✓ Eigenes Spiel übernehmen":"✓ Use manual match","Bitte alle Pflichtfelder des eigenen Spiels ausfüllen.":"Complete all required fields for the manual match.","Heimteam und Auswärtsteam dürfen nicht identisch sein.":"Home and away teams must be different.","Der Anpfiff muss in der Zukunft liegen (deutsche Zeit).":"Kick-off must be in the future (German time).","Die manuelle Spielübernahme konnte nicht initialisiert werden. Bitte Seite neu laden.":"Could not initialize the manual match. Reload the page.","Eigenes Spiel aktiv · keine API-Spiel-ID erforderlich.":"Manual match active · no API match ID required.","z. B. Internationales Freundschaftsspiel":"e.g. International friendly","z. B. Deutschland":"e.g. Germany","z. B. Brasilien":"e.g. Brazil","Offizielle Länderspiel-Wettbewerbe kannst du oben über „Liga / Wettbewerb“ aus der API laden. Freundschaftsspiele oder andere nicht gelistete Partien werden hier manuell erfasst. Uhrzeit bitte in deutscher Zeit eingeben.":"Official international competitions can be loaded from the API using League / competition above. Enter friendlies or unlisted matches here. Enter kick-off in German time.","Nationalmannschaften":"National teams","Freundschaftsspiel · Nationalmannschaften":"Friendly · National teams","Qualifikation · Nationalmannschaften":"Qualification · National teams","Länderspiel / Sonstiges":"International match / other","Länderspiel-Wettbewerbe":"International competitions","Schottland":"Scotland","Dänemark":"Denmark","Norwegen":"Norway","Schweden":"Sweden","Polen":"Poland","Kroatien":"Croatia","Argentinien":"Argentina","Mexiko":"Mexico","Südkorea":"South Korea","Australien":"Australia"});
  Object.assign(dict,{"Spiel gefunden. Bitte bestätigen.":"Match found. Please confirm.","Gefundene API-Spiele":"Matches found via API","Dieses Spiel verwenden":"Use this match","✓ API-Spiel bestätigt":"✓ API match confirmed","Kein passendes Spiel gefunden.":"No matching match found.","Mannschaften und Spiele werden geladen …":"Loading teams and matches …","Für diese Liga sind aktuell keine kommenden API-Spiele vorhanden.":"No upcoming API matches are currently available for this league.","Liga konnte nicht geladen werden.":"Could not load league.","Liga ist noch nicht an die API angebunden.":"This league is not yet connected to the API.","Auswärtsteam auswählen.":"Select the away team.","Heimteam auswählen.":"Select the home team.","Noch kein API-Spiel zugeordnet.":"No API match assigned yet.","Keine kommenden API-Spiele gefunden.":"No upcoming API matches found.","API-Spiele konnten nicht geladen werden.":"Could not load API matches.","API-Spiele werden geladen …":"Loading API matches …","Kein API-Spiel zugeordnet.":"No API match assigned.","Tipp / Auswahl *":"Prediction / selection *","Einzelquote *":"Individual odds *","Anbieter / Quelle":"Provider / source","API-Spielzeit":"API kick-off time","wird automatisch gesetzt":"set automatically","z. B. Heimsieg, 1X, Über 2,5":"e.g. home win, 1X, over 2.5","optional, z. B. Bet365":"optional, e.g. Bet365","Entfernen":"Remove","Gesamtquote: –":"Total odds: –","NEUES TIPPGEBER-TERMINAL · LIVE · KOMBI.":"NEW TIPSTER TERMINAL · LIVE · ACCUMULATOR.","Spiel, Markt und Referenzquote werden eindeutig erfasst. Mit „Tipp veröffentlichen“ wird der Tipp direkt in BetInsight veröffentlicht.":"Match, market and reference odds are recorded. Use Publish prediction to publish directly to BetInsight.","Die erste Auswahl übernimmt das oben bestätigte API-Spiel. Weitere Auswahlen bekommen jeweils ihre eigene Liga- und API-Spielzuordnung.":"The first selection uses the API match confirmed above. Additional selections have their own league and API match.","Premium-Logik:":"Premium logic:","Diese Felder stammen aus dem produktiven Tippgeber. So geht beim späteren Austausch keine bestehende Funktion verloren.":"These fields retain the existing tipster functionality.","Nur bei einem zeitkritischen Live-Tipp aktivieren. Premium und Premium Plus erhalten denselben Alarm. Bei Veröffentlichung wird der Live-Alarm wirklich ausgelöst.":"Enable only for a time-sensitive live prediction. Premium and Premium Plus receive the same alert. Publishing triggers the live alert.","Hier siehst du, wie derselbe Tipp auf der normalen Tippseite aussehen würde. Die Odds-Daten ändern die Grunddarstellung nicht – sie ergänzen nach Freischaltung nur den Anbieterbereich.":"Preview how the prediction appears to customers. Odds data adds provider information after unlock.","Der Tipp wird über die bestehende sichere BetInsight-Veröffentlichung direkt in TIPPS gespeichert. Ein aktivierter Live-Alarm wird zusätzlich vorbereitet und versendet.":"The prediction is saved via the existing secure BetInsight publishing process. An enabled live alert is also prepared and sent.","Empfänger:":"Recipients:","Veröffentlichung fehlgeschlagen.":"Publishing failed.","Tipp veröffentlichen":"Publish prediction","Quoten werden geladen …":"Loading odds …","Quoten konnten nicht geladen werden.":"Could not load odds.","Keine Quoten gefunden.":"No odds found.","Referenzquote":"Reference odds","Buchmacher":"Bookmaker","Auswahl":"Selection","Quelle":"Source","Quote":"Odds","Spiel":"Match","Markt":"Market","Anbieter":"Provider","Verwalten":"Manage","Speichern":"Save","Zurück":"Back","Schließen":"Close","Aktualisieren":"Refresh","Nachweis":"Evidence","Ergebnis":"Result","Tipp":"Prediction","Tippgeber":"Tipster","Keine Daten vorhanden.":"No data available."});
  Object.assign(dict,{"Ecken einer Mannschaft":"Team corners","Automatische Mannschaftsecken nur mit exakter Halblinie und bestätigtem API-Spiel. Bitte Originalquote manuell eintragen.":"Automatic team corner odds require a confirmed API match and a half-number line. Enter the original odds manually.","Keine exakt passende Originalquote gefunden. Bitte Buchmacher und Quote manuell eintragen.":"No exact original odds found. Enter the bookmaker and odds manually.","Automatischer Abruf nicht verfügbar. Bitte Originalquote manuell eintragen.":"Automatic retrieval unavailable. Enter the original odds manually.","Originalquoten gefunden. Kundenverfügbarkeit beim Buchmacher noch nicht bestätigt.":"Original odds found. Bookmaker availability for customers is not yet confirmed.","Als Tippgeber-Quote":"Use as reference odds","Direktlink":"Direct link","Stand":"Updated","Quoten werden geladen …":"Loading odds …"});
  Object.assign(dict,{"Bestehende Quotenklasse:":"Existing odds range:","Kombi-Gesamtquote:":"Accumulator total odds:","Kombi:":"Accumulator:","🏀 Basketball · API-Spiele und Originalquoten":"🏀 Basketball · API games and original odds","Sportarten · API":"Sports · API","Tippgeber-Referenz gewählt:":"Reference odds selected:"});
  Object.assign(dict,{"⚽ Fußball Herren":"⚽ Men's football","⚽ Fußball Frauen":"⚽ Women's football","⚽ Herrenfußball: bisheriger Ablauf bleibt unverändert.":"⚽ Men's football: the existing workflow remains unchanged.","⚽ Frauenfußball: Wettbewerb und Spiel auswählen. Originalquote bei Bedarf manuell erfassen.":"⚽ Women's football: select competition and match. Enter original odds manually when needed.","I Liga Frauen":"I Liga Women","Weitere Frauenwettbewerbe":"Other women's competitions","Frauenfußball":"Women's football"});
  Object.assign(dict,{'API-Auswahl wieder aktiv. Bitte Liga auswählen.':'API selection active again. Please select a league.','Frauenwettbewerbe':'Women’s competitions','Spielplan wird geladen …':'Loading fixtures …','Spielplan geladen · OpenLigaDB (ODbL 1.0). Originalquote manuell erfassen.':'Fixtures loaded · OpenLigaDB (ODbL 1.0). Enter original odds manually.','Spielplan geladen · API-Football. Originalquote manuell erfassen.':'Fixtures loaded · API-Football. Enter original odds manually.','Keine bevorstehenden Spiele in der ausgewählten Quelle. Manuelle Eingabe möglich.':'No upcoming matches in the selected source. Manual entry available.','Aktuelle Saison im kostenlosen API-Football-Tarif gesperrt. Bitte Spiel manuell erfassen.':'Current season unavailable on the free API-Football plan. Enter the match manually.','Spielplan wird zentral aktualisiert. Bitte Liga erneut auswählen oder Spiel manuell erfassen.':'Fixtures are being refreshed centrally. Select the league again or enter the match manually.','Admin-Sitzung fehlt. Bitte erneut anmelden.':'Admin session missing. Please sign in again.','Spielplandienst nicht verfügbar. Manuelle Eingabe möglich.':'Fixture service unavailable. Manual entry available.','✓ Spiel von OpenLigaDB übernommen (ODbL 1.0) · Originalquote manuell erfassen.':'✓ Match selected from OpenLigaDB (ODbL 1.0) · enter original odds manually.','Frauen-Bundesliga':'Women’s Bundesliga','DFB-Pokal Frauen':'Women’s DFB Cup'});
  Object.assign(dict,{
    '🎓 SCHULUNGSTIPP – WORKSHOP MITTWOCH, 20 UHR':'🎓 TRAINING PICK – WEDNESDAY WORKSHOP, 8 PM',
    'Nur für diesen Tipp aktivieren. Preis bitte auf 1 Unit setzen. Begegnung/Quote/Auswahl bleiben bis zur normalen Freischaltung verborgen; keine offizielle Trefferwertung.':'Enable for this prediction only. Set the price to 1 Unit. Match, odds and selection remain hidden until normal unlock; excluded from official performance statistics.',
    'Sportarten · API':'Sports · API','Markt auswählen.':'Select a market.','Wettbewerb eingeben':'Enter competition',
    'Ligaspiel':'League match','Pokalspiel':'Cup match','✓ Eigenes Spiel bestätigt:':'✓ Manual match confirmed:','✓ API-Spiel bestätigt:':'✓ API match confirmed:'
  });
  const exact=s=>Object.prototype.hasOwnProperty.call(dict,s)?dict[s]:s;
  function statusText(s){
    const t=exact(s);if(t!==s)return t;
    if(s.endsWith('.')&&exact(s.slice(0,-1))!==s.slice(0,-1))return exact(s.slice(0,-1)).replace(/[.!?]$/,'')+'.';
    let extra=s.match(/^(\d+) Tipps?$/);if(extra)return extra[1]+(extra[1]==='1'?' prediction':' predictions');
    extra=s.match(/^(\d+) von (\d+)$/);if(extra)return extra[1]+' of '+extra[2];
    extra=s.match(/^(\d+) kommende Spiele · (API-Football|TheSportsDB)\. Originalquote manuell eintragen\.$/);if(extra)return extra[1]+' upcoming matches · '+extra[2]+'. Enter original odds manually.';
    extra=s.match(/^(\d+) kommende Spiele geladen · API-Football$/);if(extra)return extra[1]+' upcoming matches loaded · API-Football';
    extra=s.match(/^(\d+) Qualifikations-Wettbewerbe gefunden\.$/);if(extra)return extra[1]+' qualification competitions found.';
    const match=s.match(/^(\d+) kommende Spiele geladen\. Heimteam auswählen\.$/);
    if(match)return match[1]+' upcoming matches loaded. Select the home team.';
    let m=s.match(/^(\d+) Spiele gefunden\. Bitte das richtige bestätigen\.$/);
    if(m)return m[1]+' matches found. Please confirm the correct match.';
    m=s.match(/^(\d+) Auswahlen$/);if(m)return m[1]+' selections';
    m=s.match(/^Auswahl (\d+)$/);if(m)return 'Selection '+m[1];
    m=s.match(/^Gesamtquote:\s*(.+)$/);if(m)return 'Total odds: '+m[1];
    m=s.match(/^✓ API-Spiel zugeordnet · (.+)$/);if(m)return '✓ API match assigned · '+m[1];
    return s;
  }
  function leagueText(s){
    const prefix=s.match(/^[^\p{L}\p{N}]+/u)?.[0]||'';
    let body=s.slice(prefix.length),t=exact(body);
    if(t!==body)return prefix+t;
    if(/(?: – | · |\s\/\s)/.test(body)){
      body=body.replace(/^(Deutschland|Polen|Schweden|Norwegen|Algerien|Argentinien|Bolivien|Europa)(?= · )/,m=>exact(m)).replace(/\(manuell\)/g,'(manual)').replace(/\bGruppe (\d+)/g,'Group $1').replace(/5\. Spielklasse/g,'5th division').replace(/Regionalligen/g,'Regional leagues').replace(/Weitere Frauenligen/g,'Other women’s leagues').replace(/I Liga Frauen/g,'I Liga Women').replace(/Weitere Frauenwettbewerbe/g,'Other women’s competitions').replace(/Frauen-Bundesliga/g,'Women’s Bundesliga').replace(/DFB-Pokal Frauen/g,'Women’s DFB Cup').replace(/Frauenfußball/g,'Women’s football').replace(/Vereinsfreundschaftsspiele/g,'Club friendlies').replace(/WM-Qualifikation Europa/g,'World Cup qualification Europe').replace(/EM-Qualifikation/g,'Euro qualification').replace(/Frauen (?=World Cup|Euro)/g,'Women’s ').replace(/UEFA Champions League Qualifikation/g,'UEFA Champions League qualification').replace(/Europäische Vereinsqualifikation \/ Sonstiges/g,'European club qualification / other');
      body=body.replace(/(?<= – )(Deutschland|Spanien|Italien|Frankreich|Niederlande|Brasilien|Schweiz|Österreich|Belgien|Türkei|Griechenland|Rumänien|Schottland|Dänemark|Norwegen|Schweden|Polen|Kroatien|Argentinien|Mexiko|Südkorea|Australien)(?=\s*\(|$)/g,m=>exact(m));
      body=body.replace(/\((1|2|3)\. Liga\)/g,(_,n)=>'('+(n==='1'?'1st':n==='2'?'2nd':'3rd')+' division)');
      body=body.replace(/Freundschaftsspiel · Nationalmannschaften/g,'Friendly · National teams').replace(/Qualifikation · Nationalmannschaften/g,'Qualification · National teams').replace(/Länderspiel \/ Sonstiges/g,'International match / other');
    }
    return prefix+body;
  }
  function optionText(s) {
    let t=exact(s); if(t!==s)return t;
    t=leagueText(s);if(t!==s)return t;
    if(/^\d+ Minuten$/.test(s))return s.replace(' Minuten',' minutes');
    if(/^1\. Halbzeit · (Über|Unter) \d/.test(s))return s.replace('1. Halbzeit · ','First half · ').replace('Über','Over').replace('Unter','Under').replace(' Tore',' goals');
    // Limit phrase substitutions to recognizable prediction syntax; team names are otherwise unchanged.
    if(/^(?:1X|12|X2) · /.test(s)||/ gewinnt$/.test(s)||/^(?:Unentschieden|Heimteam|Auswärtsteam) \/ /.test(s)||/ \/ (?:Unentschieden|Heimteam|Auswärtsteam)$/.test(s)||/ · (?:Über|Unter)$/.test(s)||/^(?:1\. Halbzeit.*)?(?:Über|Unter) \d/.test(s)){
      return s.replace(/1\. Halbzeit/g,'First Half').replace(/\bUnentschieden\b/g,'Draw').replace(/Heimteam/g,'Home Team').replace(/Auswärtsteam/g,'Away Team').replace(/ gewinnt$/,' wins').replace(/ oder /g,' or ').replace(/Über/g,'Over').replace(/Unter/g,'Under').replace(/ Tore$/,' Goals');
    } return s;
  }
  Object.assign(dict,{"Polen":"Poland","Schweden":"Sweden","Norwegen":"Norway","Algerien":"Algeria","Argentinien":"Argentina","Bolivien":"Bolivia","Europa":"Europe","Weitere Wettbewerbe · API-Football / manuell":"Additional competitions · API-Football / manual","Weitere Fußballwettbewerbe":"Additional football competitions","Saison (Startjahr)":"Season (starting year)","Aktuelle Spiele werden geladen · API-Football":"Loading current matches · API-Football","Keine Spiele geliefert. Saison und API-Tarif prüfen oder Spiel manuell ergänzen.":"No matches returned. Check season and API plan or add a match manually.","✓ Spiel übernommen · Originalquote beim Buchmacher prüfen und manuell erfassen.":"✓ Match selected · verify the original bookmaker odds and enter them manually.","✓ Manuelles Spiel übernommen · Originalquote manuell erfassen.":"✓ Manual match selected · enter original odds manually.","Bitte unterschiedliche Mannschaften, Wettbewerb und einen zukünftigen Anpfiff eingeben.":"Enter distinct teams, competition and a future kickoff.","Spielübernahme nicht verfügbar.":"Match selection unavailable.","Keine Spiele geladen":"No matches loaded","Mannschaft suchen":"Search team","Spiel auswählen":"Select match","Spiele werden geladen …":"Loading matches …","Kein passendes Spiel gefunden":"No matching match found","Heimteam / Land *":"Home team / country *","Auswärtsteam / Land *":"Away team / country *","Andere Liga / Wettbewerb":"Other league / competition","Spiel nicht dabei? Hier oben manuell eintragen":"Match missing? Enter manually here","✓ Spiel übernehmen":"✓ Select match","Spiele werden direkt hier oben geladen.":"Matches are loaded here."});
  Object.assign(dict,{"🌍 Nationalmannschaften":"🌍 National teams","UEFA Nations League · API-Football":"UEFA Nations League · API-Football","Bitte Spiel auswählen":"Select match","Wird geladen …":"Loading …","Qualifikations-Wettbewerb":"Qualification competition","Qualifikationen werden geladen …":"Loading qualification competitions …","Qualifikations-Wettbewerbe werden geladen …":"Loading qualification competitions …","Bitte Qualifikation auswählen":"Select qualification competition","Spiel hier oben manuell ergänzen.":"Enter the match manually above.","Spiel oben auswählen":"Select the match above","Keine Spiele geladen":"No matches loaded","Kein passendes Spiel gefunden":"No matching match found","Heimteam":"Home team","Auswärtsteam":"Away team","z. B. Frankreich":"e.g. France","z. B. Italien oder Frankreich":"e.g. Italy or France","Admin-Sitzung fehlt.":"Admin session missing.","Für diesen Wettbewerb sind derzeit nur Einzeltipps mit manueller Quote möglich.":"This competition currently supports single predictions with manually entered odds only.","Aktuell kein Spiel in der API. Manuelle Eingabe ist hier oben möglich.":"No match currently available via API. Enter a match manually above.","Aktuelle Spiele werden aus API-Football geladen …":"Loading current matches from API-Football …","Keine Qualifikation in der API gefunden. Manuelle Eingabe ist möglich.":"No qualification competition found in the API. Manual entry is available.","Bitte alle Pflichtfelder ausfüllen.":"Complete all required fields.","Heim- und Auswärtsteam dürfen nicht identisch sein.":"Home and away teams must be different.","Spiel konnte nicht übernommen werden.":"Could not select the match.","✓ Manuelles Länderspiel übernommen.":"✓ Manual international match selected.","Tennis API v19":"Tennis API v19","Spiel, Markt und Referenzquote werden eindeutig erfasst. Mit „Tipp veröffentlichen“ wird der Tipp direkt in BetInsight veröffentlicht.":"Match, market and reference odds are recorded. Publish prediction sends it directly to BetInsight."});
  Object.assign(dict,{'Aktualisierung jede Minute':'Updates every minute','Aktuelle Saison im kostenlosen API-Football-Tarif gesperrt. Bitte Spiel manuell erfassen.':'The current season is blocked on the free API-Football plan. Please enter the match manually.'});
  Object.assign(dict,{'Alternative Spielpläne werden geladen · TheSportsDB':'Loading alternative fixtures · TheSportsDB','✓ Spiel von TheSportsDB übernommen · Originalquote manuell erfassen.':'✓ Match selected from TheSportsDB · enter original odds manually.'});
  Object.assign(dict,{"🔔 Live-Alarm · Automatisch aktiv":"🔔 Live alert · Automatically active","Sobald du deinen Tipp veröffentlichst, wird die BetInsight-Community automatisch über unseren Telegram-Bot informiert.":"As soon as you publish your prediction, the BetInsight community is automatically notified via our Telegram bot.","🔒 Diese Funktion ist fest aktiviert und kann nicht deaktiviert werden.":"🔒 This feature is always active and cannot be disabled.","Telegram-Community-Benachrichtigung":"Telegram community notification","Standardmäßig aktiviert · nur Superadmin kann diese Einstellung ändern.":"Enabled by default · only the superadmin can change this setting."});
  let lang='de';try{const stored=localStorage.getItem(key);if(langs.includes(stored))lang=stored;}catch(_){}
  const originalLabels=new WeakMap(),originalText=new WeakMap(),originalAttrs=new WeakMap();
  // HTML option.label is visual only; neither option.value nor textContent is modified.
  function updateOptions(){
    for(const o of document.querySelectorAll('select:not(#bi-tipster-language) option, select:not(#bi-tipster-language) optgroup')){
      if(o.closest('[data-bi-props]'))continue;
      let entry=originalLabels.get(o);const current=o.getAttribute('label'),raw=o.textContent.trim();
      if(!entry||entry.raw!==raw||current!==entry.applied){
        const base=entry&&current===entry.applied?entry.base:current;
        entry={raw,base,applied:current};originalLabels.set(o,entry);
      }
      const label=lang==='en'?optionText(entry.base??raw):entry.base;
      const target=lang==='en'&&label===(entry.base??raw)?entry.base:label;
      if(current!==target){if(target===null)o.removeAttribute('label');else o.setAttribute('label',target);}
      entry.applied=target;
    }
  }
  const dashboardSelectors=['#loginArea .subtitle:not(#greenFinderLoginHint)','#loginButton','#dashboardTitle','.logout-button','.intro h2','.intro .subtitle','#tipPlacementCard .action-title','#tipPlacementCard .action-text','#tipPlacementCard .action-arrow','#tipsterBackofficeCard .action-title','#tipsterBackofficeCard .action-text','#tipsterBackofficeCard .action-arrow','.security-note'];
  function translateText(el){
    if(!el||el.childElementCount)return;
    const current=el.textContent;let entry=originalText.get(el);
    if(!entry||entry.applied!==current){entry={raw:current,applied:current};originalText.set(el,entry);}
    const translated=exact(entry.raw.trim()),next=lang==='en'&&translated!==entry.raw.trim()?translated:entry.raw;
    if(current!==next)el.textContent=next;
    entry.applied=next;
  }
  function translateAttr(el,attr){
    if(!el||!el.hasAttribute(attr))return;
    let v=originalAttrs.get(el);if(!v){v={};originalAttrs.set(el,v);}
    const current=el.getAttribute(attr);let e=v[attr];if(!e||e.applied!==current){e={raw:current,applied:current};v[attr]=e;}
    const next=lang==='en'?exact(e.raw):e.raw;
    if(current!==next)el.setAttribute(attr,next);e.applied=next;
  }
  // Keep original DOM text in labels/headings used by legacy scripts. CSS only changes the rendered label.
  const visualSelector='#biSchulungTipPanel label span, #biSchulungTipPanel > div,  #biSportApiLabel, #app [id$="Status"], #app [id$="Hint"], #app [id$="Error"], #app [id$="Msg"], #saveBtn ~ div, #saveBtn ~ p, #biLiveAlarmOneWrap label span, #btc-position, #btc-total, .btc-updated, #biIntlStatus, #biIntlTopPanel > div:first-child > div > div, label, h1, h2, h3, h4, button, a.btn, th, .hint, .muted, .status, .kpi-label, .kpi-note, .tab-button, .info-box, .summary, .technical, .preview, strong, small, #biSportNote, #biManualGameError, .combo-leg-title, .combo-count, .combo-total, .combo-api-wait, .combo-api-ok, .test-banner, .customer-row, .reference-picked';
  function visualLabels(){
    const candidates=new Set(document.querySelectorAll(visualSelector+', [data-bi-ui-copy]'));
    // Some validation messages in the legacy terminal have no status class.
    for(const el of document.querySelectorAll('#app div,#app p,#app span')){if(!el.childElementCount&&['Markt auswählen.','API-Auswahl wieder aktiv. Bitte Liga auswählen.','Sportarten · API'].includes(el.textContent.trim()))candidates.add(el);}
    for(const el of candidates){
      if(el.closest('#customerPreview')||el.closest('[data-bi-props]')||el.closest('#bi-tipster-language-wrap')||el.childElementCount||el.matches('option,optgroup,input,textarea,[contenteditable]')||dashboardSelectors.some(s=>el.matches(s))||el.id==='persistentBack')continue;
      const raw=el.textContent.trim(),translated=statusText(raw);
      if(lang==='en'&&raw!==translated){
        if(!el.hasAttribute('data-bi-original-font'))el.setAttribute('data-bi-original-font',getComputedStyle(el).fontSize);
        el.style.setProperty('--bi-i18n-font',el.getAttribute('data-bi-original-font'));
        if(el.getAttribute('data-bi-ui-copy')!==translated)el.setAttribute('data-bi-ui-copy',translated);
      }else if(el.hasAttribute('data-bi-ui-copy')){
        el.removeAttribute('data-bi-ui-copy');el.removeAttribute('data-bi-original-font');el.style.removeProperty('--bi-i18n-font');
      }
    }
  }
  const signedInNodes=new WeakMap();
  function updateSignedIn(){
    const name=document.getElementById('adminName');if(!name||!name.parentElement)return;
    for(const node of name.parentElement.childNodes){if(node.nodeType!==3)continue;const raw=node.nodeValue;if(!signedInNodes.has(node)&&/^\s*Angemeldet als\s*$/.test(raw))signedInNodes.set(node,raw);if(signedInNodes.has(node)){const next=lang==='en'?signedInNodes.get(node).replace('Angemeldet als','Signed in as'):signedInNodes.get(node);if(raw!==next)node.nodeValue=next;}}
  }
  function updateSportDisplay(){
    const input=document.getElementById('sportart');if(!input||!input.readOnly||!input.parentElement)return;
    const isFootball=/^(Fussball|Fußball)$/.test(input.value)&&document.getElementById('biSportModeWrap');
    const translated=isFootball?(window.__biFootballGender==='women'?(lang==='en'?"Women's football":'Fußball Frauen'):(lang==='en'?"Men's football":'Fußball Herren')):lang==='en'?exact(input.value):input.value;let badge=document.getElementById('bi-sport-display');
    if(translated!==input.value){
      if(!badge){badge=document.createElement('span');badge.id='bi-sport-display';badge.setAttribute('aria-hidden','true');input.insertAdjacentElement('afterend',badge);}
      if(badge.textContent!==translated)badge.textContent=translated;
      input.classList.add('bi-sport-value-hidden');input.parentElement.classList.add('bi-sport-value-parent');
    }else{if(badge)badge.remove();input.classList.remove('bi-sport-value-hidden');input.parentElement.classList.remove('bi-sport-value-parent');}
  }
  // Only translate the display text nodes in these known mixed-content summaries.
  // Preserve numeric values, strong elements and every submitted field.
  const mixedNodes=new WeakMap();
  function mixedSummaryText(){
    const selectors=['#quoteClassBox','#referencePicked','.hint','.test-banner','#confirmedEvent'];
    for(const el of document.querySelectorAll(selectors.join(','))){
      if(el.closest('[data-bi-props]'))continue;
      for(const node of el.childNodes){
        if(node.nodeType!==3)continue;
        const current=node.nodeValue;let record=mixedNodes.get(node);
        if(!record||record.applied!==current){record={raw:current,applied:current};mixedNodes.set(node,record)}
        const raw=record.raw;
        let en=raw;
        if(el.id==='quoteClassBox'){
          en=raw.replace(/unter 1,60/g,'below 1.60').replace(/über 3,00/g,'above 3.00').replace(/(\d),(\d{2})(?!\d)/g,'$1.$2').replace(/Tippgeber-Referenz/g,'Tipster reference odds').replace(/Quotenklasse/g,'odds range').replace(/Einzelquoten vervollständigen\./g,'Complete individual odds.');
        }else if(el.id==='confirmedEvent'){
          en=raw.replace('✓ Eigenes Spiel bestätigt:','✓ Manual match confirmed:').replace('✓ API-Spiel bestätigt:','✓ API match confirmed:');
          if(en===raw)en=leagueText(raw).replace(/ · Ligaspiel · /g,' · League match · ').replace(/ · Pokalspiel · /g,' · Cup match · ').replace(/ · Qualifikation · /g,' · Qualification · ').replace(/ Uhr$/,'');
        }else if(el.id==='referencePicked'){
          en=raw.replace(/Tippgeber-Referenz gewählt:/g,'Reference odds selected:').replace(/Direktlink vorhanden/g,'Direct link available');
        }else{
          en=raw.replace(/Spiel, Markt und Referenzquote werden eindeutig erfasst\. Mit [„"]Tipp veröffentlichen[“"] wird der Tipp direkt in BetInsight veröffentlicht\./g,'Match, market and reference odds are recorded. Publish prediction sends it directly to BetInsight.').replace('Die Tippgeber-Quote bestimmt nur die bestehende Quotenklasse. Premium sieht später die 2 persönlich gewählten Anbieter ohne Direktlink; Premium Plus die 5 persönlich gewählten Anbieter mit Spiel-Link.','The tipster’s odds determine only the existing odds range. Premium members see their 2 selected providers without direct links; Premium Plus members see their 5 selected providers with event links.');
        }
        const next=lang==='en'?en:raw;
        if(current!==next)node.nodeValue=next;
        record.applied=next;
      }
    }
  }
  // Customer preview is generated dynamically by the legacy renderer.
  // Translate only its display nodes, never the payload, source odds or user-authored analysis.
  Object.assign(dict,{"Telegram-Live-Alarm":"Telegram live alert","Wähle die Kundenansicht vor oder nach der Freischaltung oder die Telegram-Nachricht. Die Vorschau versendet nichts.":"Choose the customer view before or after unlocking, or the Telegram message. The preview sends nothing."});
  const previewLabels={
    'Nur Vorschau – keine Telegram-Nachricht wird gesendet.':'Preview only – no Telegram message is sent.',
    '🔒 ANALYSE':'🔒 ANALYSIS','EINZELWETTE':'SINGLE BET','KOMBIWETTE':'ACCUMULATOR','⚽ Sport':'⚽ Sport','🎟️ Wettart':'🎟️ Bet type','🏟️ Liga':'🏟️ League','👤 Tippgeber':'👤 Tipster','📅 Datum':'📅 Date','🕒 Anpfiff':'🕒 Start time','📊 Quotenbereich':'📊 Odds range','🎯 Markt':'🎯 Market','⚔️ Begegnung':'⚔️ Match','✅ Auswahl':'✅ Selection','Neue Sportanalyse von':'New sports analysis by','Fussball':'Football','Fußball':'Football',
    '🔒 BETINSIGHT EXPERTENTIPP':'🔒 BETINSIGHT EXPERT PICK',
    '✅ FREIGESCHALTETER TIPP':'✅ UNLOCKED PICK',
    'Spiel:':'Match:', 'Liga:':'League:', 'Markt:':'Market:', 'Tipp:':'Pick:',
    'Referenzquote:':'Reference odds:', 'Anpfiff:':'Start time:', 'Tippgeber:':'Tipster:',
    'Analyse:':'Analysis:', 'Quote:':'Odds:', 'Begegnung:':'Match:',
    'Nach Freischaltung sichtbar':'Visible after unlocking',
    'Keine zusätzliche Analyse.':'No additional analysis.',
    'Noch keine Kundenvorschau erstellt.':'No customer preview created yet.',
    'Zuerst ein API-Spiel bestätigen.':'Confirm an API match first.',
    '📊 Quoten & Anbieter':'📊 Odds & providers', 'Quote folgt':'Odds pending',
    'Zum Spiel ↗':'View event ↗', 'Zum Spiel-Link':'Event link', 'ohne Direktlink':'No direct link',
    '5 persönliche Anbieter · Direkt-/Affiliate-Link zum Spiel, wenn verfügbar.':'5 selected providers · direct/affiliate event links when available.',
    '2 persönliche Anbieter · keine Direktlinks.':'2 selected providers · no direct links.',
    'Bei Kombi-Wetten wird derzeit die bestätigte Gesamtquote aus den Einzelquoten gezeigt. Der persönliche 2-/5-Anbieter-Vergleich wird nicht automatisch zu einer Kombiquote zusammengerechnet.':'For accumulators, the confirmed total odds are calculated from the individual odds. The personal 2-/5-provider comparison is not automatically combined into accumulator odds.'
  };
  const basketballPreviewParts={
    'Sieger (2-Wege, inkl. Verlängerung)':'Winner (2-way, including overtime)',
    'Handicap / Spread':'Handicap / spread',
    'Gesamtpunkte Über / Unter':'Total points over / under',
    'Gesamtes Spiel inkl. Verlängerung':'Full game including overtime',
    'Reguläre Spielzeit ohne Verlängerung':'Regulation time excluding overtime',
    '1. Halbzeit':'First half','2. Halbzeit':'Second half',
    '1. Viertel':'First quarter','2. Viertel':'Second quarter',
    '3. Viertel':'Third quarter','4. Viertel':'Fourth quarter'
  };
  function previewMarket(raw){
    if(raw.startsWith('Basketball · '))return raw.split(' · ').map(part=>basketballPreviewParts[part]||part).join(' · ');
    return exact(raw);
  }
  const previewNodes=new WeakMap();
  function previewNode(node,translate){
    const current=node.nodeValue;
    let rec=previewNodes.get(node);
    if(!rec||rec.applied!==current){rec={raw:current,applied:current};previewNodes.set(node,rec)}
    const raw=rec.raw,trim=raw.trim();
    const next=lang==='en'&&trim?raw.replace(trim,translate(trim)):raw;
    if(current!==next)node.nodeValue=next;
    rec.applied=next;
  }
  function previewLeaf(el,translate){
    if(!el||el.childElementCount)return;
    for(const n of el.childNodes)if(n.nodeType===3)previewNode(n,translate);
  }
  const previewExact=s=>previewLabels[s]||exact(s);
  function customerPreviewLanguage(){
    const root=document.getElementById('customerPreview');if(!root)return;
    for(const el of root.querySelectorAll('.customer-badge, .bi-customer-heading span, .customer-row strong, .customer-row span, .customer-unlock-box p > strong, .customer-analysis strong, .customer-provider-head strong, .customer-provider-panel .hint, .customer-provider-slot span, .customer-provider-slot a, .muted')){
      previewLeaf(el,s=>previewExact(s).replace(/^KOMBIWETTE · (\d+) AUSWAHLEN$/,'ACCUMULATOR · $1 SELECTIONS').replace(/^Anbieter (\d+)$/,'Provider $1'));
    }
    for(const el of root.querySelectorAll('.customer-provider-slot.active strong'))previewLeaf(el,s=>s.replace(/^Dein Anbieter (\d+)$/,'Your provider $1'));
    for(const el of root.querySelectorAll('.customer-meta span'))previewLeaf(el,s=>s.startsWith('📊 ')?'📊 '+previewMarket(s.slice(3)):s.replace(/^📈 Quote /,'📈 Odds '));
    for(const el of root.querySelectorAll('.customer-unlock-box > p')){
      const label=el.querySelector('strong');
      // The original label is retained in the node record even after a language switch.
      const rawLabel=label&&Array.from(label.childNodes).map(n=>previewNodes.get(n)?.raw??n.nodeValue??'').join('').trim();
      for(const n of el.childNodes){if(n.nodeType!==3)continue;
        if(rawLabel==='Markt:')previewNode(n,previewMarket);
        else if(rawLabel==='Tipp:')previewNode(n,s=>s==='Tipp noch nicht gewählt'?'Pick not selected yet':s.replace(/^(Über|Unter) ([-+]?\d+(?:[.,]\d+)?) Punkte$/,(_,d,v)=>(d==='Über'?'Over':'Under')+' '+v+' points'));
      }
    }
    for(const el of root.querySelectorAll('.customer-row')){
      const label=el.querySelector('strong');
      const rawLabel=label&&Array.from(label.childNodes).map(n=>previewNodes.get(n)?.raw??n.nodeValue??'').join('').trim();
      if(rawLabel==='Quote:')for(const n of el.childNodes)if(n.nodeType===3)previewNode(n,s=>s.replace(/^nach Freischaltung$/,'after unlocking').replace(/unter 1,60/g,'below 1.60').replace(/über 3,00/g,'above 3.00').replace(/(\d),(\d{2})(?!\d)/g,'$1.$2'));
    }
    // This exact default sentence is rendered only when no analysis was supplied.
    if(!document.getElementById('analyse')?.value.trim()){
      for(const el of root.querySelectorAll('.customer-analysis'))for(const n of el.childNodes)if(n.nodeType===3)previewNode(n,previewExact);
    }
    for(const el of root.querySelectorAll('.customer-price'))previewLeaf(el,s=>s.replace(/^Preis:/,'Price:'));
    for(const el of root.querySelectorAll('button'))previewLeaf(el,s=>s.replace(/^🔓 Tipp für (.+) (Unit|Units) freischalten$/,'🔓 Unlock pick for $1 $2'));
    for(const el of root.querySelectorAll('.customer-live'))for(const n of el.childNodes)if(n.nodeType===3)previewNode(n,s=>s.replace(/^Spielstand /,'Score ').replace(/\. Minute · gültig /,' min · valid '));
  }
  function apply(){
    updateSignedIn();updateSportDisplay();
    const comp=document.getElementById('biIntlMComp');if(comp?.dataset.biCanonicalCompetition){const canonical=comp.dataset.biCanonicalCompetition;const value=lang==='en'?leagueText(canonical):canonical;if(comp.value!==value)comp.value=value;}
    updateOptions();
    visualLabels();
    mixedSummaryText();
    customerPreviewLanguage();
    document.querySelectorAll('input[placeholder],textarea[placeholder]').forEach(el=>{if(!el.closest('[data-bi-props]'))translateAttr(el,'placeholder')});
    for(const sel of dashboardSelectors)document.querySelectorAll(sel).forEach(translateText);
    translateText(document.getElementById('persistentBack'));
    translateAttr(document.getElementById('adminCode'),'placeholder');
    translateAttr(document.getElementById('tipPlacementCard'),'aria-label');
    translateAttr(document.getElementById('tipsterBackofficeCard'),'aria-label');
    const sel=document.getElementById('bi-tipster-language');if(sel)sel.value=lang;
  }
  function mount(){
    if(document.getElementById('bi-tipster-language'))return;
    const wrapper=document.createElement('label');wrapper.id='bi-tipster-language-wrap';wrapper.style.cssText='position:fixed;right:12px;top:12px;z-index:100000;background:#0d3347;color:white;padding:6px 10px;border-radius:9px;border:1px solid #558399;font:14px Arial,sans-serif';
    const sel=document.createElement('select');sel.id='bi-tipster-language';sel.setAttribute('aria-label','Language / Sprache');sel.style.cssText='background:#0d3347;color:white;border:0;padding:5px;font:inherit';
    for(const l of langs){const o=document.createElement('option');o.value=l;o.textContent=names[l];sel.append(o);}
    sel.value=lang;sel.addEventListener('change',()=>{lang=langs.includes(sel.value)?sel.value:'de';try{localStorage.setItem(key,lang);}catch(_){}refresh();});
    const note=document.createElement('span');note.textContent=' DE / EN · BETA ';note.style.fontSize='11px';wrapper.append(note);wrapper.append(sel);document.body.append(wrapper);
  }
  let translatedBefore=false;
  function refresh(){updateSportDisplay();if(lang==='de'&&!translatedBefore)return;apply();translatedBefore=lang!=='de';}
  function start(){
    const style=document.createElement('style');style.textContent='[data-bi-ui-copy]{font-size:0!important}[data-bi-ui-copy]::before{content:attr(data-bi-ui-copy);font-size:var(--bi-i18n-font,14px);white-space:normal}.bi-sport-value-parent{position:relative}.bi-sport-value-hidden{color:transparent!important;-webkit-text-fill-color:transparent!important}#bi-sport-display{position:absolute;left:14px;bottom:14px;color:#fff;pointer-events:none;font-size:14px;line-height:1.2}';document.head.append(style);
    mount();refresh();
    let pending=false;
    const obs=new MutationObserver(()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;mount();refresh();});});
    obs.observe(document.body,{childList:true,subtree:true,characterData:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
