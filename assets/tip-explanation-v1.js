/* BetInsight: display-only explanations and market labels for full-time football handicaps. No settlement or access logic. */
(function(){
'use strict';
function explain(t, language, identifyLeague) {
  const norm = v => String(v ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  const sport = norm(t.sportart);
  const football = /^(fussball|fußball|football|soccer|calcio|futbol|futebol|fussball herren|fußball herren|fussball frauen|fußball frauen|football men|football women)$/.test(sport);
  const knownCup = /^(?:uefa\s+)?(?:europa league|champions league|conference league)$/.test(norm(t.liga));
  const knownChampionship = /^england\s*[·–-]\s*championship$/.test(norm(t.liga));
  if (sport ? !football : !(identifyLeague?.(t.liga)||knownCup||knownChampionship)) return null;
  if (!/^(handicap|asian handicap|asiatisches handicap|ah)$/.test(norm(t.markt))) return null;
  if (t.wettart && !/^(einzel|single)$/.test(norm(t.wettart))) return null;
  if (Number(t.anzahl_auswahlen||1)!==1) return null;
  const teams=String(t.spiel??"").trim().split(/\s+[-–—]\s+/);
  if(teams.length!==2) return null;
  const pick=String(t.tipp??"").trim().replace(/[−–]/g,"-");
  const m=pick.match(/^(.+?)\s*(?:·\s*)?([+-]\d{1,2}(?:[.,]\d{1,2})?|0(?:[.,]0+)?)\s*$/);
  if(!m) return null;
  const team=m[1].trim().replace(/·\s*$/,"").trim();
  const hits=teams.filter(x=>norm(x)===norm(team));
  if(hits.length!==1) return null;
  const other=teams.find(x=>norm(x)!==norm(team));
  if(!other) return null;
  const minus=m[2][0]==="-";
  const line=Number(m[2].replace(",","."));
  if(!Number.isFinite(line)||Math.abs(line)>20||!Number.isInteger(line*4))return null;
  const zero=line===0;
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
  // Localized, provider-neutral guidance. A market may not be offered by every bookmaker.
  const guide={
    de:["Beim Buchmacher suchen","Gleiche Gewinnbedingung nur bei gleicher Spielzeit und gleichen Regeln. Quoten können abweichen. Kein anderes Handicap als Ersatz verwenden.","Reguläre Spielzeit","Gewonnen","Verloren: alle übrigen Ergebnisse.","Einsatz zurück","Halb gewonnen (halber Einsatz zurück)","Halb verloren (halber Einsatz zurück)","Nur beim asiatischen Zwei-Wege-Handicap; beim europäischen Drei-Wege-Handicap gelten andere Regeln.","Kein gleichwertiger klassischer 1X2-Tipp.",n=>n>0?"Sieg mit mindestens "+n+" Tor"+(n===1?"":"en")+" Unterschied":n===0?"Sieg oder Unentschieden":"Sieg, Unentschieden oder Niederlage mit höchstens "+(-n)+" Tor"+(n===-1?"":"en")+" Unterschied",n=>n>0?"Sieg mit genau "+n+" Tor"+(n===1?"":"en")+" Unterschied":n===0?"Unentschieden":"Niederlage mit genau "+(-n)+" Tor"+(n===-1?"":"en")+" Unterschied"],
    en:["Look for at the bookmaker","Equivalent only for the same match period and rules. Odds may differ. Do not substitute a different handicap.","Regular time","Won","Lost: all other results.","Stake returned","Half won (half stake returned)","Half lost (half stake returned)","Asian two-way handicap only; European three-way handicap has different rules.","No equivalent standard 1X2 selection.",n=>n>0?"Win by at least "+n+" goal(s)":n===0?"Win or draw":"Win, draw or lose by at most "+(-n)+" goal(s)",n=>n>0?"Win by exactly "+n+" goal(s)":n===0?"Draw":"Lose by exactly "+(-n)+" goal(s)"],
    es:["Buscar en la casa de apuestas","Equivalente solo con el mismo periodo y reglas. Las cuotas pueden variar. No sustituir por otro hándicap.","Tiempo reglamentario","Ganada","Perdida: los demás resultados.","Importe devuelto","Media ganada (mitad devuelta)","Media perdida (mitad devuelta)","Solo hándicap asiático de dos opciones; el europeo de tres opciones tiene reglas distintas.","Sin selección 1X2 clásica equivalente.",n=>n>0?"Ganar por al menos "+n+" gol(es)":n===0?"Ganar o empatar":"Ganar, empatar o perder por como máximo "+(-n)+" gol(es)",n=>n>0?"Ganar por exactamente "+n+" gol(es)":n===0?"Empatar":"Perder por exactamente "+(-n)+" gol(es)"],
    pt:["Procurar na casa de apostas","Equivalente apenas com o mesmo período e regras. As odds podem variar. Não substituir por outro handicap.","Tempo regulamentar","Ganha","Perdida: todos os outros resultados.","Valor apostado devolvido","Meia ganha (metade devolvida)","Meia perdida (metade devolvida)","Apenas handicap asiático de duas opções; o europeu de três opções tem regras diferentes.","Sem seleção 1X2 clássica equivalente.",n=>n>0?"Vencer por pelo menos "+n+" gol(s)":n===0?"Vencer ou empatar":"Vencer, empatar ou perder por no máximo "+(-n)+" gol(s)",n=>n>0?"Vencer por exatamente "+n+" gol(s)":n===0?"Empatar":"Perder por exatamente "+(-n)+" gol(s)"],
    it:["Cerca presso il bookmaker","Equivalente solo con lo stesso periodo e le stesse regole. Le quote possono variare. Non sostituire con un altro handicap.","Tempi regolamentari","Vinta","Persa: tutti gli altri risultati.","Puntata rimborsata","Mezza vincita (metà rimborsata)","Mezza perdita (metà rimborsata)","Solo handicap asiatico a due esiti; quello europeo a tre esiti ha regole diverse.","Nessuna selezione 1X2 classica equivalente.",n=>n>0?"Vincere con almeno "+n+" gol di scarto":n===0?"Vincere o pareggiare":"Vincere, pareggiare o perdere con al massimo "+(-n)+" gol di scarto",n=>n>0?"Vincere con esattamente "+n+" gol di scarto":n===0?"Pareggiare":"Perdere con esattamente "+(-n)+" gol di scarto"],
    fr:["Chercher chez le bookmaker","Équivalent uniquement pour la même période et les mêmes règles. Les cotes peuvent varier. Ne pas remplacer par un autre handicap.","Temps réglementaire","Gagné","Perdu : tous les autres résultats.","Mise remboursée","Demi-gain (moitié remboursée)","Demi-perte (moitié remboursée)","Handicap asiatique à deux issues uniquement ; le handicap européen à trois issues a des règles différentes.","Pas de sélection 1X2 classique équivalente.",n=>n>0?"Gagner par au moins "+n+" but(s)":n===0?"Gagner ou faire match nul":"Gagner, faire match nul ou perdre par au plus "+(-n)+" but(s)",n=>n>0?"Gagner par exactement "+n+" but(s)":n===0?"Match nul":"Perdre par exactement "+(-n)+" but(s)"],
    nl:["Zoeken bij de bookmaker","Alleen gelijkwaardig bij dezelfde speelperiode en regels. Odds kunnen afwijken. Kies geen ander handicap als vervanging.","Reguliere speeltijd","Gewonnen","Verloren: alle andere uitslagen.","Inzet terug","Half gewonnen (halve inzet terug)","Half verloren (halve inzet terug)","Alleen Aziatisch handicap met twee uitkomsten; Europees handicap met drie uitkomsten heeft andere regels.","Geen gelijkwaardige klassieke 1X2-keuze.",n=>n>0?"Winnen met minstens "+n+" doelpunt(en) verschil":n===0?"Winnen of gelijkspelen":"Winnen, gelijkspelen of verliezen met hoogstens "+(-n)+" doelpunt(en) verschil",n=>n>0?"Winnen met exact "+n+" doelpunt(en) verschil":n===0?"Gelijkspel":"Verliezen met exact "+(-n)+" doelpunt(en) verschil"],
    zh:["在博彩公司搜尋","僅在相同比賽時段與規則下等同。賠率可能不同。不要改用其他讓球數值。","法定比賽時間","獲勝","其他賽果皆為輸。","退回投注金額","贏半（退回一半投注）","輸半（退回一半投注）","僅適用亞洲兩項讓球盤；歐洲三項讓球盤規則不同。","沒有等同的傳統1X2選項。",n=>n>0?"至少贏"+n+"球":n===0?"獲勝或打和":"獲勝、打和或最多輸"+(-n)+"球",n=>n>0?"剛好贏"+n+"球":n===0?"打和":"剛好輸"+(-n)+"球"]
  }[lang];
  const ui={
    de:["Wettmarkt","Mannschaft","Handicap","Spielzeit","Verloren","Sieg","Unentschieden oder Niederlage","Niederlage","Unentschieden","Alle übrigen Ergebnisse","Kein anderes Handicap als Ersatz auswählen. Wettregeln und Spielzeit beachten.","Asiatisches Handicap (2-Wege)"],
    en:["Market","Team","Handicap","Match period","Lost","Win","Draw or defeat","Defeat","Draw","All other results","Do not substitute another handicap. Check the rules and match period.","Asian Handicap (2-way)"],
    es:["Mercado","Equipo","Hándicap","Periodo","Perdida","Victoria","Empate o derrota","Derrota","Empate","Los demás resultados","No sustituir por otro hándicap. Revisar las reglas y el periodo.","Hándicap asiático (2 opciones)"],
    pt:["Mercado","Equipe","Handicap","Período","Perdida","Vitória","Empate ou derrota","Derrota","Empate","Todos os outros resultados","Não substituir por outro handicap. Verificar as regras e o período.","Handicap asiático (2 opções)"],
    it:["Mercato","Squadra","Handicap","Periodo","Persa","Vittoria","Pareggio o sconfitta","Sconfitta","Pareggio","Tutti gli altri risultati","Non sostituire con un altro handicap. Verificare regole e periodo.","Handicap asiatico (2 esiti)"],
    fr:["Marché","Équipe","Handicap","Période","Perdu","Victoire","Match nul ou défaite","Défaite","Match nul","Tous les autres résultats","Ne pas remplacer par un autre handicap. Vérifier les règles et la période.","Handicap asiatique (2 issues)"],
    nl:["Markt","Team","Handicap","Speelperiode","Verloren","Winst","Gelijkspel of verlies","Verlies","Gelijkspel","Alle andere uitslagen","Kies geen ander handicap. Controleer de regels en speelperiode.","Aziatisch handicap (2 uitkomsten)"],
    zh:["市場","球隊","讓球","比賽時段","輸","獲勝","打和或落敗","落敗","打和","其他所有賽果","不要改用其他讓球數值。請核對規則及比賽時段。","亞洲讓球盤（兩項）"]
  }[lang];
  const side=norm(team)===norm(teams[0])?"1":"2";
  const formatted=(line>0?"+":"")+String(line).replace(".",["de","es","pt","it","fr","nl"].includes(lang)?",":".");
  const asianOnly=Number.isInteger(line)||!Number.isInteger(line*2);
  const market=asianOnly?ui[11]:"Handicap / Asian Handicap";
  const base={label:d[0],searchLabel:guide[0],search:market+" — "+team+" "+formatted+" · "+guide[2],fields:[[ui[0],market],[ui[1],team],[ui[2],formatted.replace(/^-/,"−")],[ui[3],guide[2]]],shortNote:(asianOnly?guide[8]+" ":"")+ui[10],note:guide[1]};
  const outcome=(kind,label,value)=>({kind,label,value});
  if(zero){
    const z={
      de:[`${team} gewinnt – bei Unentschieden Einsatz zurück.`,"Reguläre Spielzeit: Bei Niederlage ist die Wette verloren.",`Gleichwertiger Markt: Draw No Bet – ${team} (Sieg, Erstattung bei Unentschieden).`],
      en:[`${team} wins – stake returned on a draw.`,"Regular time: A defeat loses the bet.",`Equivalent market: Draw No Bet – ${team}.`],
      es:[`${team} gana – devolución del importe apostado si empata.`,"Tiempo reglamentario: La apuesta se pierde si el equipo pierde.",`Mercado equivalente: empate no válido – ${team}.`],
      pt:[`${team} vence – valor apostado devolvido em caso de empate.`,"Tempo regulamentar: A aposta perde em caso de derrota.",`Mercado equivalente: empate anula aposta – ${team}.`],
      it:[`${team} vince – puntata rimborsata in caso di pareggio.`,"Tempi regolamentari: La scommessa perde in caso di sconfitta.",`Mercato equivalente: Draw No Bet – ${team}.`],
      fr:[`${team} gagne – mise remboursée en cas de match nul.`,"Temps réglementaire : Le pari est perdu en cas de défaite.",`Marché équivalent : pari remboursé si nul – ${team}.`],
      nl:[`${team} wint – inzet terug bij gelijkspel.`,"Reguliere speeltijd: Bij verlies is de weddenschap verloren.",`Gelijkwaardige markt: Draw No Bet – ${team}.`],
      zh:[`${team} 獲勝；打和則退回投注金額。`,"法定比賽時間：落敗則輸掉投注。",`相同市場：和局退款 – ${team}。`]
    }[lang];
    return {...base,title:d[1],condition:z[1],equivalent:z[2],note:guide[8]+" "+guide[1],outcomes:[outcome("win",guide[3],ui[5]),outcome("push",guide[5],ui[8]),outcome("loss",ui[4],ui[7])]};
  }
  if(Math.abs(line)===0.5){
    return {...base,title:d[minus?1:2],condition:d[minus?3:4],equivalent:d[minus?5:6]+" ("+(minus?side:side==="1"?"1X":"X2")+")",outcomes:[outcome("win",guide[3],minus?ui[5]:guide[10](0)),outcome("loss",ui[4],minus?ui[6]:ui[7])]};
  }
  // Quarter lines split into adjacent half-lines; integer lines may push.
  const split=Number.isInteger(line*2)?[line,line]:[line-0.25,line+0.25];
  const fullWin=Math.floor(-Math.min(...split))+1;
  const boundary=fullWin-1;
  const outcomes=split.map(h=>Math.sign(boundary+h));
  let partial="";
  const rows=[outcome("win",guide[3],guide[10](fullWin))];
  if(outcomes.some(x=>x===0)){
    const label=outcomes.every(x=>x===0)?guide[5]:outcomes.some(x=>x>0)?guide[6]:guide[7];
    partial=" "+label+": "+guide[11](boundary)+".";
    rows.push(outcome(outcomes.every(x=>x===0)?"push":outcomes.some(x=>x>0)?"half-win":"half-loss",label,guide[11](boundary)));
  }
  return {...base,title:team+": "+guide[10](fullWin)+".",condition:guide[3]+": "+guide[10](fullWin)+"."+partial+" "+guide[4],equivalent:guide[9],note:(Number.isInteger(line*2)&&!Number.isInteger(line)?"":guide[8]+" ")+guide[1],outcomes:[...rows,outcome("loss",ui[4],ui[9])]};
}
const get=(tip,lang)=>explain(tip,lang,v=>window.BetInsightLeagueGuide?.identify?.(v));
function renderHtml(tip,lang){
  const x=get(tip,lang);if(!x)return "";
  const esc=v=>String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const colors={win:"#a6f3ce",loss:"#ffb9b9",push:"#ffe0a0","half-win":"#c9efaf","half-loss":"#ffd2a0"};
  const icons={win:"✓",loss:"×",push:"↔","half-win":"½","half-loss":"½"};
  const rowHtml=x.outcomes.map(r=>'<div style="display:grid;grid-template-columns:22px minmax(0,1fr);gap:7px;align-items:start;padding:5px 0"><span aria-hidden="true" style="text-align:center;border:1px solid currentColor;border-radius:6px;color:'+colors[r.kind]+';font-weight:700;line-height:20px">'+icons[r.kind]+'</span><div><strong style="display:block;color:'+colors[r.kind]+';font-size:12px;line-height:1.4">'+esc(r.label)+'</strong><span style="display:block;color:#e3f1f7;font-size:13px;line-height:1.4">'+esc(r.value)+'</span></div></div>').join("");
  const fields=x.fields.map(([k,v])=>'<div style="display:grid;grid-template-columns:minmax(65px,auto) minmax(0,1fr);gap:10px;align-items:baseline;padding:6px 0;border-bottom:1px solid rgba(174,221,240,.12)"><dt style="margin:0;color:#a9c9da;font-size:12px">'+esc(k)+'</dt><dd style="margin:0;text-align:right;font-weight:700;color:#f0f9ff;font-size:13px;overflow-wrap:anywhere">'+esc(v)+'</dd></div>').join("");
  return '<section class="bi-tip-guide" style="margin:10px 0;display:grid;gap:9px;text-align:left;line-height:1.45;overflow-wrap:anywhere"><div style="padding:13px;border:1px solid rgba(82,218,171,.32);border-radius:12px;background:rgba(4,29,35,.52)"><div style="font-size:12px;font-weight:700;color:#a6f3ce;margin-bottom:7px">💡 '+esc(x.label)+'</div><div style="font-size:16px;font-weight:700;color:#f4fbff;margin:0 0 9px">'+esc(x.title)+'</div>'+rowHtml+'</div><div style="padding:13px;border:1px solid rgba(105,216,251,.32);border-radius:12px;background:rgba(4,29,43,.52)"><div style="font-size:12px;font-weight:700;color:#a9e5ff;margin-bottom:5px">🔎 '+esc(x.searchLabel)+'</div><dl style="margin:0">'+fields+'</dl><div style="margin-top:9px;font-size:11px;color:#b9d1df">'+esc(x.shortNote)+'</div></div></section>';
}
window.BetInsightTipExplanation={explain:get,renderHtml};
})();
