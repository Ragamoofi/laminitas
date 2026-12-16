/* Access to the online exchange. Signing in, opening packs and saves are independent. */
window.albumTradeAccess = function({D,db},uid,identity,changed) {
  /* Los permisos de intercambio son los mismos de Chile: quien ya está aprobado allá también lo está acá. */
  const ref=path=>D.ref(db,path||'');
  const api={ ready:false, enabled:false, migrated:false, admin:false, legacy:{}, approved:{}, request:null, inbox:{}, error:false };
  let loaded=0, adminListening=false, sending=null, submitting=false;
  const tick=()=>{api.ready=loaded===5;changed()};
  const listen=(path,field,parse,initial=false)=>{
    let first=true;
    return D.onValue(ref(path),s=>{
      api[field]=parse(s.val());
      if(initial&&first){first=false;loaded++}
      tick();
    },()=>{
      if(initial&&first){first=false;loaded++}
      if(initial)api.error=true;
      tick();
    });
  };
  listen('tradeModeration/enabled','enabled',x=>x===true,true);
  listen('tradeModeration/migrated','migrated',x=>x===true,true);
  listen('tradeLegacy','legacy',x=>x||{},true);
  listen('tradeApproved','approved',x=>x||{},true);
  listen('tradeRequests/'+uid,'request',x=>x||null,true);
  if(!identity.guest)D.onValue(ref('tradeModeration/adminUid'),s=>{
    api.admin=s.val()===uid;
    if(api.admin&&!adminListening){
      adminListening=true;listen('tradeRequests','inbox',x=>x||{});
    }
    changed();
  },()=>{api.admin=false;changed()});
  api.needGoogle=()=>api.ready&&!api.error&&api.enabled&&!api.admin&&api.legacy[uid]!==true&&!identity.google;
  api.allowed=()=>api.ready&&!api.error&&(!api.enabled||api.admin||api.legacy[uid]===true||identity.google&&api.approved[uid]===true);
  api.peerAllowed=u=>!api.enabled||api.legacy[u]===true||api.approved[u]===true;
  api.ask=async alias=>{
    if(sending)return sending;
    if(!api.ready||api.error||!api.enabled||api.allowed()||api.needGoogle()||api.request)return;
    sending=D.set(ref('tradeRequests/'+uid),{alias,email:identity.email,status:'pending',requestedAt:D.serverTimestamp()});
    try{await sending}finally{sending=null}
  };
  api.decide=async (u,approved)=>{
    if(!api.admin||submitting||!u||u===uid)return;
    submitting=true;
    try{
      const change={['tradeApproved/'+u]:approved?true:null};
      if(approved) change['tradeRequests/'+u]=null;
      else {change['tradeLegacy/'+u]=null;if(api.inbox[u])change['tradeRequests/'+u+'/status']='denied'}
      await D.update(ref(''),change);
    }finally{submitting=false}
  };
  api.enable=async on=>{
    if(!api.admin||submitting)return;
    submitting=true;
    try{
      const batch={'tradeModeration/enabled':on,['tradeApproved/'+uid]:true};
      if(on&&!api.migrated){
        const roster=(await D.get(ref('players'))).val()||{};
        for(const [key,profile] of Object.entries(roster)){
          if(profile&&typeof profile.a==='string'&&profile.a.length>=2)batch['tradeLegacy/'+key]=true;
        }
        batch['tradeModeration/migrated']=true;
      }
      await D.update(ref(''),batch);
    }finally{submitting=false}
  };
  return api;
};
