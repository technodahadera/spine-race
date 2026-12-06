'use strict';
/* מסע לאורך חוט השדרה — live host + phones, same PeerJS approach as המרוץ לטיטאן. */
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => Math.round(Number(n)||0).toLocaleString('en-US');
const params = new URLSearchParams(location.search);
const forceHost = params.has('host');
const forcePlayer = params.has('join') || params.has('play');
const narrow = matchMedia('(max-width: 860px)').matches;
const IS_PLAYER = !forceHost && (forcePlayer || narrow);

const ID_PREFIX = 'technoda-spinerace-';
const BASE = 100, SPEED_MAX = 150, Q_MS = 20000, TRACK_MAX = 4000, COUNT_MS = 3000;
const MAX_TEAMS = 8, MAX_PLAYERS = 48;
const SAVE_KEY = 'sr-host-v1';

const PRESETS = [
  {name:'דורה־מאסר', keys:['דורמאסר'], color:'#FF2D95', icon:'needle'},
  {name:'זנב הסוס', keys:['זנבהסוס'], color:'#22E7FF', icon:'arrow'},
  {name:'נוזל זוהר', keys:['נוזלזוהר','נוזלזהר'], color:'#C6FF4A', icon:'drop'},
  {name:'הקטטרים', keys:['הקטטרים','קטטרים'], color:'#FFB020', icon:'pill'},
  {name:'הדוקרים', keys:['הדוקרים','דוקרים'], color:'#D07BFF', icon:'bolt'},
  {name:'מעבדת LP', keys:['מעבדתlp'], color:'#FF7A2F', icon:'hex'}
];
const PALETTE = [
  {color:'#FF2D95', icon:'needle'}, {color:'#22E7FF', icon:'arrow'}, {color:'#C6FF4A', icon:'drop'},
  {color:'#FFB020', icon:'pill'}, {color:'#D07BFF', icon:'bolt'}, {color:'#FF7A2F', icon:'hex'},
  {color:'#7AA2FF', icon:'arrow'}, {color:'#FF5C7A', icon:'drop'}
];
const SLOT = [
  {color:'#FFB020', icon:'drop'},
  {color:'#22E7FF', icon:'pill'},
  {color:'#FF2D95', icon:'needle'},
  {color:'#B6FF3C', icon:'hex'}
];
const ANATOMY = [
  {top:11, side:'r', text:'חוליות'},
  {top:23, side:'l', text:'הקרום הקשה'},
  {top:36, side:'l', text:'חוט השדרה'},
  {top:49, side:'r', text:'תחנת ביניים', sub:'החלל האפידורלי', cls:'cp'},
  {top:67, side:'l', text:'זנב הסוס'},
  {top:81, side:'r', text:'קו הסיום', sub:'החלל התת־עכבישי', cls:'fin'}
];

const ICONS = {
  drop:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2s6 7.2 6 12a6 6 0 1 1-12 0C6 9.2 12 2 12 2z"/></svg>',
  pill:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="2.5" y="8" width="19" height="8" rx="4"/><path d="M12 8v8"/></svg>',
  needle:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 20L18 6"/><path d="M14 5h6v6"/><circle cx="5.5" cy="18.5" r="1.5" fill="currentColor" stroke="none"/></svg>',
  hex:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.2l8 4.6v10.4L12 21.8l-8-4.6V6.8l8-4.6z"/></svg>',
  arrow:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13"/><path d="M13 6l6 6-6 6"/></svg>',
  bolt:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4 14h7l-1 8 10-14h-7l0-6z"/></svg>',
  play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5l12 7-12 7V5z"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><path d="M12 8v5l3 2" stroke-linecap="round"/></svg>',
  flag:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3v18h2V3H6zm2 1h11l-2.2 4L19 12H8V4z"/></svg>',
  users:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="9" r="3"/><path d="M4 19c1-3 3-4.5 5-4.5S13 16 14 19"/><circle cx="17" cy="9" r="2.2"/><path d="M16 14.6c2 .3 3.4 1.6 4.2 4"/></svg>',
  restart:'<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.2-5.5"/><path d="M4 4v5h5"/></svg>',
  full:'<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  sound:'<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg>',
  mute:'<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 10l4 4M20 10l-4 4"/></svg>'
};
for (const k of Object.keys(ICONS)) ICONS[k] = ICONS[k].replace('<svg ', '<svg width="1em" height="1em" ');
const icon = name => ICONS[name] || ICONS.needle;

function clean(s, max){
  return String(s||'').replace(/[\u0000-\u001f\u202A-\u202E\u2066-\u2069<>]/g,'').replace(/\s+/g,' ').trim().slice(0, max);
}
function norm(s){
  return clean(s, 40).replace(/[\u0591-\u05C7]/g,'').replace(/[־\-–—]/g,'').replace(/\s+/g,'').toLowerCase();
}
function speedFor(tms){
  const t = Math.max(0, Math.min(Q_MS, tms));
  return Math.round(SPEED_MAX * (1 - t / Q_MS));
}
function streakBonus(st){ return st>=4 ? 60 : st===3 ? 40 : st===2 ? 20 : 0; }
function yPct(score){
  const p = Math.max(0, Math.min(1, (Number(score)||0) / TRACK_MAX));
  return 10 + (83 - 10) * p;
}
function lvlClass(level){ return level==='קל' ? 'easy' : level==='קשה' ? 'hard' : 'mid'; }
function readyLine(n){ return n===1 ? 'תלמיד אחד · מוכן' : n + ' תלמידים · מוכנים'; }
function dirURL(){
  const u = new URL(location.href);
  let path = u.pathname;
  if(path.endsWith('.html')) path = path.slice(0, path.lastIndexOf('/')+1);
  else if(!path.endsWith('/')) path += '/';
  u.pathname = path; u.search = ''; u.hash = '';
  return u;
}
function assetURL(name){ return new URL(name, dirURL()).href; }
function peerOpts(){
  return {debug:0, config:{iceServers:[
    {urls:'stun:stun.l.google.com:19302'},
    {urls:'stun:global.stun.twilio.com:3478'},
    {urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'], username:'peerjs', credential:'peerjsp'}
  ]}};
}

const CROWN = '<svg class="crown" viewBox="0 0 64 36" width="2.4em" height="1.3em" aria-hidden="true"><path fill="#ffd76a" d="M4 28 L12 8 L24 18 L32 3 L40 18 L52 8 L60 28 Z"/><rect x="6" y="28" width="52" height="6" rx="2" fill="#ffe7a3"/></svg>';
/* Procedural host music (no external file). Phones never start the loop. */
const Sound = (()=>{
  let ac=null, master=null, musicBus=null, sfxBus=null;
  let muted=localStorage.getItem('sr-muted')==='1';
  let musicOn=localStorage.getItem('sr-music')!=='0';
  let musicVol=Math.max(0, Math.min(1, Number(localStorage.getItem('sr-music-vol')||.55)));
  let role='player', intensity=.15, step=0, musicTimer=null;
  const SCALE=[220,246.94,261.63,293.66,329.63,392,329.63,293.66];
  function ctx(){
    if(!ac){
      try{
        ac=new (window.AudioContext||window.webkitAudioContext)();
        master=ac.createGain(); master.gain.value=muted?0:.95; master.connect(ac.destination);
        musicBus=ac.createGain(); musicBus.gain.value=musicOn?musicVol*.22:0; musicBus.connect(master);
        sfxBus=ac.createGain(); sfxBus.gain.value=.9; sfxBus.connect(master);
      }catch(e){ ac=null; }
    }
    if(ac && ac.state==='suspended') ac.resume();
    return ac;
  }
  function tone(f,dur,type,vol,when,slide,bus){
    const a=ctx(); if(!a||!master) return;
    const dest=bus||sfxBus||master;
    const t=a.currentTime+(when||0);
    const o=a.createOscillator(), g=a.createGain();
    o.type=type||'sine'; o.frequency.setValueAtTime(Math.max(40,f), t);
    if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(40,slide), t+dur);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(vol||.1, t+.012);
    g.gain.exponentialRampToValueAtTime(.0001, t+dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t+dur+.03);
  }
  function beginMusic(){
    if(role!=='host' || musicTimer) return;
    if(!ctx() || !musicBus) return;
    const dur=2, buf=ac.createBuffer(1, ac.sampleRate*dur, ac.sampleRate), d=buf.getChannelData(0);
    for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*.2;
    const src=ac.createBufferSource(); src.buffer=buf; src.loop=true;
    const filt=ac.createBiquadFilter(); filt.type='lowpass'; filt.frequency.value=420;
    const ng=ac.createGain(); ng.gain.value=.035;
    src.connect(filt); filt.connect(ng); ng.connect(musicBus); src.start();
    musicTimer=setInterval(()=>{
      if(role!=='host') return;
      const gap=intensity>.82?1:intensity>.5?2:4;
      if(step%gap===0){
        const f=SCALE[step%SCALE.length]*(intensity>.7?1.5:1);
        tone(f, intensity>.8?.16:.42, 'triangle', .03+intensity*.025, 0, 0, musicBus);
        if(step%8===0) tone(110, .55, 'sine', .045, 0, 0, musicBus);
      }
      step++;
    }, 150);
  }
  function applyMusic(){ if(musicBus) musicBus.gain.value=musicOn?musicVol*.22:0; }
  return {
    setRole(r){ role=r; },
    unlock(){ ctx(); if(role==='host') beginMusic(); },
    get muted(){ return muted; },
    get musicOn(){ return musicOn; },
    get musicVol(){ return musicVol; },
    toggle(){ muted=!muted; localStorage.setItem('sr-muted', muted?'1':'0'); if(master) master.gain.value=muted?0:.95; return muted; },
    toggleMusic(){ musicOn=!musicOn; localStorage.setItem('sr-music', musicOn?'1':'0'); applyMusic(); if(musicOn) beginMusic(); return musicOn; },
    setMusicVol(v){ musicVol=Math.max(0, Math.min(1, v)); localStorage.setItem('sr-music-vol', String(musicVol)); applyMusic(); },
    setIntensity(v){ intensity=Math.max(0, Math.min(1, v)); },
    scene(phase){
      if(role!=='host') return;
      if(phase==='question') intensity=Math.max(intensity,.3);
      else if(phase==='countdown') intensity=.45;
      else if(phase==='reveal') intensity=.4;
      else if(phase==='end') intensity=.55;
      else intensity=.12;
    },
    dock(){ tone(523,.09,'sine',.1); tone(784,.14,'sine',.08,.07); tone(1046,.18,'triangle',.05,.12); },
    question(){ tone(659,.08,'triangle',.08); tone(880,.12,'triangle',.06,.08); },
    reveal(ok){ if(ok) [523,659,784,1046].forEach((f,i)=>tone(f,.32,'triangle',.09,i*.07)); else tone(196,.32,'sawtooth',.045,0,110); },
    tick(){ tone(intensity>.75?1480:990, .04, 'square', .045); },
    count(sec){ tone(sec<=1?880:440+sec*40, sec<=1?.4:.14, 'sine', .14); },
    lock(){ tone(720,.05,'square',.05); tone(960,.04,'square',.03,.04); },
    whoosh(){ tone(160,.28,'sawtooth',.04,0,640); tone(520,.18,'sine',.03,.04,160); },
    checkpoint(){ [523,784,1046].forEach((f,i)=>tone(f,.28,'triangle',.08,i*.07)); },
    drum(place){
      for(let i=0;i<12;i++) tone(78+i*7, .06, 'sine', .06, i*.055);
      const chord=place===1?[523,659,784,1046]:place===2?[440,554,659]:[392,494,587];
      chord.forEach((f,i)=>tone(f,.4,'triangle',.1,.72+i*.06));
    },
    triumph(){
      intensity=.92;
      [392,523,659,784,1046,1318].forEach((f,i)=>tone(f,.5,'triangle',.11,i*.11));
      tone(196,1.4,'sine',.05,0);
      tone(784,.8,'sine',.04,.4);
    }
  };
})();
document.addEventListener('pointerdown', ()=>Sound.unlock());

