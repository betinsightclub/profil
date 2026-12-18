/* TimeClash regional restriction message; balances remain intact. */
(function(){
 const native={CN:"zh",IN:"hi",ID:"id",TH:"th",BR:"pt",NZ:"en"};
 const paid={
 de:"Kostenloses TimeClash bleibt verfügbar. Bis zur Länderfreigabe sind der Unit-Umtausch und dauerhafte Spielcredits pausiert. Dein Guthaben bleibt erhalten.",
 en:"Free TimeClash remains available. Unit exchanges and permanent game credits are paused until regional clearance. Your balance is preserved.",
 zh:"您仍可免费玩 TimeClash。在地区获准前，Units 兑换及永久游戏积分暂不可用，您的余额将保留。",
 hi:"मुफ़्त TimeClash उपलब्ध है। क्षेत्रीय स्वीकृति मिलने तक Units का विनिमय और स्थायी गेम क्रेडिट का उपयोग रुका रहेगा। आपका बैलेंस सुरक्षित है।",
 id:"TimeClash gratis tetap tersedia. Penukaran Units dan penggunaan kredit permainan permanen ditunda sampai persetujuan regional. Saldo Anda tetap tersimpan.",
 th:"ยังสามารถเล่น TimeClash ฟรีได้ การแลก Units และการใช้เครดิตเกมถาวรถูกระงับไว้จนกว่าจะได้รับอนุญาตในภูมิภาค ยอดคงเหลือของคุณยังคงอยู่",
 pt:"O TimeClash gratuito continua disponível. A troca de Units e o uso de créditos permanentes ficam suspensos até a liberação regional. Seu saldo permanece intacto.",
 es:"TimeClash gratuito sigue disponible. El intercambio de Units y los créditos permanentes están pausados hasta la autorización regional. Tu saldo se conserva.",
 it:"TimeClash gratuito rimane disponibile. Lo scambio di Units e i crediti permanenti sono sospesi in attesa dell’autorizzazione regionale. Il saldo resta intatto.",
 fr:"TimeClash gratuit reste disponible. L’échange d’Units et les crédits permanents sont suspendus en attendant l’autorisation régionale. Votre solde est conservé.",
 nl:"Gratis TimeClash blijft beschikbaar. Het omwisselen van Units en permanente spelcredits zijn gepauzeerd tot regionale goedkeuring. Je saldo blijft behouden."
 };
 const confirm={de:"Bitte bestätige dein Wohnland in deinem BetInsight-Profil. Bis dahin kannst du kostenlos spielen; dein dauerhaftes Guthaben bleibt erhalten.", en:"Confirm your country of residence in your BetInsight profile. Until then, free play remains available and your permanent balance is preserved.",pt:"Confirme seu país de residência no perfil BetInsight. Até lá, o jogo gratuito continua disponível e seu saldo permanente é preservado.",es:"Confirma tu país de residencia en BetInsight. Hasta entonces, puedes jugar gratis y tu saldo permanente se conserva.",zh:"请在 BetInsight 个人资料中确认居住国家或地区。在此之前仍可免费游戏，永久余额将保留。",it:"Conferma il tuo paese di residenza in BetInsight. Fino ad allora puoi giocare gratuitamente e il saldo permanente è conservato.",fr:"Confirmez votre pays de résidence dans BetInsight. En attendant, le jeu gratuit reste disponible et votre solde est conservé.",nl:"Bevestig je woonland in BetInsight. Tot die tijd kun je gratis spelen en blijft je saldo behouden."};
 function message(access){const country=String(access?.country||"").toUpperCase();const lang=native[country]||String(access?.language||document.documentElement.lang||"en").toLowerCase().split(/[-_]/)[0];
  return country?(paid[lang]||paid.en):(confirm[lang]||confirm.en);
 }
 function activeCredits(balance){return Number(balance?.weekly_free_remaining||0)+(balance?.regional_access?.paid_allowed===false?0:Number(balance?.permanent_game_credits||0));}
 function render(access){
  let note=document.getElementById("tcRegionalAccessNotice");
  if(access?.paid_allowed!==false){note?.remove();return;}
  if(!note){note=document.createElement("div");note.id="tcRegionalAccessNotice";note.setAttribute("role","status");note.style.cssText="max-width:1050px;margin:12px auto;padding:14px 18px;border:1px solid #d4aa59;border-radius:12px;background:#25271d;color:#fff4d6;line-height:1.5";
   const anchor=document.getElementById("dashPermanent")?.closest("section")||document.getElementById("weeklyGames")?.closest("section")||document.querySelector("main");
   if(anchor?.parentNode)anchor.before(note);else document.body.prepend(note);
  }
  note.textContent=message(access);
 }
 window.BetInsightTimeClashRegional={message,activeCredits,render};
})();