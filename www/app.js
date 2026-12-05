const app=document.getElementById('app');
function toggleTheme(){const on=document.body.classList.toggle('light');try{localStorage.setItem('theme',on?'light':'dark')}catch(_){}}
try{if(localStorage.getItem('theme')==='light')document.body.classList.add('light')}catch(_){}
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const ytThumb=id=>`https://img.youtube.com/vi/${id}/hqdefault.jpg`;
const lecsOf=sid=>LECTURES.filter(l=>l.s===sid);
const PARAMS=new URLSearchParams(location.search);
let AUTOPLAY=PARAMS.has('autoplay');
const DEBUG=PARAMS.has('debug');
function thumb(l){return l.r.youtube?ytThumb(l.r.youtube):null}
function header(title,sub,back){
  return `<header>${back?`<button class="back" onclick="history.back()">‹ رجوع</button>`:`<div class="logo">ع</div>`}<div style="flex:1"><h1>${esc(title)}</h1>${sub?`<p>${esc(sub)}</p>`:''}</div><button class="theme" id="theme" onclick="toggleTheme()">◐</button></header>`;
}
function badges(l){
  let b='';
  if(l.r.youtube)b+='<span class="badge yt">يوتيوب</span>';
  if(l.r.soundcloud)b+='<span class="badge sc">صوتيات</span>';
  if(l.r.telegram)b+='<span class="badge">تليجرام</span>';
  if(l.r.spotify)b+='<span class="badge">سبوتيفاي</span>';
  if(l.r['apple-podcasts'])b+='<span class="badge">بودكاست</span>';
  return b;
}
function featuredCourse(){
  return `<div class="section-title">دورة مميزة</div>
  <div class="feat" onclick="location.hash='#/course'">
    <div class="feat-bg" style="background-image:url('${PROGRAM.hero}')"></div>
    <div class="feat-body">
      <span class="feat-tag">${PROGRAM.cohort}</span>
      <h2>${PROGRAM.title}</h2>
      <p>${PROGRAM.subtitle}</p>
      <span class="feat-cta">عرض الدورة ‹</span>
    </div>
  </div>`;
}
function home(){
  const ytCount=LECTURES.filter(l=>l.r.youtube).length;
  const scCount=LECTURES.filter(l=>l.r.soundcloud).length;
  app.innerHTML=header('مكتبة الشيخ أمجد سمير','محاضرات وخطب ودروس صوتية ومرئية')+`
  <div class="hero"><div class="verse">﴿ وَإِنَّهَا لَشِرْعَةُ السَّمَاءِ ﴾</div><div class="sub">غيّر نفسك تغيّر التاريخ</div></div>
  <div class="search"><span class="ic">🔍</span><input id="q" placeholder="ابحث في السلاسل العلمية"></div>
  <div class="stats">
    <div class="stat"><b>${SERIES.length}</b><span>سلسلة علمية</span></div>
    <div class="stat"><b>${LECTURES.length}</b><span>محاضرة ودرس</span></div>
    <div class="stat"><b>${ytCount}</b><span>فيديو يوتيوب</span></div>
    <div class="stat"><b>${scCount}</b><span>صوتية</span></div>
  </div>
  ${featuredCourse()}
  <div class="section-title">السلاسل العلمية</div>
  <div class="grid" id="grid"></div>
  <footer>المحتوى من موقع amgadsamir.com — أُنشئ لنشر العلم</footer>`;
  const grid=document.getElementById('grid');
  function render(list){
    grid.innerHTML=list.map(s=>`
      <div class="card" onclick="location.hash='#/series/${s.id}'">
        <div class="thumb" style="${s.thumbnail?`background-image:url('${s.thumbnail}')`:''}"><span class="count">${s.count} درس</span></div>
        <div class="body"><h3>${esc(s.title)}</h3><p>${esc(s.description)}</p></div>
      </div>`).join('')||'<div class="empty">لا توجد نتائج</div>';
  }
  render(SERIES);
  document.getElementById('q').addEventListener('input',e=>{
    const q=e.target.value.trim();
    render(q?SERIES.filter(s=>s.title.includes(q)||s.description.includes(q)):SERIES);
  });
}
function courseView(){
  app.innerHTML=header(PROGRAM.title+' · '+PROGRAM.cohort,PROGRAM.subtitle,true)+`
  <div class="motto"><div class="verse2">«${PROGRAM.motto.text}»</div><div class="sub">${PROGRAM.motto.source}</div></div>
  <div class="section-title">منهج الدورة الأسبوعي</div>
  <div style="padding-bottom:24px">${PROGRAM.weeks.map(w=>`
    <div class="week">
      <div class="week-h"><b>${w.label}</b><span>${esc(w.title)}</span></div>
      ${w.lessons.map(id=>{const l=LECTURES.find(x=>x.id===id); if(!l)return '';
        return `<div class="lec" onclick="location.hash='#/video/${l.id}'">
        <div class="th" style="${thumb(l)?`background-image:url('${thumb(l)}')`:''}"><span class="play">${l.r.youtube?'▶':'🎧'}</span></div>
        <div class="info"><h4>${esc(l.title)}</h4><div class="badges">${badges(l)}</div></div></div>`}).join('')}
    </div>`).join('')}
  </div>`;
}
function seriesView(id){
  const s=SERIES.find(x=>x.id===id);
  if(!s){app.innerHTML=header('غير موجود','',true);return}
  const lecs=lecsOf(id);
  app.innerHTML=header(s.title,`${lecs.length} درس`,true)+`
  <div class="search"><span class="ic">🔍</span><input id="q" placeholder="ابحث في المحاضرات"></div>
  <div id="list" style="padding-top:8px"></div>`;
  const list=document.getElementById('list');
  function render(items){
    list.innerHTML=items.map(l=>`
      <div class="lec" onclick="location.hash='#/video/${l.id}'">
        <div class="th" style="${thumb(l)?`background-image:url('${thumb(l)}')`:''}"><span class="play">${l.r.youtube?'▶':'🎧'}</span></div>
        <div class="info"><h4>${esc(l.title)}</h4><div class="badges">${badges(l)}</div></div>
      </div>`).join('')||'<div class="empty">لا توجد نتائج</div>';
  }
  render(lecs);
  document.getElementById('q').addEventListener('input',e=>{
    const q=e.target.value.trim();
    render(q?lecs.filter(l=>l.title.includes(q)):lecs);
  });
}

