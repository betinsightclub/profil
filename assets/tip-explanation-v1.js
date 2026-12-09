/* BetInsight: display-only explanation for unambiguous full-time football half-goal handicaps. No settlement or access logic. */
(function(){
'use strict';
function explain(t, language, identifyLeague) {
  const norm = v => String(v ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  const sport = norm(t.sportart);
  const football = /^(fussball|fußball|football|soccer|calcio|futbol|futebol|fussball herren|fußball herren|fussball frauen|fußball frauen|football men|football women)$/.test(sport);
  if (sport ? !football : !identifyLeague?.(t.liga)) return null;
  if (!/^(handicap|asian handicap|asiatisches handicap|ah)$/.test(norm(t.markt))) return null;
  if (t.wettart && !/^(einzel|single)$/.test(norm(t.wettart))) return null;
  if (Number(t.anzahl_auswahlen||1)!==1) return null;
  const teams=String(t.spiel??"").trim().split(/\s+[-–—]\s+/);
  if(teams.length!==2) return null;
  const pick=String(t.tipp??"").trim().replace(/[−–]/g,"-");
  const m=pick.match(/^(.+?)\s*(?:·\s*)?([+-]0[.,]5)\s*$/);
  if(!m) return null;
  const team=m[1].trim().replace(/·\s*$/,"").trim();
  const hits=teams.filter(x=>norm(x)===norm(team));
  if(hits.length!==1) return null;
  const other=teams.find(x=>norm(x)!==norm(team));
  if(!other) return null;
  const minus=m[2][0]==="-";
  const dict={
    de:["Einfach erklärt",`${team} gewinnt.`,`${team} gewinnt oder spielt unentschieden.`,`Reguläre Spielzeit: Bei Unentschieden oder Niederlage ist die Wette verloren.`,`Reguläre Spielzeit: Nur bei einer Niederlage ist die Wette verloren.`,`Gleichwertige Gewinnbedingung: Spielergebnis (1X2) – Sieg ${team}.`,`Gleichwertige Gewinnbedingung: Doppelte Chance – ${team} oder Unentschieden.`,"Quoten und Sonderregeln können abweichen."],
    en:["In simple terms",`${team} wins.`,`${team} wins or draws.`,`Regular time: A draw or defeat loses the bet.`,`Regular time: Only a defeat loses the bet.`,`Equivalent winning condition: match result (1X2) – ${team} to win.`,`Equivalent winning condition: double chance – ${team} or draw.`,"Odds and special rules may differ."],
    es:["En pocas palabras",`${team} gana.`,`${team} gana o empata.`,`Tiempo reglamentario: La apuesta se pierde con un empate o una derrota.`,`Tiempo reglamentario: La apuesta solo se pierde con una derrota.`,`Condición de victoria equivalente: resultado (1X2) – gana ${team}.`,`Condición de victoria equivalente: doble oportunidad – ${team} o empate.`,"Las cuotas y las reglas especiales pueden variar."],
    pt:["Explicação simples",`${team} vence.`,`${team} vence ou empata.`,`Tempo regulamentar: A aposta perde em caso de empate ou derrota.`,`Tempo regulamentar: A aposta só perde em caso de derrota.`,`Condição de vitória equivalente: resultado (1X2) – vitória de ${team}.`,`Condição de vitória equivalente: dupla chance – ${team} ou empate.`,"As odds e as regras especiais podem variar."],
    it:["In parole semplici",`${team} vince.`,`${team} vince o pareggia.`,`Tempi regolamentari: Pareggio o sconfitta comportano la perdita della scommessa.`,`Tempi regolamentari: La scommessa perde solo in caso di sconfitta.`,`Condizione di vincita equivalente: esito (1X2) – vittoria ${team}.`,`Condizione di vincita equivalente: doppia chance – ${team} o pareggio.`,"Quote e regole speciali possono variare."],
    fr:["Explication simple",`${team} gagne.`,`${team} gagne ou fait match nul.`,`Temps réglementaire : Le pari est perdu en cas de nul ou de défaite.`,`Temps réglementaire : Seule une défaite entraîne la perte du pari.`,`Condition de gain équivalente : résultat (1X2) – victoire de ${team}.`,`Condition de gain équivalente : double chance – ${team} ou match nul.`,"Les cotes et les règles spéciales peuvent varier."],
    nl:["Eenvoudig uitgelegd",`${team} wint.`,`${team} wint of speelt gelijk.`,`Reguliere speeltijd: Bij gelijkspel of verlies is de weddenschap verloren.`,`Reguliere speeltijd: Alleen bij verlies is de weddenschap verloren.`,`Gelijkwaardige winvoorwaarde: wedstrijdresultaat (1X2) – winst ${team}.`,`Gelijkwaardige winvoorwaarde: dubbele kans – ${team} of gelijkspel.`,"Odds en speciale regels kunnen afwijken."],
    zh:["簡單說明",`${team} 獲勝。`,`${team} 獲勝或打和。`,`法定比賽時間：打和或落敗，投注即輸。`,`法定比賽時間：只有落敗才會輸。`,`相同獲勝條件：賽果 (1X2) – ${team} 勝。`,`相同獲勝條件：雙重機會 – ${team} 勝或打和。`,"賠率和特殊規則可能不同。"]
  };
  const lang=String(language||"de").toLowerCase().split(/[-_]/)[0];
  const d=dict[lang]; if(!d) return null;
  return {label:d[0],title:d[minus?1:2],condition:d[minus?3:4],equivalent:d[minus?5:6],note:d[7]};
}
window.BetInsightTipExplanation={explain:(tip,lang)=>explain(tip,lang,v=>window.BetInsightLeagueGuide?.identify?.(v))};
})();
