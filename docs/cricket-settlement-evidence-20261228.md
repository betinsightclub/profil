# Cricket – Regelbelege und Ergebnisprüfung (28.12.2026)

Interne technische Vorbereitung, kein Tipp, keine Abrechnung und keine Freischaltung. Die vollständige Cricket-Publish-Sperre bleibt bestehen. Die hier dokumentierten Quellen sind keine Bestätigung eines gegenwärtig angebotenen Marktes.

## Offizielle Quellen der deutschen bet365-Landesversion, am 28.12. geprüft

- Match, Kurzformate: https://help.bet365.de/s/de-de/sportsrules/cricket/match-betting-short-format
  - Ergebnis nach Wettbewerbsregeln bei Wetterunterbrechung; besondere Entscheidungsmethoden getrennt prüfen. Bei Tie ohne angebotene Tie-Quote hängt die Bewertung davon ab, ob ein offizieller Sieger bestimmt wird; sonst Dead-Heat. Abbruch durch externe Umstände ist nicht identisch mit einem Regenabbruch. Verschobene Startzeiten und geänderte Gegner gesondert prüfen.
- Test/Fünftagesformat: https://help.bet365.de/s/en-de/sportsrules/cricket/match-betting-five-day
  - Offizielles Ergebnis bei mindestens einem gebowlten Ball. Bei Tie gelten Dead-Heat-Regeln; Draw-Auswahl verliert. Externer Abbruch anders als Wetter.
- Batter/Bowler: https://help.bet365.de/s/de-de/sportsrules/cricket/batter-bowler-all-matches
  - Teilnahme, Mindestumfang des Formats, offizielles Ergebnis und schon feststehende Marktausgänge unterscheiden. Test-Head-to-Head kann nur erstes Innings betreffen; Batter-Match-Runs können alle Innings umfassen. Bei Milestones darf die Definition nicht geraten werden.
- Test-Milestone: https://help.bet365.de/s/en-de/sportsrules/cricket/runs-innings-scoring-five-day
  - Spezifischer Markt „Fifty in either innings“ unterscheidet sich von insgesamt 50 Runs aus mehreren Innings.
- Player of Match: https://help.bet365.de/s/de-de/sportsrules/cricket/player-all-matches
  - Maßgeblich ist der offizielle Award; geteilte Auszeichnungen sind eine Dead-Heat-Prüfung, nicht automatisch ein Gewinner oder Void.
- Run-outs: https://help.bet365.de/s/en-de/sportsrules/cricket/runs-all-matches
  - Team-Märkte sind aus Sicht der Feldmannschaft zu prüfen; Super-Over/-Five-Run-outs werden nicht gezählt. Format-/Teilnahmeregeln müssen zusätzlich für den exakten Markt bestätigt werden.

**Keine pauschale Konfiguration von tie, draw, no_result oder abandoned als void** für diesen Anbieter. Die generischen synthetischen Tests belegen nur das sichere Verhalten bei einem bereits passend bestätigten Regelbeleg. Live-Proposals benötigen zusätzlich tatsächlichen Ergebnisbeleg und überprüfte, konkrete Marktdefinition. Dead heat, DLS, Teilabbruch, kein Spiel und nicht teilnehmende Spieler bleiben bei nicht eindeutig bestätigter Regel/Statistik offen. Keine tatsächliche Bewertung oder Auszahlung automatisch vornehmen.

## Normalisierter Schnittstellenvertrag (Entwurf / Code-Regression)

Die deterministische Funktion `BetInsightCricket.propose` liefert stets `automatic:false`. Sie wird noch nicht an eine produktive Abrechnung angeschlossen.

- Tipp: exakte Fixture-ID, Wettbewerb-ID aus der vorhandenen Liste, Referenzanbieter-ID und Landesedition, Markt, Zeitraum (derzeit nur game), genaue Auswahl und Referenzname. Spezialmarkt zusätzlich expliziter Statistikbereich `stat_scope`; Spieler-ID + home/away, Run-out-Seite + numerische Linie.
- Ergebnis: dieselbe Fixture-ID, Wettbewerb und Periode, belastbare offizielle Quelle, bestätigter Status. Spezialmarkt zusätzlich exakter Markt-/Statistikbereich und explizite Teilnahme-/Dead-Heat-/Scope-Information, Spieler-ID/Team oder geprüfte Anzahl.
- Regel: Quelle der passenden Landesedition, gleiche Provider-ID/Markt/Wettbewerb/Periode/Statistikbereich. Verifizierte konkrete Regel für den eingetretenen Sonderfall, nicht ein allgemeines Regel-PDF.
- Beispiel-Scopes (rein synthetisch): match_total_runs, first_innings, either_innings_milestone, official_player_award, regulation_runouts. Es gibt noch keine Zuordnung dieser Werte zu einer produktiv nachgewiesenen Spezialmarkt-ID.
- Die Resultatquelle und Regel müssen vor Übergabe an den Core serverseitig verifiziert worden sein. Ein im Browser gesetztes Flag ist kein Nachweis.

## Quellenlage und Länderregeln

- GGL-Whitelist (30.11.2026, am 28.12. abgerufen): https://gluecksspiel-behoerde.de/de/fuer-spielende/uebersicht-erlaubter-anbieter-whitelist
- SRIJ Lizenz Nr. 018 für betano.pt, Verlängerung bis 07.04.2028: https://www.srij.turismodeportugal.pt/sites/default/files/2025-03/Averbamento_n_3_Licenca_018_ADC_Kaizen.pdf
- Gespa, Jouez Sport / Sporttip: https://www.gespa.ch/de/geldspielformen/sportwetten

Diese Belege rechtfertigen keine Cricket-Quote ohne echten regionalen Markt; bestehende Richtlinien bleiben unverändert. Die GGL-Liste soll vor dem Start nochmals auf einen neueren Stand geprüft werden.