function spineSVG(){
  const cx=200;
  let verts='';
  for(let i=0;i<16;i++){
    const y=62+i*46;
    const reach=162+Math.sin(i*0.8)*7;
    const thick=20, gap=58;
    verts+=`<g>
      <rect x="${cx-reach}" y="${y-thick/2}" width="${reach-gap}" height="${thick}" rx="${thick/2}" fill="url(#bone)" stroke="rgba(214,236,255,.38)" stroke-width="1"/>
      <rect x="${cx+gap}" y="${y-thick/2}" width="${reach-gap}" height="${thick}" rx="${thick/2}" fill="url(#bone)" stroke="rgba(214,236,255,.38)" stroke-width="1"/>
      <ellipse cx="${cx-reach+8}" cy="${y}" rx="11" ry="8" fill="url(#boneCap)"/>
      <ellipse cx="${cx+reach-8}" cy="${y}" rx="11" ry="8" fill="url(#boneCap)"/>
      <rect x="${cx-reach+14}" y="${y-thick/2+2}" width="${reach-gap-28}" height="3.5" rx="2" fill="rgba(255,255,255,.38)"/>
      <rect x="${cx+gap+12}" y="${y-thick/2+2}" width="${reach-gap-28}" height="3.5" rx="2" fill="rgba(255,255,255,.32)"/>
    </g>`;
  }
  let strands='';
  const cols=['#ff4ec8','#ffd6f2','#7af6ff','#ffe27a','#e2b6ff','#ffffff','#ff2d95','#9ee7ff','#ffd0ea','#bff'];
  for(let i=0;i<16;i++){
    const x2=70+i*17.2;
    const sway=(i-7.5)*8;
    strands+=`<path class="strand" style="animation-delay:${(i%8)*0.16}s" d="M${cx},600 C ${cx+sway*.35},700 ${x2+sway*.15},770 ${x2},848" stroke="${cols[i%cols.length]}" stroke-width="${i%4===0?2.4:1.35}" fill="none" stroke-linecap="round"/>`;
  }
  return `<svg class="spine-svg" viewBox="0 0 400 1000" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="bone" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#e7f4ff"/><stop offset=".35" stop-color="#8eb4d4"/>
        <stop offset=".72" stop-color="#3c6188"/><stop offset="1" stop-color="#17304e"/>
      </linearGradient>
      <radialGradient id="boneCap" cx=".35" cy=".3" r=".7">
        <stop offset="0" stop-color="#f5fbff"/><stop offset="1" stop-color="#6e93b8"/>
      </radialGradient>
      <linearGradient id="rim" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffe1a0"/><stop offset=".45" stop-color="#8fdfff"/><stop offset="1" stop-color="#e0b45e"/>
      </linearGradient>
      <linearGradient id="cord" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff7fb"/><stop offset=".22" stop-color="#ff5ad0"/>
        <stop offset=".62" stop-color="#ff2d95"/><stop offset="1" stop-color="#6d155c"/>
      </linearGradient>
      <radialGradient id="canal" cx="50%" cy="20%" r="80%">
        <stop offset="0" stop-color="#16324c"/><stop offset=".55" stop-color="#071018"/><stop offset="1" stop-color="#03060c"/>
      </radialGradient>
      <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f7fbff"/><stop offset=".45" stop-color="#9eb0c4"/><stop offset="1" stop-color="#46586c"/>
      </linearGradient>
      <pattern id="chk" width="12" height="12" patternUnits="userSpaceOnUse">
        <rect width="12" height="12" fill="#10161c"/>
        <rect width="6" height="6" fill="#f4f7f8"/><rect x="6" y="6" width="6" height="6" fill="#f4f7f8"/>
      </pattern>
      <filter id="glowP" x="-80%" y="-10%" width="260%" height="120%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="glowC" x="-40%" y="-8%" width="180%" height="116%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    ${verts}
    <rect x="124" y="34" width="152" height="900" rx="76" fill="#070d18" stroke="url(#rim)" stroke-width="7"/>
    <rect x="138" y="50" width="124" height="868" rx="62" fill="url(#canal)"/>
    <ellipse cx="200" cy="494" rx="78" ry="16" fill="rgba(255,176,32,.13)" stroke="rgba(255,196,80,.9)" stroke-width="3" filter="url(#glowC)"/>
    <rect x="156" y="62" width="88" height="830" rx="44" fill="none" stroke="rgba(90,235,255,.8)" stroke-width="3" filter="url(#glowC)"/>
    <rect x="162" y="630" width="76" height="240" rx="38" fill="rgba(50,190,255,.08)"/>
    <rect x="182" y="84" width="36" height="520" rx="18" fill="url(#cord)" filter="url(#glowP)"/>
    <rect class="cord-core" x="194" y="100" width="8" height="480" rx="4" fill="rgba(255,255,255,.8)"/>
    <ellipse cx="200" cy="150" rx="7" ry="18" fill="#fff" opacity=".85">
      <animate attributeName="cy" values="120;560;120" dur="4.4s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values=".2;.95;.2" dur="4.4s" repeatCount="indefinite"/>
    </ellipse>
    ${strands}
    <ellipse cx="200" cy="832" rx="64" ry="16" fill="url(#chk)" stroke="#3ee7ff" stroke-width="2.5" filter="url(#glowC)"/>
    <ellipse cx="200" cy="832" rx="42" ry="8" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="1.4"/>
    <path d="M148,888 Q200,924 252,888 L230,948 Q200,1000 170,948 Z" fill="url(#metal)" stroke="rgba(255,255,255,.55)" stroke-width="1.4"/>
    <path d="M176,910 Q200,928 224,910" fill="none" stroke="rgba(255,255,255,.65)" stroke-width="2"/>
  </svg>`;
}
function spineInner(withLabels){
  const labels = withLabels ? ANATOMY.map(a=>`<div class="anat ${a.cls||''} ${a.side}" style="top:${a.top}%">${esc(a.text)}${a.sub?`<small>${esc(a.sub)}</small>`:''}</div>`).join('') : '';
  return `<div class="spine-glow"></div>${spineSVG()}${labels}<div class="markers" id="markers"></div><div class="crossbanner" id="crossbanner"></div>`;
}

function startBG(){
  const cv=$('#bg'); if(!cv) return;
  const ctx=cv.getContext('2d');
  let w,h,parts,dpr=Math.min(2, devicePixelRatio||1);
  function resize(){
    w=cv.width=innerWidth*dpr; h=cv.height=innerHeight*dpr;
    const n=Math.min(110, Math.round(innerWidth/14));
    parts=Array.from({length:n}, ()=>({
      x:Math.random()*w, y:Math.random()*h, r:(Math.random()*1.6+.4)*dpr,
      v:(Math.random()*.35+.05)*dpr, a:Math.random()*6.28,
      c:Math.random()<.12?'#ff2d95':Math.random()<.28?'#3ee7ff':'#d7ecff'
    }));
  }
  resize(); addEventListener('resize', resize);
  (function frame(){
    ctx.clearRect(0,0,w,h);
    for(const p of parts){
      p.y-=p.v; p.a+=.01; if(p.y<0) p.y=h;
      ctx.globalAlpha=.25+.45*Math.abs(Math.sin(p.a));
      ctx.fillStyle=p.c; ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,6.3); ctx.fill();
    }
    requestAnimationFrame(frame);
  })();
}
const FX=(()=>{
  let P=[], run=false, ctx=null, cv=null;
  function burst(n,x,y,colors){
    cv=$('#fx'); if(!cv) return;
    if(!run){ cv.width=innerWidth; cv.height=innerHeight; }
    ctx=cv.getContext('2d');
    const cols=(colors&&colors.length)?colors:['#3ee7ff','#ff2d95','#ffb020','#c6ff4a','#fff','#d07bff'];
    for(let i=0;i<n;i++){
      const a=Math.random()*6.283, sp=1.2+Math.random()*5.5;
      P.push({x:x*cv.width,y:y*cv.height,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-2.2,r:1.5+Math.random()*2.8,c:cols[i%cols.length],l:0,L:55+Math.random()*40});
    }
    if(!run){ run=true; requestAnimationFrame(tick); }
  }
  function tick(){
    if(!ctx||!cv){ run=false; return; }
    ctx.clearRect(0,0,cv.width,cv.height);
    P=P.filter(p=>p.l<=p.L);
    for(const p of P){
      p.l++; p.vy+=.045; p.x+=p.vx; p.y+=p.vy;
      ctx.globalAlpha=Math.max(0,1-p.l/p.L); ctx.fillStyle=p.c;
      ctx.fillRect(p.x,p.y,p.r,p.r*1.5);
    }
    if(P.length) requestAnimationFrame(tick);
    else { run=false; ctx.clearRect(0,0,cv.width,cv.height); }
  }
  return {burst};
})();
function burst(n,x,y,colors){ FX.burst(n,x,y,colors); }