/* ---------- players ---------- */
let ytApiPromise=null;
function loadYT(){
  if(ytApiPromise)return ytApiPromise;
  ytApiPromise=new Promise(res=>{
    const t=document.createElement('script'); t.src='https://www.youtube.com/iframe_api';
    document.head.appendChild(t);
    window.onYouTubeIframeAPIReady=()=>res(window.YT);
  });
  return ytApiPromise;
}
function mountYouTube(container,videoId,statusEl){
  loadYT().then(YT=>{
    const player=new YT.Player(container,{
      videoId, width:'100%', height:'100%',
      playerVars:{rel:0,playsinline:1,autoplay:AUTOPLAY?1:0,mute:0},
      events:{
        onStateChange:e=>{
          if(!statusEl)return;
          if(e.data===YT.PlayerState.PLAYING){
            statusEl.textContent='▶ يعمل الآن — الصوت شغال';
            statusEl.className='pstatus on';
          }else if(e.data===YT.PlayerState.PAUSED){
            statusEl.textContent='⏸ متوقف مؤقتاً'; statusEl.className='pstatus';
          }
        },
        onError:e=>{window.__yterr=e.data;
          // 101/150 = embedding disabled by owner -> native extractor fallback
          if(statusEl){statusEl.textContent='هذا الفيديو مانع التضمين — جارٍ فتح المشغّل البديل';statusEl.className='pstatus warn';}
          const r=document.querySelector('.res-list a.res[href*="youtube.com"]');
          if(r)r.style.border='1px solid var(--gold)';
          if(window.AndroidBridge&&window.AndroidBridge.playYouTube){
            window.AndroidBridge.playYouTube(videoId);
          }
        }
      }
    });
    if(statusEl){
      window.__yt=player;
      setInterval(()=>{
        try{
          const t=player.getCurrentTime();
          if(player.getPlayerState()===1){
            statusEl.textContent='▶ يعمل الآن — '+fmt(t)+' / '+fmt(player.getDuration());
            statusEl.className='pstatus on';
          }
        }catch(_){/* not ready */}
      },1000);
    }
  }).catch(()=>{
    if(statusEl){statusEl.textContent='تعذّر تحميل مشغّل يوتيوب — استخدم الزر بالأسفل';statusEl.className='pstatus warn';}
  });
}
function mountSoundCloud(container,trackId,statusEl){
  const src='https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/'+trackId+
    '&color=%23c9a86a&auto_play='+(AUTOPLAY?'true':'false')+
    '&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false&visual=true';
  container.innerHTML='<iframe scrolling="no" allow="autoplay" src="'+src+'"></iframe>';
  const ifr=container.querySelector('iframe');
  const st=document.createElement('script');
  st.src='https://w.soundcloud.com/player/api.js';
  st.onload=()=>{
    try{
      const w=SC.Widget(ifr);
      window.__sc=w;
      w.bind(SC.Widget.Events.PLAY,()=>{
        if(statusEl){statusEl.textContent='▶ يعمل الآن — الصوت شغال';statusEl.className='pstatus on';}
      });
      w.bind(SC.Widget.Events.PLAY_PROGRESS,e=>{
        if(statusEl&&e.currentPosition>0){
          statusEl.textContent='▶ يعمل الآن — '+fmt(e.currentPosition/1000);
          statusEl.className='pstatus on';
        }
      });
    }catch(_){/* widget api unavailable, embed still plays */}
  };
  document.head.appendChild(st);
}
function fmt(s){s=Math.floor(s||0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}

function isNative(){
  return !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform() && Capacitor.Plugins && Capacitor.Plugins.NativePlayer);
}
const NP=()=>Capacitor.Plugins.NativePlayer;
let pollTimer=null, rectTimer=null, loadedNative=false;
function stopNative(){
  if(pollTimer){clearInterval(pollTimer);pollTimer=null}
  if(rectTimer){clearInterval(rectTimer);rectTimer=null}
  removeEventListener('scroll',syncRect);
  const p=(loadedNative&&isNative())?NP().release():Promise.resolve();
  loadedNative=false;
  return p;
}
function hostRect(){
  const h=document.getElementById('nvhost'); if(!h)return null;
  const r=h.getBoundingClientRect();
  return {x:r.left,y:r.top,w:r.width,h:r.height};
}
function syncRect(){
  const r=hostRect(); if(!r||!loadedNative)return;
  const vis=window.__nvideo&&r.y>40&&r.y+r.h<innerHeight+2;
  NP().setRect({x:r.x,y:r.y,w:r.w,h:r.h,visible:!!vis});
}
function nativePlayerHtml(l){
  const poster=thumb(l)||'';
  return `<div class="nplayer"><div class="nposter" id="nvhost" style="${poster?`background-image:url('${poster}')`:''}">
      <button class="nplay" id="nplay">${l.r.youtube?'▶':'🎧'}</button></div></div>
  ${l.r.youtube?'<div class="cbtns ybtns"><button class="nbtn big wide" id="bweb">▶ شاهد الفيديو</button><button class="nbtn" id="bin">تشغيل داخل التطبيق</button><button class="nbtn" id="baud">🎧 صوت فقط</button></div>':''}
  <div class="ctrls" id="ctrls" style="${l.r.youtube?'display:none':''}">
    <input type="range" id="seek" min="0" max="1000" value="0">
    <div class="tline"><span id="tcur">0:00</span><span id="tdur">0:00</span></div>
    <div class="cbtns">
      <button class="nbtn" id="bback">‹‹ 15</button>
      <button class="nbtn big" id="bplay">▶</button>
      <button class="nbtn" id="bfwd">15 ››</button>
      <button class="nbtn" id="bspeed">1×</button>
    </div>
  </div>
  <div class="pstatus" id="pstatus">اضغط تشغيل للبدء</div>`;
}
const SPEEDS=[1,1.25,1.5,2,0.75];
async function startNativePlayback(l,audioOnly,preferSC){
  const st=document.getElementById('pstatus');
  try{
    st.textContent='جارٍ تجهيز البث…'; st.className='pstatus';
    const host=document.getElementById('nvhost');
    const rr=hostRect();
    if(!window.__dlL){window.__dlL=true;NP().addListener('dl',e=>{const s2=document.getElementById('pstatus');if(s2&&!loadedNative){const p=Math.max(0,Math.min(100,Math.round(e.pct||0)));s2.innerHTML='جارٍ تنزيل الدرس على جهازك… '+p+'%<div class="dlbar"><i style="width:'+p+'%"></i></div>';s2.className='pstatus'}});}
    const r=await NP().load({youtube:(preferSC&&l.r.soundcloud)?'':(l.r.youtube||''),soundcloud:l.r.soundcloud||'',audioOnly:!!audioOnly,title:l.title,poster:thumb(l)||'',rect:rr});
    loadedNative=true; window.__nvideo=!!r.video; const cc=document.getElementById('ctrls'); if(cc)cc.style.display='block';
    document.getElementById('nplay').style.display='none';
    if(r.video){host.style.backgroundImage='none'}
    st.textContent=r.fellBack?'الفيديو غير متاح الآن — يعمل الصوت بدلاً منه':(r.video?'▶ يعمل الآن':'▶ يعمل الآن — صوت');
    st.className='pstatus '+(r.fellBack?'warn':'on');
    console.log('AUTOTEST loaded source='+r.source+' video='+r.video+' fellBack='+r.fellBack+' log='+r.log);
    window.__nsource=r.source;
    rectTimer=setInterval(syncRect,400); addEventListener('scroll',syncRect);
    pollTimer=setInterval(async()=>{
      try{
        const s=await NP().state();
        if(s.pos===undefined)return;
        document.getElementById('tcur').textContent=fmt(s.pos);
        document.getElementById('tdur').textContent=fmt(s.dur);
        const sk=document.getElementById('seek');
        if(sk&&!window.__seeking&&s.dur>0)sk.value=Math.round(s.pos/s.dur*1000);
        document.getElementById('bplay').textContent=s.playing?'⏸':'▶';
        document.getElementById('bspeed').textContent=(s.speed||1)+'×';
        if(s.error){st.textContent='تعذّر تشغيل البث — جرّب مصدراً آخر بالأسفل';st.className='pstatus warn'}
      }catch(_){}
    },500);
  }catch(e){
    console.log('AUTOTEST error '+(e&&e.message));
    st.textContent='تعذّر تجهيز البث الآن — استخدم «شاهد الفيديو»'; st.className='pstatus warn';
  }
}
function wireNative(l){
  const go=async(audioOnly,preferSC)=>{ if(loadedNative){await stopNative();} startNativePlayback(l,audioOnly,preferSC); };
  const watch=()=>NP().openWatch({videoId:l.r.youtube});
  document.getElementById('nplay').onclick=()=>l.r.youtube?watch():go(true);
  document.getElementById('nvhost').onclick=()=>{ if(l.r.youtube)watch(); else if(!loadedNative)go(true); };
  document.getElementById('bplay').onclick=async()=>{
    if(!loadedNative){go(!l.r.youtube);return}
    const s=await NP().state(); if(s.playing)NP().pause(); else NP().play();
  };
  document.getElementById('bback').onclick=()=>loadedNative&&NP().seekBy({sec:-15});
  document.getElementById('bfwd').onclick=()=>loadedNative&&NP().seekBy({sec:15});
  document.getElementById('bspeed').onclick=async()=>{
    if(!loadedNative)return;
    const s=await NP().state(); let i=SPEEDS.indexOf(s.speed); i=(i+1)%SPEEDS.length;
    NP().setSpeed({speed:SPEEDS[i]});
  };
  const sk=document.getElementById('seek');
  sk.oninput=()=>{window.__seeking=true};
  sk.onchange=async()=>{ if(loadedNative){const s=await NP().state(); NP().seekTo({sec:sk.value/1000*s.dur});} window.__seeking=false; };
  const bw=document.getElementById('bweb'); if(bw)bw.onclick=watch;
  const bi=document.getElementById('bin'); if(bi)bi.onclick=()=>go(false);
  const ba=document.getElementById('baud'); if(ba)ba.onclick=()=>go(true,true);
}
function videoView(id){
  const l=LECTURES.find(x=>x.id===id);
  if(!l){app.innerHTML=header('غير موجود','',true);return}
  const s=SERIES.find(x=>x.id===l.s);
  stopNative();
  let playerHtml='', mount=null;
  if(isNative()&&(l.r.youtube||l.r.soundcloud)){
    playerHtml=nativePlayerHtml(l);
    mount=()=>wireNative(l);
  }else if(l.r.youtube){
    mount=()=>{};
    const poster=thumb(l);
    playerHtml=`<div class="nplayer"><div class="nposter" style="${poster?`background-image:url('${poster}')`:''}"><div class="nweb-note">التشغيل داخل التطبيق متاح في نسخة أندرويد</div></div></div>`;
  }else if(l.r.soundcloud){
    playerHtml='<div class="player-wrap audio" id="sc-mount"></div>';
    mount=()=>mountSoundCloud(document.getElementById('sc-mount'),l.r.soundcloud,null);
  }
  const res=[];
  if(l.r.youtube)res.push(['يوتيوب','فتح في يوتيوب',`https://www.youtube.com/watch?v=${l.r.youtube}`]);
  if(l.r.soundcloud)res.push(['ساوند كلاود','فتح المشغّل',`https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/${l.r.soundcloud}`]);
  if(l.r.telegram)res.push(['تليجرام','فتح في تليجرام',`https://t.me/${l.r.telegram}`]);
  if(l.r.spotify)res.push(['Spotify','استماع',`https://open.spotify.com/episode/${l.r.spotify}`]);
  if(l.r['apple-podcasts']){const p=l.r['apple-podcasts'].split('/');res.push(['Apple Podcasts','استماع',`https://podcasts.apple.com/podcast/id${p[0]}?i=${p[1]}`]);}
  app.innerHTML=header(s?s.title:'','',true)+`
  <div class="ptitle">${esc(l.title)}</div>
  ${playerHtml||'<div class="empty">التشغيل متاح من المصادر الخارجية أدناه</div>'}
  <div class="section-title">المصادر المتاحة</div>
  <div class="res-list">${res.map(r=>`<a class="res" href="${r[2]}" target="_blank" rel="noopener"><span class="dot"></span>${r[0]}<small>${r[1]} ‹</small></a>`).join('')}</div>`;
  if(mount)mount();
}
function route(){
  if(!(location.hash||'').startsWith('#/video/'))stopNative();
  const h=location.hash||'#/';
  const m=h.match(/^#\/series\/(.+)$/); const v=h.match(/^#\/video\/(.+)$/);
  if(h==='#/course')courseView();
  else if(m)seriesView(m[1]); else if(v)videoView(v[1]); else home();
  window.scrollTo(0,0);
}
addEventListener('hashchange',route); route();
// CI hook: only active when a build adds autotest.json
fetch('autotest.json').then(r=>r.ok?r.json():null).then(j=>{
  if(!j||!isNative())return;
  const t=document.createElement('script'); t.src='selftest.js'; t.onload=()=>runSelfTest(j); document.head.appendChild(t);
}).catch(()=>{});
