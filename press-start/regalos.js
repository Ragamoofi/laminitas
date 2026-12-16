/* Regalos automáticos: el organizador publica sobres firmados en regalos.json y el juego los recibe solo. Solo valen los regalos marcados para PRESS START (a:"ps"). */
const GIFT_PUB={"key_ops":["verify"],"ext":true,"kty":"EC","x":"aFfBDzVaGn5YdEg-s3qt_lWPmgVbcDuAoWRSKxDbrHk","y":"lU9N7UGJ0i5xUTVhnzyqhsBYbGv5fVFxZPqkUn1L_2M","crv":"P-256"};
const GIFT_KEY='pressstart-regalos';
const b64u=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return Uint8Array.from(atob(s),c=>c.charCodeAt(0))};
const giftsUsed=()=>{if(account.active)return {};try{return JSON.parse(localStorage.getItem(GIFT_KEY))||{}}catch(e){return {}}};
async function checkGifts(){
  try{
    if(account.paused||!(window.crypto&&crypto.subtle))return;
    const r=await fetch('regalos.json?'+Date.now(),{cache:'no-store'});if(!r.ok)return;
    const lista=(await r.json()).regalos||[];if(!lista.length)return;
    const key=await crypto.subtle.importKey('jwk',GIFT_PUB,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
    const used=giftsUsed();let n=0,o=0,g=0;const msgs=[];
    for(const e of lista){try{
      if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,b64u(e.s),b64u(e.d)))continue;
      if(account.paused)return;
      const d=JSON.parse(new TextDecoder().decode(b64u(e.d)));
      if(d.a!=='ps')continue;
      if(d.p!=='*'&&d.p!==S.pid)continue;
      if(Date.now()-d.t>30*864e5)continue;
      if(![d.n??0,d.o??0,d.g??0].every(x=>Number.isSafeInteger(x)&&x>=0))continue;
      const gp=d.g??0, gpReceipt=d.i+':godpack';
      let delivered=false;
      if((d.n||d.o)&&!S.gifts[d.i]&&!used[d.i]){
        S.gifts[d.i]=1;used[d.i]=1;S.packs+=d.n||0;S.gold+=d.o||0;n+=d.n||0;o+=d.o||0;delivered=true;
      }
      // Older clients may have already claimed the ordinary packs in a mixed gift.
      if(gp&&!S.gifts[gpReceipt]&&!used[gpReceipt]){
        S.gifts[gpReceipt]=1;used[gpReceipt]=1;S.godpacks+=gp;g+=gp;delivered=true;
      }
      if(delivered&&d.m)msgs.push(d.m)
    }catch(x){}}
    if(n||o||g){if(!account.active)localStorage.setItem(GIFT_KEY,JSON.stringify(used));save();ui();snd('reward');
      const parts=[n&&n+' sobre'+(n>1?'s':'')+' normal'+(n>1?'es':''),o&&o+' sobre'+(o>1?'s':'')+' dorado'+(o>1?'s':''),g&&g+' Godpack'+(g>1?'s':'')].filter(Boolean);
      toast('🎁 ¡Te llegaron '+new Intl.ListFormat('es-CL').format(parts)+'!'+(msgs.length?' '+msgs[0]:''))}

  }catch(e){}}
setTimeout(checkGifts,2500);setInterval(checkGifts,5*60*1000);