let QUESTIONS = [];
function validateQuestions(data){
  if(!Array.isArray(data) || data.length!==20) throw new Error('count');
  data.forEach(q=>{
    if(typeof q.question!=='string' || !Array.isArray(q.options) || q.options.length!==4) throw new Error('shape');
    if(q.correct_index<0 || q.correct_index>3) throw new Error('idx');
    if(q.options[q.correct_index]!==q.correct) throw new Error('mismatch '+q.id);
  });
  return data;
}

function toast(text){
  const d=document.createElement('div'); d.className='toast'; d.textContent=text;
  document.body.appendChild(d); setTimeout(()=>d.remove(), 3800);
}
function confirmModal(title, text, okLabel, onOk){
  const m=document.createElement('div'); m.className='modal';
  m.innerHTML=`<div class="box panel"><h3>${esc(title)}</h3><p>${esc(text)}</p>
    <div class="row"><button class="btn-go" style="width:auto;padding:0 1.1rem;min-height:46px;font-size:1rem" data-ok>${esc(okLabel)}</button>
    <button class="btn-line" data-no>ביטול</button></div></div>`;
  document.body.appendChild(m);
  m.querySelector('[data-ok]').onclick=()=>{ m.remove(); onOk(); };
  m.querySelector('[data-no]').onclick=()=>m.remove();
  m.onclick=e=>{ if(e.target===m) m.remove(); };
}

