/* BetInsight structured football special markets, DE/EN.
 * Uses the existing custom-market/manual-reference path. No new API calls, no publishing or settlement logic.
 */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const clean=v=>String(v??'').trim();
  const copy={
    de:{autoNotice:'Für unterstützte Mannschaftsecken kann die Originalquote automatisch abgerufen werden. Ohne passende Quote bleibt die manuelle Eingabe möglich.',autoReady:'Auswahl übernommen. Unten Originalquoten abrufen oder manuell eingeben.',categoryLabel:'Wettkategorie',title:'Spezialwetten',intro:'Spieler- und Mannschaftswetten in wenigen Schritten erfassen.',standard:'Normale Wettmärkte',match:'Spiel-Spezialwetten',team:'Mannschaftswetten',player:'Spielerwetten',market:'Wettmarkt',choose:'Bitte auswählen',teamLabel:'Mannschaft',playerLabel:'Vollständiger Spielername',playerPlaceholder:'Name wie beim Buchmacher',outcome:'Auswahl',yes:'Ja',no:'Nein',over:'Über',under:'Unter',line:'Grenzwert',apply:'Auswahl übernehmen',manual:'Manuelle Originalquote',notice:'Für diesen Markt ist noch keine eindeutig passende automatische Quotenabfrage verfügbar. Bitte Originalquote und Buchmacher unten eintragen. Ergebnisprüfung manuell.',directNotice:'Bei direkten roten Karten muss der Buchmacher ausdrücklich zwischen direkter Roten Karte und Gelb-Rot unterscheiden. Eine automatisch zuordenbare Quote ist hierfür noch nicht bestätigt. Bitte Originalquote manuell eintragen.',ready:'Auswahl übernommen. Jetzt Buchmacher und Quote eintragen.',edit:'Auswahl geändert. Bitte erneut übernehmen.',missing:'Bitte alle Felder vollständig ausfüllen.',source:'Bitte den exakten Markt und die Abrechnungsregeln beim Buchmacher prüfen.',direct:'Direkte rote Karte',anyRed:'Platzverweis (inkl. Gelb-Rot)',yellow:'Gelbe Karte',subOff:'Wird ausgewechselt',subOn:'Wird eingewechselt',goal:'Erzielt ein Tor',shots:'Torschüsse',sot:'Schüsse aufs Tor',fouls:'Begangene Fouls',assists:'Torvorlagen',saves:'Torwartparaden',corners:'Eckbälle',cards:'Gelbe Karten',reds:'Platzverweise',period:'Reguläre Spielzeit inkl. Nachspielzeit',return:'Normale Wettmärkte verwenden'},
    en:{autoNotice:'Original odds can be retrieved for supported team corner markets. If none match, enter odds manually.',autoReady:'Selection applied. Retrieve original odds below or enter them manually.',categoryLabel:'Market category',title:'Special markets',intro:'Enter player and team predictions in a few steps.',standard:'Standard markets',match:'Special match markets',team:'Team markets',player:'Player props',market:'Market',choose:'Please select',teamLabel:'Team',playerLabel:'Full player name',playerPlaceholder:'Name as listed by the bookmaker',outcome:'Selection',yes:'Yes',no:'No',over:'Over',under:'Under',line:'Line',apply:'Use selection',manual:'Manual bookmaker odds',notice:'No verified automatic odds matching is available for this market yet. Enter the original bookmaker and odds below. Results require manual review.',directNotice:'For direct red cards, the bookmaker must explicitly distinguish a straight red card from a second yellow card. Automatic odds matching for this exact market has not been verified. Enter the original odds manually.',ready:'Selection applied. Enter the bookmaker and odds below.',edit:'Selection changed. Apply it again.',missing:'Complete all required fields.',source:'Verify the exact market and settlement rules with the bookmaker.',direct:'Direct red card',anyRed:'Sending off (including second yellow)',yellow:'Yellow card',subOff:'To be substituted off',subOn:'To be substituted on',goal:'To score a goal',shots:'Shots',sot:'Shots on target',fouls:'Fouls committed',assists:'Assists',saves:'Goalkeeper saves',corners:'Corners',cards:'Yellow cards',reds:'Sendings off',period:'Regular time including stoppage time',return:'Use standard markets'}
  };
  // UI wording only: canonical market labels stay unchanged.
  const categoryDisplay={"de":{"categoryLabel":"Was möchtest du tippen?","intro":"Wähle zuerst, ob dein Tipp das Spiel, eine Mannschaft oder einen einzelnen Spieler betrifft.","categoryOptions":{"standard":"Normale Spielwetten (z. B. 1X2, Tore, Handicap)","match":"Besondere Spielereignisse (z. B. rote Karte im Spiel)","team":"Mannschaftswetten (z. B. Eckbälle, Schüsse aufs Tor)","player":"Spielerwetten (z. B. Karte, Tor, Auswechslung)"}},"en":{"categoryLabel":"What would you like to predict?","intro":"First choose whether your prediction is about the match, a team or an individual player.","categoryOptions":{"standard":"Standard match bets (e.g. 1X2, goals, handicap)","match":"Special match events (e.g. a red card in the match)","team":"Team bets (e.g. corners, shots on target)","player":"Player props (e.g. card, goal, substitution)"}}};
  for(const lang of ['de','en'])Object.assign(copy[lang],categoryDisplay[lang]);
  const outcomeDescriptions={"de":{"direct":["Erhält eine direkte rote Karte","Erhält keine direkte rote Karte"],"anyRed":["Wird des Feldes verwiesen","Wird nicht des Feldes verwiesen"],"yellow":["Erhält eine gelbe Karte","Erhält keine gelbe Karte"],"subOff":["Wird ausgewechselt","Wird nicht ausgewechselt"],"subOn":["Wird eingewechselt","Wird nicht eingewechselt"],"goal":["Erzielt mindestens ein Tor","Erzielt kein Tor"],"matchDirect":["Mindestens eine direkte rote Karte im Spiel","Keine direkte rote Karte im Spiel"],"matchRed":["Mindestens ein Platzverweis im Spiel","Kein Platzverweis im Spiel"]},"en":{"direct":["Receives a direct red card","Does not receive a direct red card"],"anyRed":["Is sent off","Is not sent off"],"yellow":["Receives a yellow card","Does not receive a yellow card"],"subOff":["Is substituted off","Is not substituted off"],"subOn":["Is substituted on","Is not substituted on"],"goal":["Scores at least one goal","Does not score a goal"],"matchDirect":["At least one direct red card in the match","No direct red card in the match"],"matchRed":["At least one sending off in the match","No sending off in the match"]}};
  function outcomeLabels(lang,category,key){return outcomeDescriptions[lang][category==='match'?(key==='direct'?'matchDirect':'matchRed'):key]||[copy[lang].yes,copy[lang].no];}
  const groups={standard:[],match:[['direct','bool'],['anyRed','bool']],team:[['corners','total'],['cards','total'],['reds','total'],['shots','total'],['sot','total'],['fouls','total']],player:[['direct','bool'],['anyRed','bool'],['yellow','bool'],['subOff','bool'],['subOn','bool'],['goal','bool'],['shots','total'],['sot','total'],['fouls','total'],['assists','total'],['saves','total']]};
  const nativeIds=['markt','customMarketName','customSelectionName','referenceMode','manualQuote','manualSourceName','manualSourceUrl'];
  let root,applied=null,busy=false,statusKey='';
  const ui=id=>root.querySelector('[data-prop="'+id+'"]');
  const language=()=>{const s=$('bi-tipster-language');if(s&&s.value==='en')return'en';if(s)return'de';try{return localStorage.getItem('bi.tipster.ui.language.v1')==='en'?'en':'de'}catch(_){return'de'}};
  const t=()=>copy[language()];
  const emit=(el,event='input')=>el.dispatchEvent(new Event(event,{bubbles:true}));
  const set=(el,value,event='input')=>{if(el&&el.value!==value){el.value=value;emit(el,event)}};
  const options=(el,items,selected)=>{el.replaceChildren(...items.map(([v,label])=>{const o=document.createElement('option');o.value=v;o.textContent=label;return o}));el.value=items.some(([v])=>v===selected)?selected:items[0][0]};
  const show=(id,yes)=>{ui(id).hidden=!yes};
  const text=(id,value)=>{if(ui(id).textContent!==value)ui(id).textContent=value};
  const status=key=>{statusKey=key;text('status',key?t()[key]:'')};
  function teams(){
    const manual=window.__biManualEventMeta||{};
    return [clean($('homeTeam')?.value||manual.home_team),clean($('awayTeam')?.value||manual.away_team)];
  }
  const mode=()=>ui('category').value;
  const kind=()=>groups[mode()]?.find(([v])=>v===ui('market').value)?.[1]||'';
  function nativeManaged(on){
    for(const id of ['customMarketWrap','customSelectionWrap'])$(id)?.classList.toggle('bi-props-managed',on);
  }
  function clearQuote(){
    for(const id of ['manualQuote','manualSourceName','manualSourceUrl'])set($(id),'');
  }
  function invalidate(){
    if(!applied)return;
    const wasBusy=busy;busy=true;
    try{
    if(applied.auto&&$('markt')?.value==='Ecken einer Mannschaft'){
      set($('markt'),'','change');
    }
    if($('customMarketName')?.value===applied.market&&$('customSelectionName')?.value===applied.selection){
      set($('customMarketName'),'');set($('customSelectionName'),'');
    }
    clearQuote();applied=null;nativeManaged(false);
    }finally{busy=wasBusy}
  }
  function reset(){
    if(!root)return;invalidate();nativeManaged(false);
    ui('category').value='standard';ui('player').value='';ui('line').value='';status('');render(true);
  }
  function render(resetMarket=false){
    const l=t(),category=mode(),active=category!=='standard',old=resetMarket?'':ui('market').value;
    for(const [id,label] of [['categoryLabel',l.categoryLabel],['title',l.title],['intro',l.intro],['marketLabel',l.market],['teamLabel',l.teamLabel],['playerLabel',l.playerLabel],['outcomeLabel',l.outcome],['lineLabel',l.line],['apply',l.apply],['notice',mode()==='team'&&ui('market').value==='corners'?l.autoNotice:ui('market').value==='direct'?l.directNotice:l.notice],['source',l.source],['period',l.period]])text(id,label);
    options(ui('category'),Object.entries(l.categoryOptions),category);
    options(ui('market'),[['',l.choose],...(groups[category]||[]).map(([key])=>[key,l[key]])],old);
    const ts=teams(),oldTeam=ui('team').value;options(ui('team'),[['',l.choose],...ts.map((name,i)=>[i?'away':'home',name]).filter(([,name])=>name)],oldTeam);
    ui('player').placeholder=l.playerPlaceholder;
    const k=kind(),oldOutcome=ui('outcome').value;
    options(ui('outcome'),[['',l.choose],...(k==='total'?[['over',l.over],['under',l.under]]:k==='bool'?outcomeLabels(language(),category,ui('market').value).map((label,i)=>[i?'no':'yes',label]):[])],oldOutcome);
    show('details',active);show('teamWrap',active&&(category==='player'||category==='team'));show('playerWrap',active&&category==='player');show('lineWrap',k==='total');show('outcomeWrap',!!k);
    if(applied){const summary=[applied.auto?l.autoReady:l.ready,applied.display[language()]].join(' · ');text('status',summary)}else text('status',statusKey?l[statusKey]:'');
  }
  function getSelection(){
    const category=mode(),key=ui('market').value,k=kind(),side=ui('team').value,team=teams()[side==='home'?0:1],player=clean(ui('player').value),outcome=ui('outcome').value,raw=clean(ui('line').value),line=Number(raw);
    if(!k||!outcome||((category==='team'||category==='player')&&(!side||!team))||(category==='player'&&!player))return null;
    if(k==='total'&&(!raw||!Number.isFinite(line)||line<0||!Number.isInteger(line*2)||!['over','under'].includes(outcome)))return null;
    if(k==='bool'&&!['yes','no'].includes(outcome))return null;
    const subject=category==='player'?player+' ('+team+')':category==='team'?team:'';
    const choice=l=>[subject,l[outcome]+(k==='total'?' '+String(line):'')].filter(Boolean).join(' · ');
    const displayChoice=lang=>k==='bool'?[subject,outcomeLabels(lang,category,key)[outcome==='yes'?0:1]].filter(Boolean).join(' · '):choice(copy[lang]);
    const marketLabel=l=>l[category]+' · '+l[key]+' · '+l.period;
    return {spec:{category,key,side,team,line:k==='total'?line:null,outcome},market:marketLabel(copy.de),selection:choice(copy.de),display:{de:marketLabel(copy.de)+' — '+displayChoice('de'),en:marketLabel(copy.en)+' — '+displayChoice('en')}};
  }
  function applySelection(){
    const next=getSelection();if(!next||$('marketFieldset')?.disabled){status('missing');return}
    if(nativeIds.some(id=>!$(id))){status('missing');return}
    busy=true;
    try{
      // Existing custom-market controls remain the single source of truth.
      invalidate();clearQuote();
      const spec=next.spec;
      const nativeAuto=spec.category==='team'&&spec.key==='corners'&&Number.isFinite(spec.line)&&!Number.isInteger(spec.line)&&$('markt').querySelector('option[value="Ecken einer Mannschaft"]');
      if(nativeAuto){
        $('markt').value='Ecken einer Mannschaft';emit($('markt'),'change');
        set($('selection'),spec.side+'_'+spec.outcome,'change');set($('line'),String(spec.line));
        $('referenceMode').value='api';emit($('referenceMode'),'change');next.auto=true;
      }else{
        $('markt').value='Eigener Markt';emit($('markt'),'change');
        $('referenceMode').value='own';emit($('referenceMode'),'change');
        set($('customMarketName'),next.market);set($('customSelectionName'),next.selection);
      }
      applied=next;nativeManaged(true);render();
    }finally{busy=false}
  }
  function mount(){
    if(root)return;
    const fs=$('marketFieldset');if(!fs||nativeIds.some(id=>!$(id)))return;
    const style=document.createElement('style');style.textContent='.bi-props-managed{display:none!important}#bi-props{margin:14px 0 18px;padding:16px;border:1px solid rgba(0,218,255,.28);border-radius:14px;background:#082b3b}#bi-props h3{margin:0 0 6px}#bi-props .bi-props-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:12px}#bi-props label{display:block;margin-bottom:5px}#bi-props [hidden]{display:none!important}#bi-props .bi-props-note{font-size:13px;line-height:1.5;margin:12px 0;color:#ffdda2}#bi-props [data-prop=status]{margin-top:10px;color:#91edc4;overflow-wrap:anywhere}@media(max-width:700px){#bi-props .bi-props-grid{grid-template-columns:1fr}}';document.head.append(style);
    root=document.createElement('section');root.id='bi-props';root.setAttribute('data-bi-props','1');
    root.innerHTML='<h3 data-prop="title"></h3><p class="muted" data-prop="intro"></p><label for="bi-props-category" data-prop="categoryLabel"></label><select id="bi-props-category" data-prop="category"><option value="standard">Normale Wettmärkte</option></select><div data-prop="details" hidden><div class="bi-props-grid"><div><label for="bi-props-market" data-prop="marketLabel"></label><select id="bi-props-market" data-prop="market"></select></div><div data-prop="teamWrap"><label for="bi-props-team" data-prop="teamLabel"></label><select id="bi-props-team" data-prop="team"></select></div><div data-prop="playerWrap"><label for="bi-props-player" data-prop="playerLabel"></label><input id="bi-props-player" data-prop="player" maxlength="100" autocomplete="off"></div><div data-prop="outcomeWrap"><label for="bi-props-outcome" data-prop="outcomeLabel"></label><select id="bi-props-outcome" data-prop="outcome"></select></div><div data-prop="lineWrap"><label for="bi-props-line" data-prop="lineLabel"></label><input id="bi-props-line" data-prop="line" type="number" min="0" step="0.5" inputmode="decimal"></div></div><p class="bi-props-note" data-prop="notice"></p><p class="muted" data-prop="period"></p><p class="muted" data-prop="source"></p><button type="button" class="btn" data-prop="apply"></button><div role="status" data-prop="status"></div></div>';
    const grid=fs.querySelector('.grid');fs.insertBefore(root,grid||fs.firstChild);
    ui('category').addEventListener('change',()=>{invalidate();ui('player').value='';ui('line').value='';status('');render(true)});
    for(const id of ['market','team','outcome'])ui(id).addEventListener('change',()=>{invalidate();if(id==='market'){ui('outcome').value='';ui('line').value='';render()}status('edit')});
    for(const id of ['player','line'])ui(id).addEventListener('input',()=>{invalidate();status('edit')});
    ui('apply').addEventListener('click',applySelection);
    $('markt').addEventListener('change',()=>{if(!busy&&mode()!=='standard')reset()});
    for(const id of ['selection','line'])$(id)?.addEventListener(id==='line'?'input':'change',()=>{if(!busy&&applied?.auto){applied=null;nativeManaged(false);reset()}});
    for(const id of ['liga','homeTeam','awayTeam'])$(id)?.addEventListener('change',()=>{invalidate();reset()});
    document.addEventListener('change',e=>{if(e.target?.id==='bi-tipster-language')render()});
    new MutationObserver(()=>{if(fs.disabled){invalidate();reset()}}).observe(fs,{attributes:true,attributeFilter:['disabled']});
    render();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
