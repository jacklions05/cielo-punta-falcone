/* Visualizzatore delle foto, usato da oscura.html, confronto.html e torneo.html.
   VISORE.apri(lista, indice): lista di {src, ant, w, h, t, z, k}; z = sezione, k = {g, v} oggetto e voce di confronti.json (accende «Confronta»).
   La foto parte intera nello schermo (zoom 1 = tutta visibile)
   e si ingrandisce fino a 3 pixel dello schermo per ogni pixel della foto. Il tasto Indietro chiude.
   SCHERMO: schermo intero del browser. Su iPhone non è permesso: SCHERMO.ok() dà false. */
const SCHERMO={on:()=>!!(document.fullscreenElement||document.webkitFullscreenElement),ok:()=>!!(document.fullscreenEnabled||document.webkitFullscreenEnabled),
  entra(){const e=document.documentElement;try{const r=(e.requestFullscreen||e.webkitRequestFullscreen).call(e);return Promise.resolve(r).catch(()=>{})}catch(x){return Promise.resolve()}},
  esci(){if(SCHERMO.on())try{const r=(document.exitFullscreen||document.webkitExitFullscreen).call(document);if(r&&r.catch)r.catch(()=>{})}catch(x){}},
  cambia(){SCHERMO.on()?SCHERMO.esci():SCHERMO.entra()},
  senti(f){for(const t of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(t,f)},
  tasto(b){if(!SCHERMO.ok()){b.hidden=true;return}b.hidden=false;b.addEventListener('click',SCHERMO.cambia);
    const u=()=>{const t=SCHERMO.on()?'Esci da schermo intero':'Schermo intero';b.title=t;b.setAttribute('aria-label',t);b.setAttribute('aria-pressed',SCHERMO.on())};SCHERMO.senti(u);u()}};
const VISORE=(()=>{
  const css=`.vis{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#000;color:#ecebe7;overflow:hidden}
.vis[open]{display:flex;flex-direction:column}.vis::backdrop{background:#000}
.vis .vb{flex:none;display:flex;align-items:center;gap:8px;padding:8px 10px;background:#0b0b0c}
.vis.nudo .vb{display:none}.vis .vg{justify-content:center}
.vis .vt{flex:1;min-width:0;font:500 .92rem/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.vis .vb button{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;border:1px solid #2b2b30;border-radius:10px;background:#141416;color:#ecebe7;font:500 1.1rem system-ui,sans-serif;cursor:pointer}
.vis .vb button:disabled{opacity:.35;cursor:default}
.vis .vz{min-width:3.6em;text-align:center;font:500 .88rem system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#a3a199}
.vis .vp{position:relative;flex:1;min-height:0;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;cursor:zoom-in}
.vis .vp.z{cursor:grab}
.vis .vf{position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none}
.vis .vf img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block}
.vis.cf .vp:not(.z){cursor:ew-resize}.vis .vz,.vis .vt small{white-space:nowrap}.vis .vt small{color:#a3a199;font-size:.82rem;margin-right:8px}
.vis .cb[aria-pressed=true]{background:#f0b35e;border-color:#f0b35e;color:#1b1206}.vis .vb .cb{font-size:.95rem}.vis.cf .in{display:none}
.vis .vl{position:absolute;inset:0;overflow:hidden}.vis .vl img{object-fit:fill}.vis .vl img+img{inset:auto;left:0;top:0;width:auto;height:auto;max-width:none;transform-origin:0 0}
.vis .vd{position:absolute;top:0;bottom:0;width:44px;margin-left:-22px;padding:0;border:0;background:linear-gradient(#f0b35e,#f0b35e) center/2px 100% no-repeat;cursor:ew-resize;touch-action:none}
.vis .vd::after{content:"‹ ›";position:absolute;left:3px;bottom:12%;width:38px;height:38px;border-radius:50%;background:#f0b35e;color:#1b1206;font:700 17px/36px system-ui,sans-serif;text-align:center}
.vis .ve{position:absolute;top:8px;max-width:46%;padding:3px 9px;border-radius:8px;background:rgba(8,8,10,.8);font:500 .8rem/1.3 system-ui,sans-serif;pointer-events:none}.vis .ve.es{left:8px}.vis .ve.ed{right:8px;text-align:right}
.vis .vd[hidden],.vis .ve[hidden],.vis .cb[hidden]{display:none!important}
@media(max-width:400px){.vis .vg{gap:5px}.vis .vb button{padding:0 7px}}
.vis .vs{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);padding:4px 12px;border-radius:8px;background:rgba(8,8,10,.82);font:400 .85rem system-ui,sans-serif;white-space:nowrap;pointer-events:none}.vis .vs:empty{display:none}`;
  let D,L=[],n=0,z=1,x=0,y=0,W=0,H=0,fw=1,fh=1,giro=0,C=null;const q=s=>D.querySelector(s);
  function crea(){const s=document.createElement('style');s.textContent=css;document.head.append(s);D=document.createElement('dialog');D.className='vis';D.setAttribute('aria-label','Foto');
    D.innerHTML='<div class="vb"><span class="vt"></span><button type="button" class="fs">⛶</button><button type="button" class="ch" aria-label="Chiudi">✕</button></div><div class="vp"><div class="vf"></div><button type="button" class="vd" role="slider" aria-label="Divisore tra le due foto" aria-valuemin="0" aria-valuemax="100" hidden></button><span class="ve es" hidden></span><span class="ve ed" hidden></span><span class="vs" role="status"></span></div><div class="vb vg"><button type="button" class="pr" aria-label="Foto precedente">‹</button><button type="button" class="me" aria-label="Rimpicciolisci">−</button><span class="vz"></span><button type="button" class="pi" aria-label="Ingrandisci">+</button><button type="button" class="in" aria-label="Mostra la foto intera" title="Foto intera">⤢</button><button type="button" class="cb" aria-pressed="false">Confronta</button><button type="button" class="su" aria-label="Foto successiva">›</button></div>';
    document.body.append(D);SCHERMO.tasto(q('.fs'));
    q('.ch').onclick=()=>D.close();q('.pr').onclick=()=>vai(-1);q('.su').onclick=()=>vai(1);q('.pi').onclick=()=>zoom(1.6);q('.me').onclick=()=>zoom(1/1.6);q('.in').onclick=()=>{z=1;disegna()};q('.cb').onclick=()=>{if(C){C=null;carica()}else confronta()};
    q('.vd').addEventListener('keydown',e=>{const k={ArrowLeft:-2,ArrowRight:2}[e.key];if(!k)return;e.preventDefault();e.stopPropagation();C.p=Math.min(100,Math.max(0,C.p+k));disegna()});
    D.addEventListener('close',()=>{giro++;C=null;q('.vf').replaceChildren();document.documentElement.style.overflow='';if(history.state&&history.state.visore)history.back()});
    addEventListener('popstate',()=>{if(D.open)D.close()});
    new ResizeObserver(()=>{if(D.open)misura()}).observe(q('.vp'));
    D.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;e.stopPropagation();const f={ArrowLeft:()=>vai(-1),ArrowRight:()=>vai(1),'+':()=>zoom(1.6),'-':()=>zoom(1/1.6),0:()=>{z=1;disegna()},f:()=>SCHERMO.ok()&&SCHERMO.cambia()}[e.key];if(f){e.preventDefault();f()}});
    gesti(q('.vp'))}
  /* confronto: a sinistra la foto aperta, a destra un'altra versione allineata; le frecce cambiano quella di destra */
  const altre=()=>{const k=L[n].k;return k?k.g.voci.filter(v=>v!==k.v):[]},qui=()=>C?C.g:L[n];
  function confronta(){const k=L[n].k,o=altre();if(!o.length)return;C={g:k.g,v:k.v,o,j:Math.max(0,o.findIndex(v=>v.pref)),p:50};z=1;fw=0;coppia()}
  const eti=v=>v.chi+' · '+v.titolo+(v.ore&&!v.titolo.includes(v.ore)?' · '+v.ore:'');
  function coppia(){const g=++giro,F=q('.vf'),mk=v=>{const d=document.createElement('div'),i=new Image();d.className='vl';i.alt=eti(v);i.src=L[n].base+v.al;d.append(i);return d};C.b=C.o[C.j];C.piene=0;
    F.replaceChildren(mk(C.b),mk(C.v));D.classList.add('cf');for(const s of['.vd','.ve.es','.ve.ed'])q(s).hidden=false;q('.cb').setAttribute('aria-pressed','true');q('.vt').innerHTML='<small></small>';q('.vt small').textContent='A destra: '+(C.j+1)+' / '+C.o.length;
    q('.ve.es').textContent=eti(C.v);q('.ve.ed').textContent=eti(C.b);q('.pr').disabled=!C.j;q('.su').disabled=C.j>=C.o.length-1;q('.vs').textContent='Carico le due foto…';
    Promise.all([...F.children].map(d=>d.firstChild.decode())).then(()=>{if(g===giro)q('.vs').textContent=''},()=>{if(g===giro)q('.vs').textContent='Una foto non si carica. Controlla la rete.'});misura()}
  function piene(){const F=q('.vf'),s=fw/C.g.w;[C.b,C.v].forEach((v,i)=>{const e=F.children[i]&&F.children[i].children[1];if(e)e.style.transform='matrix('+v.m.map(a=>a*s).join(',')+')'});
    if(C.piene||!C.b.m||!C.v.m||fw*z*Math.min(3,devicePixelRatio||1)<C.g.w*.95)return;C.piene=1;const g=giro;q('.vs').textContent='Carico la risoluzione piena…';
    Promise.all([C.b,C.v].map(v=>{const i=new Image();i.alt='';i.src=v.hd||L[n].base+v.file;return i.decode().then(()=>{i.style.width=v.w+'px';i.style.height=v.h+'px';return i})})).then(I=>{if(g!==giro)return;I.forEach((i,k)=>F.children[k].append(i));q('.vs').textContent='';disegna()},()=>{if(g===giro)q('.vs').textContent='Risoluzione piena non caricata'})}
  const zmax=()=>Math.max(4,(C?C.v.w:L[n].w)*3/(devicePixelRatio||1)/fw);
  function misura(){const p=q('.vp'),f=qui(),cx=fw>1?(W/2-x)/(fw*z):.5,cy=fw>1?(H/2-y)/(fh*z):.5;W=p.clientWidth;H=p.clientHeight;
    const s=Math.min(W/f.w,H/f.h);fw=f.w*s;fh=f.h*s;const v=q('.vf');v.style.width=fw+'px';v.style.height=fh+'px';x=W/2-cx*fw*z;y=H/2-cy*fh*z;disegna()}
  function disegna(){z=Math.min(zmax(),Math.max(1,z));const a=fw*z,b=fh*z;x=a<=W+.5?(W-a)/2:Math.min(0,Math.max(W-a,x));y=b<=H+.5?(H-b)/2:Math.min(0,Math.max(H-b,y));
    q('.vf').style.transform='translate('+x+'px,'+y+'px) scale('+z+')';
    if(C){const s=q('.vf').children[1],l=Math.max(0,Math.min(fw,(W*C.p/100-x)/z));if(s)s.style.clipPath='inset(0 '+(fw-l)+'px 0 0)';q('.vd').style.left=C.p+'%';q('.vd').setAttribute('aria-valuenow',Math.round(C.p));piene()}
    q('.vp').classList.toggle('z',z>1);q('.me').disabled=q('.in').disabled=z<=1;q('.pi').disabled=z>=zmax()-.001;q('.vz').textContent=z<=1?'Intera':z.toFixed(1).replace('.',',')+'×'}
  function zoom(k,cx=W/2,cy=H/2){const m=Math.min(zmax(),Math.max(1,z*k));x=cx-(cx-x)*m/z;y=cy-(cy-y)*m/z;z=m;disegna()}
  function vai(d){if(C){if(C.o[C.j+d]){C.j+=d;const s=[z,x,y];coppia();[z,x,y]=s;disegna()}return}if(L[n+d]){n+=d;carica()}}
  function carica(){const f=L[n],g=++giro,v=q('.vf'),a=new Image(),i=new Image();z=1;fw=0;C=null;D.classList.remove('cf');for(const s of['.vd','.ve.es','.ve.ed'])q(s).hidden=true;q('.cb').setAttribute('aria-pressed','false');q('.cb').hidden=!altre().length;
    {const s=document.createElement('small');s.textContent=(n+1)+' / '+L.length+(f.z?' · '+f.z:'');q('.vt').replaceChildren(s,f.t||'')}q('.pr').disabled=!n;q('.su').disabled=n>=L.length-1;
    a.alt='';a.src=f.ant;v.replaceChildren(a);misura();q('.vs').textContent='Carico la foto…';i.alt=f.t||'Foto';i.src=f.src;
    i.decode().then(()=>{if(g!==giro)return;if(Math.abs(i.naturalWidth/i.naturalHeight/(f.w/f.h)-1)>.002){L[n]={...f,w:i.naturalWidth,h:i.naturalHeight};misura()}v.append(i);a.remove();q('.vs').textContent=''},()=>{if(g===giro)q('.vs').textContent='La foto non si carica. Controlla la rete.'})}
  /* due dita o rotellina: zoom; un dito: sposta, oppure cambia foto se è intera; un tocco nasconde i comandi, due ingrandiscono */
  function gesti(p){const P=new Map();let d=0,sx=0,sy=0,mosso=false,due=false,bar=false,tocco=0,att=0;const pos=e=>{const r=p.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
    p.addEventListener('pointerdown',e=>{if(e.button)return;p.setPointerCapture(e.pointerId);P.set(e.pointerId,pos(e));if(P.size===1){[sx,sy]=pos(e);mosso=due=false;bar=!!C&&(e.target===q('.vd')||z<=1)}else{due=true;d=0}});
    p.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;const c=pos(e);
      if(P.size===2){const[a0,b0]=[...P.values()],mx=(a0[0]+b0[0])/2,my=(a0[1]+b0[1])/2;P.set(e.pointerId,c);const[a,b]=[...P.values()],h=Math.hypot(a[0]-b[0],a[1]-b[1]),nx=(a[0]+b[0])/2,ny=(a[1]+b[1])/2;x+=nx-mx;y+=ny-my;if(d)zoom(h/d,nx,ny);d=h;return}
      P.set(e.pointerId,c);if(Math.hypot(c[0]-sx,c[1]-sy)>8)mosso=true;if(bar){if(mosso||e.target===q('.vd')){C.p=Math.min(100,Math.max(0,c[0]/W*100));disegna()}return}if(mosso&&z>1){x+=c[0]-o[0];y+=c[1]-o[1];disegna()}});
    p.addEventListener('pointerup',e=>{if(!P.delete(e.pointerId)||P.size)return;const c=pos(e);if(due||mosso&&bar||e.target===q('.vd'))return;
      if(mosso){const dx=c[0]-sx;if(z<=1&&e.pointerType!=='mouse'&&Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(c[1]-sy))vai(dx<0?1:-1);return}
      const t=e.timeStamp;if(t-tocco<320){clearTimeout(att);tocco=0;z>1?(z=1,disegna()):zoom(Math.min(3,zmax()),...c)}else{tocco=t;att=setTimeout(()=>D.classList.toggle('nudo'),320)}});
    p.addEventListener('pointercancel',e=>P.delete(e.pointerId));
    p.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-Math.max(-100,Math.min(100,e.deltaY))*.002),...pos(e))},{passive:false})}
  return{apri(l,i){if(!D)crea();L=l.slice();n=i;D.classList.remove('nudo');document.documentElement.style.overflow='hidden';D.showModal();history.pushState({visore:1},'');carica()},
    /* clic normale: visualizzatore; Ctrl, tasto centrale e simili continuano ad aprire il file */
    lega(a,f){a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;e.preventDefault();VISORE.apri(...f())})}}
})();