/* ===================== HOST ===================== */
function Host(){
  Sound.setRole('host');
  const H={
    pin:null, peer:null, players:new Map(), teams:new Map(), teamOrder:[],
    phase:'boot', qi:-1, qStart:0, qEnd:0, cdEnd:0, timer:null, raf:0,
    net:'connecting', lastPct:null, scoredQi:-1, seq:1, revealPlayed:false, animating:false, restored:false, cele:[]
  };
  window.__host=H;
  const app=$('#app');

  function teams(){ return H.teamOrder.map(id=>H.teams.get(id)).filter(Boolean); }
  function ranked(){
    return teams().slice().sort((a,b)=> (b.score-a.score) || (a.scoreTime-b.scoreTime) || a.name.localeCompare(b.name,'he'));
  }
  function view(p){
    const t=H.teams.get(p.teamId);
    const r=ranked();
    const rank=t ? Math.max(1, r.findIndex(x=>x.id===t.id)+1) : 1;
    const score=t?t.score:0;
    return {
      score:p.score|0, streak:p.streak|0,
      teamName:t?t.name:'', color:t?t.color:'#22E7FF', icon:t?t.icon:'needle',
      teamScore:score|0, progress:Math.min(1, score/TRACK_MAX),
      rank, of:Math.max(1, r.length)
    };
  }
  function teamFor(raw){
    const name=clean(raw, 18), key=norm(name);
    if(key.length<2) return {error:'כתבו שם צוות (לפחות 2 אותיות)'};
    for(const t of H.teams.values()) if(norm(t.name)===key) return {team:t};
    if(H.teams.size>=MAX_TEAMS) return {error:'אפשר עד 8 צוותים. הצטרפו לצוות קיים.'};
    const preset=PRESETS.find(p=>p.keys.includes(key));
    const used=new Set([...H.teams.values()].map(t=>t.color));
    let color, ic, display;
    if(preset){ color=preset.color; ic=preset.icon; display=preset.name; }
    else { const slot=PALETTE.find(c=>!used.has(c.color))||PALETTE[H.teams.size%PALETTE.length]; color=slot.color; ic=slot.icon; display=name; }
    const t={id:'t'+H.seq++, name:display, color, icon:ic, score:0, prevScore:0, correctQs:0, scoreTime:0, lastGain:0, lastSpeed:0, hitMid:false, hitFin:false, memberIds:[]};
    H.teams.set(t.id, t); H.teamOrder.push(t.id);
    return {team:t};
  }
  function save(){
    try{
      const data={
        ts:Date.now(), pin:H.pin, phase:H.phase, qi:H.qi, qStart:H.qStart, qEnd:H.qEnd, cdEnd:H.cdEnd,
        lastPct:H.lastPct, scoredQi:H.scoredQi, seq:H.seq, teamOrder:H.teamOrder,
        teams:[...H.teams.values()],
        players:[...H.players.values()].map(p=>{ const {conn,connected,seen,...rest}=p; return rest; })
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    }catch(e){}
  }
  function clearSave(){ localStorage.removeItem(SAVE_KEY); }
  function load(){
    try{
      const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');
      if(s && Date.now()-s.ts<3*3600e3 && s.pin) return s;
    }catch(e){}
    return null;
  }
  function joinLink(){ const u=dirURL(); u.searchParams.set('join', H.pin); return u.href; }
  function playLink(){ const u=dirURL(); u.searchParams.set('play','1'); return u.href; }

  function send(p, m){ if(p.conn && p.conn.open){ try{ p.conn.send(m); }catch(e){} } }
  function broadcast(fn){ for(const p of H.players.values()) if(p.connected) send(p, typeof fn==='function'?fn(p):fn); }
  function lobbyMsg(p){
    const t=H.teams.get(p.teamId);
    const names=t ? t.memberIds.map(id=>H.players.get(id)?.name).filter(Boolean) : [];
    return {t:'lobby', names, ...view(p)};
  }
  function questionMsg(p){
    const Q=QUESTIONS[H.qi];
    const a=p.answers[H.qi];
    return {t:'question', qi:H.qi, total:QUESTIONS.length, q:Q.question, o:Q.options.slice(), level:Q.level,
      endsIn:Math.max(0, H.qEnd-Date.now()), dur:Q_MS, answered:a?a.a:null, ...view(p)};
  }
  function finalMsg(p){
    const correct=Object.entries(p.answers).filter(([k,a])=>QUESTIONS[k] && a.a===QUESTIONS[k].correct_index).length;
    const v=view(p);
    return {t:'final', ...v, correct, total:QUESTIONS.length, reached:v.progress>=1};
  }
  function sync(p){
    if(H.phase==='lobby'||H.phase==='boot') send(p, lobbyMsg(p));
    else if(H.phase==='countdown') send(p, {t:'countdown', endsIn:Math.max(0, H.cdEnd-Date.now()), ...view(p)});
    else if(H.phase==='question') send(p, questionMsg(p));
    else if(H.phase==='reveal'){
      const Q=QUESTIONS[H.qi];
      send(p, p.lastReveal || {t:'reveal', qi:H.qi, total:QUESTIONS.length, correct:false, choice:-1, speed:0, sb:0, gain:0, streak:p.streak|0, late:true, cText:Q.options[Q.correct_index], correctIndex:Q.correct_index, pct:H.lastPct, ...view(p)});
    }
    else if(H.phase==='end') send(p, finalMsg(p));
  }

  const newPin=()=>String(1000+Math.floor(Math.random()*9000));
  function openPeer(pin, attempt=0){
    H.pin=pin; H.net='connecting'; document.body.dataset.pin=pin; updateNet();
    const peer=new Peer(ID_PREFIX+pin, peerOpts()); H.peer=peer;
    peer.on('open', ()=>{ H.net='ok'; updateNet(); if(H.phase==='boot'){ H.phase='lobby'; render(); } });
    peer.on('connection', onConn);
    peer.on('disconnected', ()=>{ H.net='bad'; updateNet(); setTimeout(()=>{ if(!peer.destroyed && peer.disconnected) try{ peer.reconnect(); }catch(e){} }, 1500); });
    peer.on('error', e=>{
      console.warn('host peer', e.type);
      if(e.type==='unavailable-id'){
        peer.destroy();
        if(H.restored && attempt<8) setTimeout(()=>openPeer(pin, attempt+1), 2000);
        else { H.restored=false; openPeer(newPin()); }
        return;
      }
      if(['network','server-error','socket-error','socket-closed'].includes(e.type)){
        H.net='bad'; updateNet();
        setTimeout(()=>{ if(!peer.destroyed && peer.disconnected) try{ peer.reconnect(); }catch(_){} }, 2500);
      }
    });
  }
  function onConn(conn){
    conn.on('data', m=>onMsg(conn, m));
    conn.on('close', ()=>drop(conn));
    conn.on('error', ()=>drop(conn));
  }
  function drop(conn){
    const p=conn._player;
    if(p && p.conn===conn){ p.connected=false; refresh(); }
  }
  function onMsg(conn, m){
    if(!m || typeof m!=='object') return;
    if(m.t==='ping'){
      try{ conn.send({t:'pong'}); }catch(e){}
      const p=conn._player;
      if(p){ p.seen=Date.now(); if(!p.connected && p.conn===conn){ p.connected=true; refresh(); } }
      return;
    }
    if(m.t==='join'){
      const cid=String(m.cid||'').slice(0, 48);
      if(!cid) return;
      let p=H.players.get(cid);
      if(p){
        if(p.conn && p.conn!==conn) try{ p.conn.close(); }catch(e){}
        p.conn=conn; p.connected=true; p.seen=Date.now(); conn._player=p;
      } else {
        if(H.players.size>=MAX_PLAYERS){ try{ conn.send({t:'error', msg:'החדר מלא'}); }catch(e){} return; }
        const name=clean(m.name, 16);
        if(!name || [...name].length<2){ try{ conn.send({t:'error', msg:'כתבו שם (לפחות 2 אותיות)'}); }catch(e){} return; }
        const got=teamFor(m.team);
        if(got.error){ try{ conn.send({t:'error', msg:got.error}); }catch(e){} return; }
        p={cid, name, teamId:got.team.id, conn, connected:true, seen:Date.now(), score:0, streak:0, answers:{}, scoreAtQ:0, streakAtQ:0, last:null, lastReveal:null};
        conn._player=p; H.players.set(cid, p); got.team.memberIds.push(cid); Sound.dock();
      }
      send(p, {t:'welcome', name:p.name, ...view(p)});
      sync(p); save(); refresh();
      return;
    }
    const p=conn._player; if(!p) return;
    p.seen=Date.now();
    if(m.t==='answer'){
      if(H.phase!=='question' || m.qi!==H.qi || p.answers[H.qi]) return;
      const a=m.a|0; if(a<0 || a>3) return;
      const tms=Math.max(0, Math.min(Date.now()-H.qStart, Q_MS));
      p.answers[H.qi]={a, t:tms};
      send(p, {t:'ack', qi:H.qi, a});
      Sound.lock();
      save(); paintLive();
      const live=[...H.players.values()].filter(x=>x.connected);
      if(live.length && live.every(x=>x.answers[H.qi])){
        clearTimeout(H.timer); H.timer=setTimeout(reveal, 650);
      }
    }
  }
  setInterval(()=>{
    const now=Date.now(); let ch=false;
    for(const p of H.players.values()){
      if(p.connected && now-p.seen>14000){ p.connected=false; ch=true; }
    }
    if(ch) refresh();
  }, 3000);

  function zeroScores(){
    for(const p of H.players.values()){
      p.score=0; p.streak=0; p.answers={}; p.scoreAtQ=0; p.streakAtQ=0; p.last=null; p.lastReveal=null;
    }
    for(const t of H.teams.values()){
      Object.assign(t, {score:0, prevScore:0, correctQs:0, scoreTime:0, lastGain:0, lastSpeed:0, hitMid:false, hitFin:false});
    }
    H.qi=-1; H.lastPct=null; H.scoredQi=-1;
  }
  function startCountdown(){
    if(H.players.size===0) return;
    zeroScores();
    H.phase='countdown'; H.cdEnd=Date.now()+COUNT_MS;
    save(); render();
    broadcast(p=>({t:'countdown', endsIn:COUNT_MS, ...view(p)}));
    H.timer=setTimeout(()=>beginQuestion(0), COUNT_MS);
    tickCountdown();
  }
  function skipCountdown(){
    if(H.phase!=='countdown') return;
    clearTimeout(H.timer); cancelAnimationFrame(H.raf); beginQuestion(0);
  }
  function beginQuestion(i){
    clearTimeout(H.timer); cancelAnimationFrame(H.raf);
    H.qi=i; H.phase='question'; H.revealPlayed=false;
    H.qStart=Date.now(); H.qEnd=H.qStart+Q_MS;
    for(const t of H.teams.values()) t.prevScore=t.score;
    for(const p of H.players.values()){ p.scoreAtQ=p.score; p.streakAtQ=p.streak; }
    save(); render();
    broadcast(p=>questionMsg(p));
    H.timer=setTimeout(()=>reveal(), Q_MS+120);
    tickTimer(); Sound.question();
  }
  function reveal(){
    if(H.phase!=='question') return;
    clearTimeout(H.timer); cancelAnimationFrame(H.raf);
    const Q=QUESTIONS[H.qi];
    const best=new Map();
    let ansN=0, rightN=0;
    for(const p of H.players.values()){
      const a=p.answers[H.qi];
      const choice=a?a.a:-1;
      const correct=!!(a && a.a===Q.correct_index);
      if(a){ ansN++; if(correct) rightN++; }
      let speed=0, sb=0, gain=0;
      if(correct){
        speed=speedFor(a.t);
        const streak=(p.streakAtQ||0)+1;
        sb=streakBonus(streak); gain=BASE+speed+sb; p.streak=streak;
        const prev=best.get(p.teamId);
        if(prev==null || speed>prev) best.set(p.teamId, speed);
      } else p.streak=0;
      p.score=(p.scoreAtQ||0)+gain;
      p.last={correct, choice, speed, sb, gain};
    }
    const now=Date.now();
    for(const t of H.teams.values()){
      const sp=best.has(t.id)?best.get(t.id):null;
      t.justMid=false; t.justFin=false;
      const base=t.prevScore||0;
      if(sp==null){ t.lastGain=0; t.lastSpeed=0; t.score=base; }
      else {
        t.lastSpeed=sp; t.lastGain=BASE+sp; t.score=base+t.lastGain;
        t.correctQs=(t.correctQs||0)+1; t.scoreTime=now;
        if(!t.hitMid && t.score>=TRACK_MAX/2){ t.hitMid=true; t.justMid=true; }
        if(!t.hitFin && t.score>=TRACK_MAX){ t.hitFin=true; t.justFin=true; }
      }
    }
    H.lastPct=ansN?Math.round(100*rightN/ansN):0;
    for(const p of H.players.values()){
      const L=p.last||{correct:false, choice:-1, speed:0, sb:0, gain:0};
      p.lastReveal={t:'reveal', qi:H.qi, total:QUESTIONS.length, correct:L.correct, choice:L.choice, speed:L.speed, sb:L.sb, gain:L.gain, streak:p.streak|0, cText:Q.options[Q.correct_index], correctIndex:Q.correct_index, pct:H.lastPct, ...view(p)};
    }
    H.phase='reveal'; H.revealPlayed=false; H.scoredQi=H.qi;
    save(); render();
    broadcast(p=>p.lastReveal);
    Sound.reveal(rightN>0);
  }
  function nextStep(){
    if(H.phase!=='reveal') return;
    if(H.qi>=QUESTIONS.length-1) return finish();
    beginQuestion(H.qi+1);
  }
  function finish(){
    clearTimeout(H.timer); cancelAnimationFrame(H.raf);
    H.phase='end'; save(); render();
    broadcast(p=>finalMsg(p));
  }
  function resetRace(){
    clearTimeout(H.timer); cancelAnimationFrame(H.raf);
    zeroScores(); H.phase='lobby'; save(); render();
    broadcast(p=>lobbyMsg(p));
  }
  function primary(){
    if(H.phase==='lobby') startCountdown();
    else if(H.phase==='countdown') skipCountdown();
    else if(H.phase==='question') reveal();
    else if(H.phase==='reveal') nextStep();
    else if(H.phase==='end') resetRace();
  }
  function removePlayer(cid){
    const p=H.players.get(cid); if(!p) return;
    send(p, {t:'kicked', msg:'הוסרתם מהמסע על ידי המורה.'});
    try{ p.conn && p.conn.close(); }catch(e){}
    H.players.delete(cid);
    const t=H.teams.get(p.teamId);
    if(t){
      t.memberIds=t.memberIds.filter(id=>id!==cid);
      if(!t.memberIds.length){ H.teams.delete(t.id); H.teamOrder=H.teamOrder.filter(id=>id!==t.id); }
    }
    save(); refresh();
  }
  function manageTeam(id){
    const t=H.teams.get(id); if(!t) return;
    const members=t.memberIds.map(cid=>H.players.get(cid)).filter(Boolean);
    const m=document.createElement('div'); m.className='modal';
    m.innerHTML=`<div class="box panel"><h3>${esc(t.name)}</h3>
      <div>${members.map(p=>`<div class="mem"><span>${esc(p.name)}</span><button class="btn-line" data-cid="${esc(p.cid)}">הסרה</button></div>`).join('') || '<p>אין תלמידים</p>'}</div>
      <div class="row" style="margin-top:.8rem"><button class="btn-line" data-no>סגירה</button></div></div>`;
    document.body.appendChild(m);
    m.querySelector('[data-no]').onclick=()=>m.remove();
    m.onclick=e=>{ if(e.target===m) m.remove(); };
    m.querySelectorAll('[data-cid]').forEach(b=>b.onclick=()=>{
      const cid=b.dataset.cid; const pl=H.players.get(cid);
      m.remove();
      confirmModal('להסיר את '+(pl?pl.name:''),'התלמיד או התלמידה יוצאים מהצוות.', 'הסרה', ()=>removePlayer(cid));
    });
  }

  function tickTimer(){
    cancelAnimationFrame(H.raf);
    let lastSec=-1;
    const loop=()=>{
      if(H.phase!=='question') return;
      const rem=Math.max(0, H.qEnd-Date.now());
      const fill=$('#tfill'), num=$('#tnum'), bar=$('#tbar');
      if(fill) fill.style.transform=`scaleX(${rem/Q_MS})`;
      const sec=Math.ceil(rem/1000);
      Sound.setIntensity(1-rem/Q_MS);
      if(num && sec!==lastSec){ num.textContent=String(sec); if(sec<=5 && sec>0) Sound.tick(); lastSec=sec; }
      if(bar) bar.classList.toggle('low', rem<=5000);
      if(rem>0) H.raf=requestAnimationFrame(loop);
    };
    H.raf=requestAnimationFrame(loop);
  }
  function tickCountdown(){
    cancelAnimationFrame(H.raf);
    let last=-1;
    const loop=()=>{
      if(H.phase!=='countdown') return;
      const rem=Math.max(0, H.cdEnd-Date.now());
      const sec=Math.ceil(rem/1000);
      const el=$('#cdn');
      if(el && sec!==last){ el.textContent=sec>0?String(sec):'יאללה'; if(sec>0) Sound.count(sec); last=sec; }
      if(rem>0) H.raf=requestAnimationFrame(loop);
    };
    H.raf=requestAnimationFrame(loop);
  }

  function freshGame(){
    confirmModal('משחק חדש?','החדר ייסגר, התלמידים ינותקו, והקבוצה הבאה תקבל קוד חדש.','משחק חדש', ()=>{
      broadcast({t:'kicked', msg:'נפתח משחק חדש. סרקו את הקוד מחדש.'});
      clearSave();
      try{ H.peer && H.peer.destroy(); }catch(e){}
      setTimeout(()=>{ location.href=dirURL().pathname+'?host=1'; }, 180);
    });
  }
  function header(){
    const inGame=!['lobby','boot'].includes(H.phase);
    return `<header class="topbar">
      <div class="top-title"><div class="title">מסע לאורך חוט השדרה</div><div class="club">חוג רפואה בכירים · טכנודע</div></div>
      ${inGame?`<span class="chip bonus">${ICONS.bolt} בונוס מהירות פעיל</span><span class="chip">קוד חדר <b class="n">${esc(H.pin||'')}</b></span>`:''}
      <div class="tools">
        <button type="button" class="ibtn" id="mute" title="השתקת כל הצלילים">${Sound.muted?ICONS.mute:ICONS.sound}</button>
        <button type="button" class="btn-replay ${Sound.musicOn?'':'off'}" id="music">מוזיקה</button>
        <input id="mvol" class="mvol" type="range" min="0" max="100" value="${Math.round(Sound.musicVol*100)}" aria-label="עוצמת מוזיקה">
        <button type="button" class="ibtn" id="full" title="מסך מלא">${ICONS.full}</button>
        ${inGame?'<button type="button" class="btn-replay" id="restart">סיבוב חוזר לאותה קבוצה</button>':''}
        <button type="button" class="btn-fresh" id="newgame">משחק חדש</button>
      </div></header>`;
  }
  function statsHTML(){
    const s=H.players.size, t=H.teams.size;
    const ss=s===1?'תלמיד אחד':`<bdi class="n">${s}</bdi> תלמידים`;
    const tt=t===1?'צוות אחד':`<bdi class="n">${t}</bdi> צוותים`;
    return `<span class="live-dot"></span> מתחברים עכשיו · ${ss} · ${tt}`;
  }
  function teamCards(){
    const list=teams();
    if(!list.length) return `<div class="tcard wait wide">מחכים לצוות הראשון…</div>`;
    const cards=list.map(t=>{
      const n=t.memberIds.length;
      const dots=Array.from({length:Math.min(6,n)}, ()=>'<i></i>').join('');
      return `<article class="tcard" data-team="${esc(t.id)}" style="--c:${t.color};background:linear-gradient(180deg, ${t.color}38, rgba(4,10,24,.72));box-shadow:0 0 18px ${t.color}66, inset 0 0 16px ${t.color}22">
        <div class="tcard-top"><div><div class="tname">${esc(t.name)}</div><div class="tmeta">${readyLine(n)}</div></div>
        <div class="tic">${icon(t.icon)}</div></div>
        <div class="tdots">${dots}</div>
        <button class="tmanage" data-manage="${esc(t.id)}">ניהול</button>
      </article>`;
    }).join('');
    const wait=list.length<MAX_TEAMS?`<div class="tcard wait">מחכים לצוות נוסף…</div>`:'';
    return cards+wait;
  }
  function paintTeams(){
    const box=$('#teams'); if(!box) return;
    box.innerHTML=teamCards();
    const st=$('#stats'); if(st) st.innerHTML=statsHTML();
    const act=$('#act'); if(act){
      act.disabled=H.players.size===0;
      act.innerHTML=H.players.size?`<span>התחילו את המסע</span>${ICONS.play}`:`<span>מחכים לתלמידים</span>`;
    }
    $$('[data-manage]', box).forEach(b=>b.onclick=()=>manageTeam(b.dataset.manage));
  }
  function positionMarkers(usePrev, instant){
    const box=$('#markers'); if(!box) return;
    const list=ranked();
    const have=new Set();
    list.forEach((t, rank)=>{
      have.add(t.id);
      let el=box.querySelector(`[data-id="${t.id}"]`);
      if(!el){
        el=document.createElement('div');
        el.className='mk notrans';
        el.dataset.id=t.id;
        el.innerHTML=`<div class="mk-stem"></div><div class="mk-dot"></div><div class="mk-card"><span class="mk-rank"></span><span class="mk-name"></span><span class="mk-pts n"></span></div><div class="mk-pop"></div>`;
        box.appendChild(el);
      }
      if(instant) el.classList.add('notrans'); else el.classList.remove('notrans');
      const side=(H.teamOrder.indexOf(t.id)%2===0)?'l':'r';
      el.classList.toggle('l', side==='l'); el.classList.toggle('r', side==='r');
      el.style.setProperty('--c', t.color);
      const score=usePrev ? (t.prevScore||0) : t.score;
      el.dataset.y=String(yPct(score));
      el.querySelector('.mk-rank').textContent=String(rank+1);
      el.querySelector('.mk-name').textContent=t.name;
      el.querySelector('.mk-pts').textContent=fmt(t.score);
    });
    [...box.querySelectorAll('.mk')].forEach(el=>{ if(!have.has(el.dataset.id)) el.remove(); });
    applyShifts();
  }
  function applyShifts(){
    const box=$('#markers'); if(!box) return;
    const h=box.clientHeight||1;
    const mks=[...box.querySelectorAll('.mk')];
    for(const side of ['l','r']){
      const arr=mks.filter(el=>el.classList.contains(side)).sort((a,b)=>parseFloat(a.dataset.y)-parseFloat(b.dataset.y));
      const ys=arr.map(el=>parseFloat(el.dataset.y));
      const shift=ys.map(()=>0);
      for(let i=1;i<arr.length;i++){
        const prev=ys[i-1]+shift[i-1];
        if(ys[i]+shift[i] < prev+8.5) shift[i]=prev+8.5-ys[i];
      }
      if(arr.length){
        const last=ys[ys.length-1]+shift[shift.length-1];
        if(last>92){ const extra=last-92; for(let i=0;i<shift.length;i++) shift[i]-=extra; }
      }
      arr.forEach((el,i)=>{
        el.style.top=ys[i]+'%';
        const px=shift[i]/100*h;
        el.querySelector('.mk-card').style.transform=`translateY(calc(-50% + ${px}px))`;
        el.querySelector('.mk-pop').style.marginTop=px+'px';
      });
    }
  }
  function playRevealAnim(){
    if(H.revealPlayed) return;
    H.revealPlayed=true; H.animating=true;
    positionMarkers(false, false);
    const box=$('#markers');
    ranked().forEach(t=>{
      const el=box&&box.querySelector(`[data-id="${t.id}"]`); if(!el) return;
      const pop=el.querySelector('.mk-pop');
      if(t.lastSpeed>0) pop.textContent='בונוס מהירות: '+t.lastSpeed;
      else if(t.lastGain>0) pop.textContent='ניקוד: '+t.lastGain;
      else pop.textContent='';
      if(t.lastGain>0){ pop.classList.remove('show'); void pop.offsetWidth; pop.classList.add('show'); }
    });
    const fin=teams().find(t=>t.justFin);
    const mid=teams().find(t=>t.justMid);
    teams().forEach(t=>{ t.justFin=false; t.justMid=false; });
    if(fin){ showCross('קו הסיום: החלל התת־עכבישי'); Sound.checkpoint(); }
    else if(mid){ showCross('תחנת ביניים: החלל האפידורלי'); Sound.checkpoint(); }
    if(teams().some(t=>t.lastGain>0)) Sound.whoosh();
    setTimeout(()=>{ H.animating=false; }, 1200);
  }
  function showCross(text){
    const el=$('#crossbanner'); if(!el) return;
    el.textContent=text; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  }
  function paintLive(){
    const el=$('#answered'); if(!el) return;
    const pool=[...H.players.values()].filter(p=>p.connected || (H.qi>=0 && p.answers[H.qi]));
    const n=pool.filter(p=>p.answers[H.qi]).length;
    el.innerHTML=`ענו <bdi class="n">${n}</bdi> מתוך <bdi class="n">${pool.length}</bdi>`;
  }
  function lbHTML(){
    const rows=ranked().map((t,i)=>`<div class="lb-row" style="--c:${t.color}">
      <div class="lb-main"><b class="lb-score n">${fmt(t.score)}</b><span class="lb-name">${esc(t.name)}</span><span class="lb-rank">${i+1}</span></div>
      <div class="lb-sub"><bdi class="n">${t.correctQs||0}</bdi> שאלות</div></div>`).join('');
    const pct=H.lastPct==null?'—':H.lastPct+'%';
    return `<div class="lb-h">טבלת המובילים</div><div class="lb-list">${rows||'<div class="tmeta">הצוותים יופיעו כאן</div>'}</div>
      <div class="pctbox"><div class="pct-label">הצלחה בשאלה הקודמת</div>
      <div class="pct-row"><div class="pct-bar"><i id="pctfill" style="width:0"></i></div><b class="n" id="pct">${pct}</b></div></div>`;
  }
  function qPanel(isReveal){
    const Q=QUESTIONS[H.qi];
    const counts=[0,0,0,0]; let answered=0;
    if(isReveal){
      for(const p of H.players.values()){ const a=p.answers[H.qi]; if(a){ counts[a.a]++; answered++; } }
    }
    const longest=Math.max(...Q.options.map(o=>o.length));
    const opts=Q.options.map((o,i)=>{
      const slot=SLOT[i];
      const cls='opt'+(isReveal?(i===Q.correct_index?' right':' wrong'):'')+(o.length>34?' long':'');
      return `<div class="${cls}" style="--c:${slot.color};animation-delay:${i*0.05}s">
        <span class="otxt">${esc(o)}</span><span class="oico">${icon(slot.icon)}</span>
        ${isReveal?`<span class="ocount n">${counts[i]}</span>`:''}</div>`;
    }).join('');
    const label=isReveal?(H.qi>=QUESTIONS.length-1?'סיום המסע':'השאלה הבאה'):'חשיפת התשובה';
    const btn=isReveal?'btn-go':'btn-line';
    return `<div class="qhead"><div class="qcount">שאלה <b class="n">${H.qi+1}</b> מתוך <bdi class="n">${QUESTIONS.length}</bdi></div>
      <span class="lvl ${lvlClass(Q.level)}">${esc(Q.level||'')}</span></div>
      <div class="tbar" id="tbar"><i id="tfill"></i><div class="tnum" id="tnum">${isReveal?'':String(Math.ceil(Math.max(0,H.qEnd-Date.now())/1000))}</div></div>
      <div class="qtext${Q.question.length>68?' long':''}" id="qtext">${esc(Q.question)}</div>
      <div class="opts">${opts}</div>
      <div class="qfoot"><span>${ICONS.bolt} מהר = יותר נקודות</span><span class="muted" id="answered"></span></div>
      <button id="act" class="${btn} wide">${label}</button>`;
  }

  function clearCele(){ (H.cele||[]).forEach(clearTimeout); H.cele=[]; }
  function stepHTML(t, place){
    const medal=place===1?'זהב':place===2?'כסף':'ארד';
    const body=t?`<div class="riser">${place===1?CROWN:''}<div class="medal m${place}">${medal}</div><div class="pname"${place===1?' id="winner"':''}>${esc(t.name)}</div><div class="pscore n">${fmt(t.score)}</div></div>`:'<div class="riser"></div>';
    return `<div class="pstep p${place}" id="place-${place}">${body}<div class="block"><span>${place}</span></div></div>`;
  }
  function runCele(){
    clearCele();
    const r=ranked();
    const steps=[[3,r[2]],[2,r[1]],[1,r[0]]].filter(([,t])=>t);
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rise=(place,t)=>{
      document.getElementById('place-'+place)?.classList.add('on');
      if(place===1){
        $('#spot')?.classList.add('on');
        Sound.triumph();
        burst(110,.58,.4,[t.color,'#ffd76a','#fff']);
        H.cele.push(setTimeout(()=>burst(60,.46,.28,[t.color,'#fff']),420));
        H.cele.push(setTimeout(()=>burst(60,.72,.3,['#ffd76a',t.color]),820));
      } else burst(32, place===2?.38:.74, .52, [t.color,'#fff']);
    };
    if(reduce){ steps.forEach(([p,t])=>{ Sound.drum(p); rise(p,t); }); return; }
    steps.forEach(([p,t],i)=>{
      const at=450+i*1700;
      H.cele.push(setTimeout(()=>Sound.drum(p), at));
      H.cele.push(setTimeout(()=>rise(p,t), at+620));
    });
  }
  function render(){
    cancelAnimationFrame(H.raf);
    clearCele();
    Sound.scene(H.phase);
    document.body.dataset.phase=H.phase;
    document.body.dataset.pin=H.pin||'';
    document.body.dataset.qi=String(H.qi);
    if(H.phase==='boot'){
      app.innerHTML=`<div class="stage-wrap"><div class="stage boot"><div class="spine-col">${spineInner(false)}</div>
        <div class="net" id="net"><i></i><span></span></div><div>מתחברים לבקרה…</div></div></div>`;
      updateNet(); return;
    }
    if(H.phase==='lobby'){
      const url=joinLink();
      app.innerHTML=`<div class="stage-wrap"><div class="stage">${header()}<div class="lobby">
        <div class="spine-col"><div class="spine-wrap">${spineInner(false)}</div></div>
        <div class="lobby-main">
          <div class="kicker"><i></i><span>מרוץ ידע חי · חוג רפואה בכירים</span><i></i></div>
          <h1 class="hero"><span>מסע לאורך</span><span class="b">חוט השדרה</span></h1>
          <p class="sub">הנושא: הרדמה אפידורלית וניקור מותני</p>
          <div class="stats" id="stats"></div>
          <div class="teamgrid" id="teams"></div>
          <div class="rules">
            <div class="rule panel">${ICONS.needle}<span>תשובה נכונה <b>מקדמת את המחט</b></span></div>
            <div class="rule panel">${ICONS.bolt}<span>מהר יותר = <b>בונוס מהירות</b></span></div>
            <div class="rule panel">${ICONS.clock}<span><b>20 שניות</b> לכל שאלה</span></div>
          </div>
        </div>
        <aside class="qrpanel panel">
          <div class="net" id="net"><i></i><span></span></div>
          <h2>הצטרפו מהטלפון</h2>
          <p class="hint">סרקו את הקוד והזינו את שם הצוות</p>
          <div class="qrbox"><img id="qr" alt="קוד QR להצטרפות"></div>
          <p class="hint">או היכנסו לכתובת והקלידו את קוד החדר</p>
          <div class="digits">${[...H.pin].map(d=>`<b>${d}</b>`).join('')}</div>
          <div class="joinurl">${esc(playLink().replace(/^https?:\/\//,''))}</div>
          <button id="act" class="btn-go" ${H.players.size?'':'disabled'}></button>
        </aside>
      </div></div></div>`;
      try{ const q=qrcode(0,'M'); q.addData(url); q.make(); $('#qr').src=q.createDataURL(6,0); }catch(e){ console.error(e); }
      paintTeams(); updateNet(); bind(); return;
    }
    if(H.phase==='countdown'){
      app.innerHTML=`<div class="stage-wrap"><div class="stage">${header()}
        <div class="cd"><div class="lbl">יוצאים למסע</div><div class="big n" id="cdn">3</div>
        <p class="sub">${H.players.size} תלמידים על המסך</p>
        <button id="act" class="btn-line">דילוג</button></div></div></div>`;
      bind(); tickCountdown(); return;
    }
    if(H.phase==='question' || H.phase==='reveal'){
      const isReveal=H.phase==='reveal';
      app.innerHTML=`<div class="stage-wrap"><div class="stage">${header()}
        <div class="game">
          <aside class="lb panel">${lbHTML()}</aside>
          <div class="spine-col"><div class="spine-wrap">${spineInner(true)}</div></div>
          <aside class="qpanel panel">${qPanel(isReveal)}</aside>
        </div></div></div>`;
      paintLive(); bind();
      const fill=$('#pctfill'); if(fill) requestAnimationFrame(()=>{ fill.style.width=(H.lastPct||0)+'%'; });
      if(isReveal){
        positionMarkers(true, true);
        requestAnimationFrame(()=>{
          $$('#markers .mk').forEach(el=>el.classList.remove('notrans'));
          requestAnimationFrame(playRevealAnim);
        });
      } else {
        positionMarkers(false, true);
        requestAnimationFrame(()=>$$('#markers .mk').forEach(el=>el.classList.remove('notrans')));
        tickTimer();
      }
      return;
    }
    if(H.phase==='end'){
      const r=ranked();
      const top=r[0];
      const reached=top && top.score>=TRACK_MAX;
      const rest=r.slice(3).map((t,i)=>`<span style="border-color:${t.color}">${i+4}. ${esc(t.name)} · <bdi class="n">${fmt(t.score)}</bdi></span>`).join('');
      app.innerHTML=`<div class="stage-wrap"><div class="stage end">${header()}
        <div class="win-grid">
          <div class="spine-col"><div class="spine-wrap">${spineInner(true)}</div></div>
          <div class="win-copy">
            <div class="win-k">קו הסיום</div>
            <div class="win-h">הפודיום</div>
            <p class="win-sub">${reached?'הגיעו לחלל התת־עכבישי':'הניקוד הגבוה ביותר במסע'}</p>
            <div class="cele">
              <div class="spot" id="spot"></div>
              <div class="podium3d">${stepHTML(r[1],2)}${stepHTML(r[0],1)}${stepHTML(r[2],3)}</div>
            </div>
            <div class="rest">${rest}</div>
            <button type="button" id="replay" class="btn-replay big">סיבוב חוזר לאותה קבוצה</button>
          </div>
        </div></div></div>`;
      positionMarkers(false, true);
      bind();
      runCele();
      return;
    }
  }
  function refresh(){
    if(H.phase==='lobby') paintTeams();
    else if(H.phase==='question'){ paintLive(); if(!H.animating) positionMarkers(false, true); }
    else if(H.phase==='reveal' && !H.animating && H.revealPlayed) positionMarkers(false, true);
  }
  function updateNet(){
    const n=$('#net'); if(!n) return;
    n.className='net '+(H.net==='ok'?'ok':H.net==='bad'?'bad':'');
    n.querySelector('span').textContent=H.net==='ok'?'החדר מחובר':H.net==='bad'?'הקשר נותק, מתחברים מחדש…':'מתחברים…';
  }
  function bind(){
    const act=$('#act'); if(act) act.onclick=primary;
    const mu=$('#mute'); if(mu) mu.onclick=()=>{ Sound.toggle(); mu.innerHTML=Sound.muted?ICONS.mute:ICONS.sound; };
    const music=$('#music'); if(music) music.onclick=()=>{ const on=Sound.toggleMusic(); music.classList.toggle('off', !on); };
    const vol=$('#mvol'); if(vol) vol.oninput=()=>Sound.setMusicVol(Number(vol.value)/100);
    const fu=$('#full'); if(fu) fu.onclick=()=>{ if(!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(()=>{}); else document.exitFullscreen?.(); };
    const again=()=>confirmModal('סיבוב חוזר לאותה קבוצה?','הניקוד יימחק. הצוותים וקוד החדר נשארים.', 'סיבוב חוזר', resetRace);
    const rs=$('#restart'); if(rs) rs.onclick=again;
    const rp=$('#replay'); if(rp) rp.onclick=again;
    const ng=$('#newgame'); if(ng) ng.onclick=freshGame;
    $$('[data-manage]').forEach(b=>b.onclick=()=>manageTeam(b.dataset.manage));
  }
  addEventListener('keydown', e=>{
    if(e.target.closest && e.target.closest('input,textarea,button')) return;
    if($('.modal')){ if(e.key==='Escape') $('.modal').remove(); return; }
    if(e.key===' '||e.key==='Enter'){ e.preventDefault(); primary(); }
  });
  addEventListener('resize', ()=>{ if(!H.animating) applyShifts(); });

  const saved=load();
  if(saved){
    H.restored=true; H.pin=saved.pin; H.qi=saved.qi; H.phase=saved.phase==='boot'?'lobby':saved.phase;
    H.qStart=saved.qStart||0; H.qEnd=saved.qEnd||0; H.cdEnd=saved.cdEnd||0;
    H.lastPct=saved.lastPct; H.scoredQi=saved.scoredQi; H.seq=saved.seq||1; H.teamOrder=saved.teamOrder||[];
    for(const t of saved.teams||[]) H.teams.set(t.id, t);
    for(const p of saved.players||[]) H.players.set(p.cid, {...p, conn:null, connected:false, seen:0, answers:p.answers||{}});
    if(H.phase==='reveal') H.revealPlayed=true;
    render();
    if(H.phase==='question'){
      const rem=H.qEnd-Date.now();
      if(rem<=0) reveal();
      else { H.timer=setTimeout(()=>reveal(), rem+80); tickTimer(); }
    } else if(H.phase==='countdown'){
      const rem=H.cdEnd-Date.now();
      if(rem<=0) beginQuestion(0);
      else { H.timer=setTimeout(()=>beginQuestion(0), rem); tickCountdown(); }
    }
    openPeer(saved.pin);
    setTimeout(()=>toast('המסך שוחזר. התלמידים מתחברים מחדש.'), 400);
  } else {
    H.phase='boot'; render(); openPeer(newPin());
  }
  window.__hostApi={primary, reveal, resetRace, startCountdown};
}

/* ===================== PLAYER ===================== */
function Player(){
  Sound.setRole('player');
  const app=$('#app');
  const pinFromLink=(params.get('join')||'').replace(/\D/g,'').slice(0,4);
  const P={pin:pinFromLink, cid:null, name:'', team:'', peer:null, conn:null, everJoined:false, kicked:false, retryT:null, retries:0, lastPong:0, qi:-1, raf:0, gen:0};
  window.__player=P;
  const key=k=>`sr-${k}-${P.pin}`;
  function screenOf(name){ document.body.dataset.screen=name; document.body.dataset.phase='player'; }
  function stopTimer(){ P.gen++; cancelAnimationFrame(P.raf); }
  function shell(html){ stopTimer(); app.innerHTML=`<div class="phone">${html}</div>`; }

  function getCid(){
    let c=localStorage.getItem(key('cid'));
    if(!c){ c=(crypto.randomUUID?crypto.randomUUID():String(Math.random()).slice(2)+Date.now()); localStorage.setItem(key('cid'), c); }
    return c;
  }
  function showJoin(err=''){
    screenOf('join');
    const savedName=P.pin? (localStorage.getItem(key('name'))||'') : '';
    const savedTeam=P.pin? (localStorage.getItem(key('team'))||'') : '';
    const needPin=P.pin.length!==4;
    shell(`<div class="mini-spine">${spineInner(false)}</div>
      <h1><span>מסע לאורך</span><span>חוט השדרה</span></h1>
      <p class="lead">חוג רפואה בכירים · טכנודע</p>
      <form id="jf" autocomplete="off">
        ${needPin?`<div class="field"><label for="pin">קוד החדר</label><input class="pin" id="pin" inputmode="numeric" maxlength="4" placeholder="0000" value="${esc(P.pin)}"></div>`:`<div class="pinchip">קוד חדר <b class="n">${esc(P.pin)}</b></div>`}
        <div class="field"><label for="nm">שם התלמיד או התלמידה</label><input id="nm" maxlength="16" placeholder="השם שיופיע למורה" value="${esc(savedName)}" enterkeyhint="next"></div>
        <div class="field"><label for="team">שם הצוות</label><input id="team" maxlength="18" placeholder="למשל: זנב הסוס" value="${esc(savedTeam)}" enterkeyhint="go"></div>
        <div class="chips">${PRESETS.map(p=>`<button type="button" style="--c:${p.color}" data-team="${esc(p.name)}">${esc(p.name)}</button>`).join('')}</div>
        <div class="err" id="err">${esc(err)}</div>
        <button class="btn-go" id="go" type="submit">הצטרפות למסע</button>
      </form>
      <p class="hostlink"><a href="?host=1" style="color:inherit">זה המסך של המורה</a></p>
      <div class="pfoot">טכנודע · חוג רפואה בכירים</div>`);
    const team=$('#team');
    const paint=()=>{ $$('.chips button').forEach(b=>b.classList.toggle('on', b.dataset.team===team.value.trim())); };
    $$('.chips button').forEach(b=>b.onclick=()=>{ team.value=b.dataset.team; paint(); });
    paint();
    $('#jf').onsubmit=e=>{
      e.preventDefault();
      const pin=needPin?($('#pin').value||'').replace(/\D/g,''):P.pin;
      const name=$('#nm').value.replace(/\s+/g,' ').trim();
      const tn=team.value.replace(/\s+/g,' ').trim();
      if(pin.length!==4) return $('#err').textContent='קוד החדר הוא 4 ספרות';
      if([...name].length<2) return $('#err').textContent='כתבו שם (לפחות 2 אותיות)';
      if([...tn].length<2) return $('#err').textContent='כתבו שם צוות (לפחות 2 אותיות)';
      P.pin=pin; P.name=name; P.team=tn;
      localStorage.setItem(key('name'), name);
      localStorage.setItem(key('team'), tn);
      P.cid=getCid();
      $('#go').disabled=true; $('#go').textContent='מתחברים…';
      connect();
    };
  }
  function banner(on){
    let b=$('.banner');
    if(on){ if(!b){ b=document.createElement('div'); b.className='toast banner'; b.textContent='הקשר נותק. מתחברים מחדש…'; document.body.appendChild(b); } }
    else b&&b.remove();
  }
  function cleanup(){
    const c=P.conn, pe=P.peer; P.conn=null; P.peer=null;
    try{ c&&c.close(); }catch(e){}
    try{ pe&&pe.destroy(); }catch(e){}
  }
  function connect(){
    clearTimeout(P.retryT); cleanup();
    const peer=new Peer(peerOpts()); P.peer=peer; let opened=false;
    const live=()=>P.peer===peer;
    const to=setTimeout(()=>{ if(!opened && live()) lost('timeout'); }, 12000);
    peer.on('open', ()=>{
      if(!live()) return;
      const conn=peer.connect(ID_PREFIX+P.pin, {reliable:true, serialization:'json'});
      P.conn=conn;
      conn.on('open', ()=>{ opened=true; clearTimeout(to); P.lastPong=Date.now(); conn.send({t:'join', cid:P.cid, name:P.name, team:P.team}); });
      conn.on('data', m=>{ if(P.conn===conn) onData(m); });
      conn.on('close', ()=>{ if(P.conn===conn) lost('close'); });
      conn.on('error', ()=>{ if(P.conn===conn) lost('error'); });
    });
    peer.on('error', e=>{
      if(!live()) return;
      if(e.type==='peer-unavailable' && !P.everJoined){ clearTimeout(to); cleanup(); showJoin('לא נמצא חדר פעיל עם הקוד הזה. בדקו את הקוד.'); return; }
      lost(e.type);
    });
    peer.on('disconnected', ()=>{ if(!live()) return; if(!P.conn || !P.conn.open) lost('disc'); });
  }
  function lost(why){
    if(P.kicked) return;
    if(!P.everJoined && (why==='timeout'||why==='server-error'||why==='network')){ cleanup(); showJoin('החיבור נכשל. בדקו שיש אינטרנט ונסו שוב.'); return; }
    if(P.retryT) return;
    banner(true);
    const wait=Math.min(5000, 700*Math.pow(1.5, P.retries++));
    P.retryT=setTimeout(()=>{ P.retryT=null; connect(); }, wait);
  }
  setInterval(()=>{
    if(P.conn && P.conn.open){ try{ P.conn.send({t:'ping'}); }catch(e){} if(Date.now()-P.lastPong>13000) lost('stale'); }
  }, 4000);
  document.addEventListener('visibilitychange', ()=>{
    if(document.visibilityState==='visible' && P.everJoined && !(P.conn&&P.conn.open)){ clearTimeout(P.retryT); P.retryT=null; connect(); }
  });

  function onData(m){
    if(!m || typeof m!=='object') return;
    P.lastPong=Date.now();
    if(m.t==='pong') return;
    if(m.t!=='error' && m.t!=='kicked'){ banner(false); P.retries=0; }
    if(m.teamName){ P.teamName=m.teamName; P.color=m.color; P.icon=m.icon; P.score=m.score|0; P.streak=m.streak|0; P.teamScore=m.teamScore|0; P.progress=m.progress||0; P.rank=m.rank||1; P.of=m.of||1; }
    switch(m.t){
      case 'welcome':
        P.everJoined=true; P.name=m.name||P.name;
        localStorage.setItem(key('joined'),'1');
        localStorage.setItem(key('cid'), P.cid);
        break;
      case 'error': showJoin(m.msg||'שגיאה'); break;
      case 'lobby': sLobby(m); break;
      case 'countdown': sCountdown(m); break;
      case 'question': sQuestion(m); break;
      case 'ack': sLocked(m.a); break;
      case 'reveal': sReveal(m); break;
      case 'final': sFinal(m); break;
      case 'kicked':
        P.kicked=true; localStorage.removeItem(key('joined')); cleanup(); banner(false);
        screenOf('kicked');
        shell(`<div class="center"><h2>להתראות</h2><p>${esc(m.msg||'')}</p></div>`);
        break;
    }
  }
  function topBar(){
    return `<div class="prow">
      <div class="scoreblock"><b class="n">${fmt(P.score||0)}</b><small>נקודות</small></div>
      <div class="teampill" style="--c:${P.color||'#22E7FF'}">${esc(P.teamName||P.team)} <i>${icon(P.icon)}</i></div>
    </div>`;
  }
  function track(){
    const prog=Math.max(0, Math.min(1, P.progress||0));
    const head=Math.round(prog*19);
    let dots='';
    for(let i=0;i<20;i++){
      const fromStart=19-i;
      const on=fromStart<=head;
      dots+=`<i class="${on?'on':''} ${fromStart===head?'head':''}"></i>`;
    }
    return `<div class="track" style="--c:${P.color||'#22E7FF'}">
      <div class="track-labels"><span>${ICONS.flag} החלל התת־עכבישי</span><span>התחלה</span></div>
      <div class="dots">${dots}</div></div>`;
  }
  function sLobby(m){
    screenOf('lobby');
    const names=(m.names||[]).filter(n=>n!==P.name);
    shell(`<div class="center">
      <div class="badge-ico" style="--c:${P.color}">${icon(P.icon)}</div>
      <div class="bigteam" style="color:${P.color}">${esc(P.teamName)}</div>
      <h2>אתם בצוות</h2>
      <p>${esc(P.name)}, מחכים שהמורה יתחיל את המסע.</p>
      ${names.length?`<p class="names">בצוות גם: ${names.map(esc).join(' · ')}</p>`:''}
      <div class="waitdots"><i></i><i></i><i></i></div>
    </div>`);
  }
  function sCountdown(m){
    screenOf('countdown');
    const end=Date.now()+m.endsIn;
    shell(`<div class="center"><p class="lead">יוצאים למסע</p><h2 class="n" id="cdn" style="font-size:92px">3</h2><p>ידיים על המסך</p></div>`);
    const gen=++P.gen;
    const loop=()=>{
      if(gen!==P.gen) return;
      const rem=end-Date.now(); const el=$('#cdn'); if(!el) return;
      el.textContent=rem>0?String(Math.ceil(rem/1000)):'יאללה';
      if(rem>0) P.raf=requestAnimationFrame(loop);
    };
    P.raf=requestAnimationFrame(loop);
  }
  function armTimer(end, dur){
    const gen=++P.gen;
    const loop=()=>{
      if(gen!==P.gen) return;
      const rem=Math.max(0, end-Date.now());
      const fill=$('#tfill'), num=$('#tnum'), bar=$('#tbar');
      if(fill) fill.style.transform=`scaleX(${dur?rem/dur:0})`;
      if(num) num.textContent=String(Math.ceil(rem/1000));
      if(bar) bar.classList.toggle('low', rem<=5000);
      if(rem>0 && document.body.dataset.screen==='question') P.raf=requestAnimationFrame(loop);
      else if(rem<=0 && document.body.dataset.screen==='question') sTimeUp();
    };
    P.raf=requestAnimationFrame(loop);
  }
  function sQuestion(m){
    P.qi=m.qi; P.qEnd=Date.now()+m.endsIn; P.dur=m.dur||Q_MS;
    if(m.answered!=null) return sLocked(m.answered);
    if(m.endsIn<=0) return sTimeUp();
    screenOf('question');
    const streak=m.streak>=2?`<span class="streak">${ICONS.bolt} רצף <bdi class="n">${m.streak}</bdi></span>`:'<span></span>';
    shell(`${topBar()}${track()}
      <div class="meta-row">${streak}<div class="qmeta">שאלה <b class="n">${m.qi+1}</b> מתוך <bdi class="n">${m.total}</bdi></div></div>
      <div class="tbar" id="tbar"><i id="tfill"></i><div class="tnum" id="tnum"></div></div>
      <div class="qcard" id="qtext">${esc(m.q)}</div>
      <div class="answers">${m.o.map((o,i)=>`<button class="ans" style="--c:${SLOT[i].color}" data-a="${i}"><span class="otxt">${esc(o)}</span><span class="oico">${icon(SLOT[i].icon)}</span></button>`).join('')}</div>
      <div class="foot-note">${ICONS.bolt} ענו מהר – בונוס מהירות של עד 150 נקודות</div>`);
    $$('.ans').forEach(b=>b.onclick=()=>{
      const a=+b.dataset.a;
      try{ P.conn && P.conn.send({t:'answer', qi:P.qi, a}); }catch(e){}
      Sound.lock();
      navigator.vibrate?.(20);
      sLocked(a);
    });
    armTimer(P.qEnd, P.dur);
  }
  function sTimeUp(){
    screenOf('timeup');
    shell(`<div class="center"><h2>הזמן נגמר</h2><p>המורה חושף את התשובה על המסך.</p><div class="waitdots"><i></i><i></i><i></i></div></div>`);
  }
  function sLocked(a){
    if(document.body.dataset.screen==='feedback') return;
    screenOf('locked');
    const slot=SLOT[a]||SLOT[0];
    shell(`${topBar()}<div class="center">
      <div class="badge-ico" style="--c:${slot.color}">${icon(slot.icon)}</div>
      <h2>התשובה נשלחה</h2>
      <p>מחכים לשאר הצוותים ולחשיפה על המסך.</p>
      <div class="waitdots"><i></i><i></i><i></i></div>
    </div>`);
  }
  function sReveal(m){
    screenOf('feedback');
    const title=m.correct?'נכון!':(m.choice<0?(m.late?'הצטרפתם באמצע':'הזמן נגמר'):'לא נכון');
    const cls=m.correct?'ok-title':'bad-title';
    let lines='';
    if(m.correct){
      if(m.speed>0) lines+=`<div class="gain">בונוס מהירות: <b class="n">${m.speed}</b></div>`;
      if(m.sb>0) lines+=`<div class="gain">בונוס רצף: <b class="n">${m.sb}</b></div>`;
      lines+=`<div class="gain">נוספו <b class="n">${m.gain}</b> נקודות</div>`;
    } else {
      lines+=`<div class="gain">התשובה הנכונה: <b>${esc(m.cText||'')}</b></div>`;
    }
    shell(`${topBar()}${track()}
      <div class="center" style="flex:0">
        <h2 class="${cls}" id="fb-title">${title}</h2>
      </div>
      <div class="fb-card">${lines}<div class="gain">הצוות במקום <b class="n">${m.rank}</b> מתוך <bdi class="n">${m.of}</bdi></div>
      <div class="gain">ניקוד צוות: <b class="n">${fmt(m.teamScore)}</b></div></div>
      <p class="lead">הסתכלו על המסך</p>`);
    Sound.reveal(!!m.correct);
    if(m.correct) navigator.vibrate?.([30,40,30]); else navigator.vibrate?.(80);
  }
  function sFinal(m){
    screenOf('final');
    const top=m.rank<=3;
    const medal=m.rank===1?'מדליית זהב':m.rank===2?'מדליית כסף':m.rank===3?'מדליית ארד':'';
    const title=m.rank===1?'מקום ראשון':m.rank===2?'מקום שני':m.rank===3?'מקום שלישי':('מקום '+m.rank+' מתוך '+m.of);
    const msg=m.rank===1?'הצוות שלכם על הכתר':top?'על הפודיום. כל הכבוד!':'כל הכבוד על המסע. בפעם הבאה עוד צעד קדימה.';
    shell(`<div class="center">
      <div class="badge-ico" style="--c:${m.color}">${m.rank===1?CROWN:icon(m.icon)}</div>
      ${medal?`<p class="lead">${medal}</p>`:''}
      <h2 id="fb-title">${title}</h2>
      <div class="bigteam" style="color:${m.color}">${esc(m.teamName)}</div>
      <p>${msg}</p>
      <div class="statgrid">
        <div><b class="n">${fmt(m.score)}</b><small>הנקודות שלי</small></div>
        <div><b class="n">${m.correct}/${m.total}</b><small>תשובות נכונות</small></div>
        <div><b class="n">${fmt(m.teamScore)}</b><small>ניקוד הצוות</small></div>
      </div>
    </div>`);
    if(top){ Sound.drum(m.rank); burst(70,.5,.32,[m.color,'#ffd76a','#fff']); }
  }

  if(P.pin.length===4 && localStorage.getItem(key('joined')) && localStorage.getItem(key('cid')) && localStorage.getItem(key('name')) && localStorage.getItem(key('team'))){
    P.cid=getCid(); P.name=localStorage.getItem(key('name')); P.team=localStorage.getItem(key('team')); P.everJoined=true;
    screenOf('reconnect');
    shell(`<div class="center"><div class="spinner"></div><p>מתחברים מחדש…</p></div>`);
    connect();
  } else showJoin();
}

function showFatal(msg){
  $('#app').innerHTML=`<div class="phone"><div class="center"><h2>רגע</h2><p>${esc(msg)}</p></div></div>`;
}

document.documentElement.classList.add(IS_PLAYER?'mode-player':'mode-host');
startBG();
(async function main(){
  try{
    const res=await fetch(assetURL('questions.json'), {cache:'no-cache'});
    if(!res.ok) throw new Error('http');
    QUESTIONS=validateQuestions(await res.json());
  }catch(e){
    console.error(e);
    showFatal('לא הצלחנו לטעון את השאלות. רעננו את הדף.');
    return;
  }
  if(typeof Peer!=='function'){ showFatal('הרשת של המשחק לא נטענה. רעננו את הדף.'); return; }
  if(IS_PLAYER) Player(); else Host();
})();
