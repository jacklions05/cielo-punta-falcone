/* Recap: le foto scorrono in un riquadro disegnato dalla pagina sul momento (canvas), nessun video è salvato nel sito.
   FILM.apri(titolo, sotto, modi): modi = lista di {nome, nota, sbarra, foto}. Foto: {src, t, s} (t titolo, s seconda riga);
   con sbarra:true le foto sono copie allineate della stessa misura, d = riquadro senza bordi neri [x0,y0,x1,y1], b = etichetta breve.
   «Prepara il video» ridisegna gli stessi fotogrammi e li codifica in MP4 dentro il browser (WebCodecs + mp4-muxer.js):
   il file resta nella memoria della pagina finché non si tocca «Scarica». */
const FILM=(()=>{
  const css=`.film{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#000;color:#ecebe7;overflow:hidden;font:500 .92rem/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.film[open]{display:flex;flex-direction:column}.film::backdrop{background:#000}.film [hidden]{display:none!important}
.film .fp{position:relative;flex:1;min-height:0;cursor:pointer}.film canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.film .fa{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:8px 16px;border-radius:10px;background:rgba(8,8,10,.85);text-align:center;pointer-events:none}.film .fa:empty{display:none}
.film .fb{flex:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;padding:6px 10px;background:#0b0b0c}
.film button,.film select,.film a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 12px;border:1px solid #2b2b30;border-radius:10px;background:#141416;color:#ecebe7;font:500 .95rem system-ui,sans-serif;text-decoration:none;cursor:pointer;max-width:100%}
.film .pr{background:#f0b35e;border-color:#f0b35e;color:#1b1206;font-weight:650}
.film input{flex:1 1 100%;height:28px;margin:0;accent-color:#f0b35e}
.film .fn{flex:1 1 100%;margin:0;text-align:center;color:#a3a199;font-size:.85rem;font-weight:400}.film .fn:empty{display:none}
.film.solo .fb{display:none}
.film .tp{justify-content:flex-end;flex-wrap:nowrap}.film .tp span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media(max-height:480px){.film .fn{display:none}.film input{flex:1 1 160px}}`;
  const INTRO=3,FPS=30,BIT=4e6,F='system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  let D,T='',S='',M=[],m=null,sec=7,t=0,va=false,prima=0,raf=0,giro=0,lavoro=null,url='';const q=s=>D.querySelector(s);
  const tot=()=>INTRO+m.foto.length*sec,indice=t=>Math.min(m.foto.length-1,Math.floor((t-INTRO)/sec));
  const liscio=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)};
  const ora=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');

  /* ---- foto: ridotte una volta sola a 2600 px, in memoria solo quelle vicine ---- */
  const cache=new Map();
  function foto(f){let c=cache.get(f.src);if(c)return c;c={img:null,ko:false};cache.set(f.src,c);
    c.p=new Promise(ok=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>{const k=Math.min(1,2600/Math.max(i.naturalWidth,i.naturalHeight)),e=document.createElement('canvas');e.width=Math.round(i.naturalWidth*k);e.height=Math.round(i.naturalHeight*k);
        const x=e.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,0,0,e.width,e.height);c.img=e;ok(c)};i.onerror=()=>{c.ko=true;ok(c)};i.src=f.src});return c}
  function vicine(i){const v=[i-1,i,i+1,i+2].map(k=>m.foto[k]).filter(Boolean),s=new Set(v.map(f=>f.src));for(const[k,c]of cache)if(!s.has(k)){if(c.img)c.img.width=0;cache.delete(k)}return v.map(foto)}
  const serve=t=>{const i=Math.max(0,indice(t));return[m.foto[i-1],m.foto[i]].filter(Boolean)};
  const pronte=t=>{vicine(Math.max(0,indice(t)));return serve(t).every(f=>{const c=foto(f);return c.img||c.ko})};

  /* ---- un fotogramma: dipende solo dal tempo, quindi schermo e file sono identici ---- */
  function righe(c,x,w,n){const o=[];let r='';for(const p of String(x).split(' ')){const s=r?r+' '+p:p;if(c.measureText(s).width>w&&r){o.push(r);r=p}else r=s}o.push(r);if(o.length>n){o.length=n;o[n-1]+='…'}return o}
  function didas(c,W,H,f,i,a){if(a<=0)return;const u=Math.min(W,H)*.036+4,p=u*1.1;c.save();c.globalAlpha=a;c.font='600 '+u+'px '+F;const A=righe(c,f.t,W-2*p-u*3,2);c.font='400 '+u*.8+'px '+F;const B=f.s?righe(c,f.s,W-2*p,1):[];
    const h=A.length*u*1.25+B.length*u*1.1+p*1.4,g=c.createLinearGradient(0,H-h-u*2,0,H);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.45,'rgba(0,0,0,.62)');g.addColorStop(1,'rgba(0,0,0,.8)');c.fillStyle=g;c.fillRect(0,H-h-u*2,W,h+u*2);
    c.textBaseline='top';c.textAlign='left';let y=H-h+p*.4;c.fillStyle='#ecebe7';c.font='600 '+u+'px '+F;for(const r of A){c.fillText(r,p,y);y+=u*1.25}c.fillStyle='#c9c6bd';c.font='400 '+u*.8+'px '+F;for(const r of B)c.fillText(r,p,y);
    c.textAlign='right';c.fillText((i+1)+' / '+m.foto.length,W-p,H-h+p*.55);c.restore()}
  function intera(c,W,H,f,z,a){const k=foto(f);if(a<=0||!k.img)return;const s=Math.min(W/k.img.width,H/k.img.height)*z,w=k.img.width*s,h=k.img.height*s;c.globalAlpha=a;c.drawImage(k.img,(W-w)/2,(H-h)/2,w,h);c.globalAlpha=1}
  const TUTTO=[0,0,1,1];
  function vista(i){const a=(m.foto[Math.max(0,i-1)]||{}).d||TUTTO,b=(m.foto[Math.min(i,m.foto.length-1)]||{}).d||TUTTO,r=[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];return r[2]-r[0]>.2&&r[3]-r[1]>.2?r:TUTTO}
  function sbarra(c,W,H,i,u){const n=m.foto[i],v=m.foto[i-1],N=foto(n).img,V=v&&foto(v).img,R=N||V;if(!R)return;
    /* metà del tempo la sbarra scopre la foto nuova, poi si guarda, infine l'inquadratura passa al riquadro del confronto dopo */
    const x=i?liscio((u-.04)/.52):1,k=i<m.foto.length-1?liscio((u-.82)/.18):0,a=vista(i),b=vista(i+1),r=a.map((q,j)=>q+(b[j]-q)*k);
    const rw=(r[2]-r[0])*R.width,rh=(r[3]-r[1])*R.height,s=Math.min(W/rw,H/rh),w=rw*s,h=rh*s,X=(W-w)/2,Y=(H-h)/2,ox=X-r[0]*R.width*s,oy=Y-r[1]*R.height*s,bx=X+w*x;
    const metti=(I,x0,x1)=>{if(!I||x1<=x0)return;c.save();c.beginPath();c.rect(x0,Y,x1-x0,h);c.clip();c.drawImage(I,ox,oy,R.width*s,R.height*s);c.restore()};
    metti(V,bx,X+w);metti(N,X,bx);
    if(i&&x>0&&x<1){const q=Math.max(2,Math.min(W,H)*.003),e=Math.min(W,H)*.03+4;c.fillStyle='#f0b35e';c.fillRect(bx-q/2,Y,q,h);c.font='600 '+e+'px '+F;c.textBaseline='middle';
      for(const[tx,al,px]of[[n.b,'right',bx-e*.7],[v.b,'left',bx+e*.7]]){if(!tx)continue;const l=c.measureText(tx).width,x0=al==='left'?px:px-l;if(x0<X+e*.3||x0+l>X+w-e*.3)continue;c.fillStyle='rgba(8,8,10,.78)';c.fillRect(x0-e*.4,Y+e*.6,l+e*.8,e*1.7);c.fillStyle='#ecebe7';c.textAlign='left';c.fillText(tx,x0,Y+e*1.45)}}}
  function disegna(c,W,H,t){c.globalAlpha=1;c.fillStyle='#000';c.fillRect(0,0,W,H);c.imageSmoothingQuality='high';
    if(t>=INTRO){const i=indice(t),u=Math.min(1,(t-INTRO-i*sec)/sec),f=m.foto[i],d=Math.min(1,u*sec/.9);
      if(m.sbarra)sbarra(c,W,H,i,u);else{if(i&&d<1)intera(c,W,H,m.foto[i-1],1.07,1);if(d<1){c.globalAlpha=liscio(d);c.fillStyle='#000';c.fillRect(0,0,W,H)}intera(c,W,H,f,1+.07*u,liscio(d))}
      if(foto(f).ko){c.globalAlpha=1;c.fillStyle='#a3a199';c.textAlign='center';c.textBaseline='middle';c.font='400 '+Math.min(W,H)*.04+'px '+F;c.fillText('Questa foto non si carica',W/2,H/2)}
      didas(c,W,H,f,i,liscio(d))}
    if(t<INTRO+.8){const a=Math.min(liscio(t/.6),1-liscio((t-INTRO+.4)/.8));if(a>0){const u=Math.min(W,H)*.1;c.globalAlpha=a;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ecebe7';let e=u;c.font='650 '+e+'px '+F;const l=c.measureText(T).width;if(l>W*.9){e*=W*.9/l;c.font='650 '+e+'px '+F}c.fillText(T,W/2,H/2-u*.4);
      c.fillStyle='#f0b35e';c.font='400 '+u*.4+'px '+F;let y=H/2+u*.6;for(const r of righe(c,(S?S+' · ':'')+m.nome+' · '+m.foto.length+' foto',W*.9,3)){c.fillText(r,W/2,y);y+=u*.55}}}
    c.globalAlpha=1}

  /* ---- riproduzione ---- */
  function mostra(){const k=q('canvas'),r=q('.fp'),s=Math.min(devicePixelRatio||1,1920/Math.max(1,Math.max(r.clientWidth,r.clientHeight))),W=Math.round(r.clientWidth*Math.max(1,s)),H=Math.round(r.clientHeight*Math.max(1,s));if(!W||!H)return;if(k.width!==W||k.height!==H){k.width=W;k.height=H}
    disegna(k.getContext('2d'),W,H,t);const b=q('input');b.max=tot();b.value=t;b.setAttribute('aria-valuetext',ora(t)+' di '+ora(tot()));q('.fo').textContent=ora(t)+' / '+ora(tot())}
  function passo(n){raf=0;if(!D.open||lavoro)return;const p=pronte(t);if(va){if(p&&prima)t+=Math.min(.1,(n-prima)/1000);if(t>=tot()){t=tot()-.001;suona(false)}}prima=n;q('.fa').textContent=p?'':'Preparo il video…';mostra();if(va||!p)gira()}
  function gira(){if(!raf)raf=requestAnimationFrame(passo)}
  /* a schermo intero, mentre scorre, si vede solo la foto: un tocco ferma e riporta i comandi */
  const solo=()=>D.classList.toggle('solo',va&&SCHERMO.on());
  function suona(v){va=v;prima=0;solo();q('.pl').textContent=v?'❚❚':'▶';q('.pl').setAttribute('aria-label',v?'Pausa':'Riproduci');if(v&&t>=tot()-.01)t=0;gira()}
  function vai(x){t=Math.min(tot()-.001,Math.max(0,x));gira()}
  const salta=d=>vai(t<INTRO?(d>0?INTRO+.95:0):INTRO+(indice(t)+d)*sec+(indice(t)+d>=0?.95:-9));
  function scegli(i){annulla();m=M[i];cache.clear();q('.fn').textContent=m.nota||'';t=0;aggiorna();suona(true)}
  function aggiorna(){q('.ex').textContent='Prepara il video';q('.ex').className='ex';q('.sc').hidden=true;if(url){URL.revokeObjectURL(url);url=''}
    const mb=Math.round(tot()*BIT/8e6),lungo=tot()>900;q('.ex').disabled=lungo;q('.ex').title=lungo?'Troppo lungo da preparare in un file':'Al massimo circa '+mb+' MB'}

  /* ---- file MP4, solo su richiesta ---- */
  function annulla(){if(lavoro){lavoro.stop=true;lavoro=null}}
  const carica=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.append(s)});
  async function prepara(){if(lavoro){annulla();aggiorna();q('.fn').textContent='Preparazione annullata.';gira();return}
    suona(false);aggiorna();const L=lavoro={stop:false},B=q('.ex'),N=q('.fn'),[W,H]=q('.fo2').value==='v'?[1080,1920]:[1920,1080],t0=t;let luce=null,enc=null;B.textContent='Annulla';N.textContent='Preparo il video nel browser…';
    try{if(!('VideoEncoder'in window))throw'no';if(!window.Mp4Muxer)await carica('mp4-muxer.js');
      let cfg=null;for(const[c,x]of[['avc1.640028','avc'],['avc1.4d0028','avc'],['avc1.42e028','avc'],['vp09.00.40.08','vp9']]){const k={codec:c,width:W,height:H,bitrate:BIT,framerate:FPS};if(x==='avc')k.avc={format:'avc'};try{if((await VideoEncoder.isConfigSupported(k)).supported){cfg=[k,x];break}}catch(e){}}
      if(!cfg)throw'no';try{luce=await navigator.wakeLock.request('screen')}catch(e){}
      const mux=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:cfg[1],width:W,height:H,frameRate:FPS},fastStart:'in-memory'});let errore=null;
      enc=new VideoEncoder({output:(c,d)=>mux.addVideoChunk(c,d),error:e=>errore=e});enc.configure(cfg[0]);
      const k=document.createElement('canvas');k.width=W;k.height=H;const c=k.getContext('2d',{alpha:false}),n=Math.round(tot()*FPS),via=performance.now();let agg=0;
      for(let j=0;j<n;j++){const s=j/FPS;vicine(Math.max(0,indice(s)));for(const f of serve(s))await foto(f).p;if(L.stop)throw'stop';if(errore)throw errore;
        disegna(c,W,H,s);const fr=new VideoFrame(k,{timestamp:Math.round(j*1e6/FPS),duration:Math.round(1e6/FPS)});enc.encode(fr,{keyFrame:j%(FPS*4)===0});fr.close();
        while(enc.encodeQueueSize>6)await new Promise(r=>setTimeout(r,2));
        const o=performance.now();if(o-agg>300){agg=o;const p=(j+1)/n,re=(o-via)/1000*(1-p)/p;N.textContent='Preparo il video: '+Math.round(p*100)+'%'+(p>.03?', mancano circa '+(re>90?Math.round(re/60)+' minuti':Math.ceil(re)+' secondi'):'')+'. Tieni aperta la pagina.';q('canvas').getContext('2d').drawImage(k,0,0,W,H,...((A,Z)=>{const s=Math.min(A/W,Z/H);const g=q('canvas').getContext('2d');g.fillStyle='#000';g.fillRect(0,0,A,Z);return[(A-W*s)/2,(Z-H*s)/2,W*s,H*s]})(q('canvas').width,q('canvas').height));await new Promise(r=>setTimeout(r))}}
      await enc.flush();if(L.stop)throw'stop';mux.finalize();const b=new Blob([mux.target.buffer],{type:'video/mp4'});url=URL.createObjectURL(b);
      const a=q('.sc');a.href=url;a.download=('Recap_'+T+'_'+m.nome).normalize('NFD').replace(/[^A-Za-z0-9]+/g,'_')+'.mp4';a.textContent='Scarica ('+(b.size/1e6).toFixed(b.size<1e7?1:0).replace('.',',')+' MB)';a.hidden=false;N.textContent='Video pronto. Resta nella pagina: se non lo scarichi, sparisce quando chiudi.'}
    catch(e){if(e!=='stop'&&lavoro===L)N.textContent=e==='no'?'Questo browser non sa creare il file. Il recap si guarda lo stesso; per il file usa Chrome aggiornato.':'Il video non è riuscito. Prova con meno secondi per foto.'}
    finally{try{if(enc&&enc.state!=='closed')enc.close()}catch(e){}if(luce)luce.release().catch(()=>{});if(lavoro===L){lavoro=null;B.textContent='Prepara il video';t=t0;gira()}}}

  function crea(){const s=document.createElement('style');s.textContent=css;document.head.append(s);D=document.createElement('dialog');D.className='film';D.setAttribute('aria-label','Recap');
    D.innerHTML='<div class="fb tp"><span></span><button type="button" class="fs">⛶</button><button type="button" class="ch" aria-label="Chiudi">✕</button></div><div class="fp"><canvas></canvas><div class="fa" role="status"></div></div><div class="fb"><input type="range" min="0" step="0.1" aria-label="Posizione nel video"><button type="button" class="pv" aria-label="Foto precedente">‹</button><button type="button" class="pl pr"></button><button type="button" class="su" aria-label="Foto successiva">›</button><span class="fo"></span><select class="mo" aria-label="Tipo di recap"></select><select class="se" aria-label="Secondi per foto"><option value="3">3 s a foto</option><option value="5">5 s a foto</option><option value="7" selected>7 s a foto</option><option value="10">10 s a foto</option></select><select class="fo2" aria-label="Forma del file"><option value="o">File orizzontale</option><option value="v">File verticale</option></select><button type="button" class="ex"></button><a class="sc pr" hidden></a><p class="fn" role="status"></p></div>';
    document.body.append(D);SCHERMO.tasto(q('.fs'));SCHERMO.senti(solo);
    q('.ch').onclick=()=>D.close();q('.pl').onclick=q('.fp').onclick=()=>{if(!lavoro)suona(!va)};q('.pv').onclick=()=>!lavoro&&salta(-1);q('.su').onclick=()=>!lavoro&&salta(1);
    q('input').oninput=e=>{if(!lavoro)vai(+e.target.value)};q('.mo').onchange=e=>scegli(+e.target.value);
    q('.se').onchange=e=>{annulla();const i=Math.max(0,indice(t)),u=t<INTRO?-1:(t-INTRO-i*sec)/sec;sec=+e.target.value;if(u>=0)t=INTRO+(i+Math.min(.999,u))*sec;aggiorna();q('.fn').textContent=m.nota||'';gira()};
    q('.fo2').onchange=()=>{annulla();aggiorna();q('.fn').textContent=m.nota||'';gira()};q('.ex').onclick=prepara;
    D.addEventListener('close',()=>{annulla();va=false;cache.clear();aggiorna();document.documentElement.style.overflow='';if(history.state&&history.state.film)history.back()});
    addEventListener('popstate',()=>{if(D.open)D.close()});new ResizeObserver(()=>{if(D.open&&!lavoro)gira()}).observe(q('.fp'));
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&va)suona(false)});
    D.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||/SELECT|INPUT/.test(e.target.tagName))return;const f={' ':()=>!lavoro&&suona(!va),ArrowLeft:()=>!lavoro&&salta(-1),ArrowRight:()=>!lavoro&&salta(1),f:()=>SCHERMO.ok()&&SCHERMO.cambia()}[e.key];if(f){e.preventDefault();f()}})}
  return{apri(titolo,sotto,modi,i=0){if(!D)crea();T=titolo;S=sotto;M=modi.filter(x=>x.foto.length);q('.tp span').textContent='Recap · '+T;const o=q('.mo');o.replaceChildren(...M.map((x,k)=>{const p=document.createElement('option');p.value=k;p.textContent=x.nome;return p}));o.hidden=M.length<2;o.value=i;
      document.documentElement.style.overflow='hidden';D.showModal();history.pushState({film:1},'');scegli(i)}}
})();
