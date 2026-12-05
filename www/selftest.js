async function runSelfTest(cfg){
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const R=(n,ok,d)=>console.log('AUTOTEST RESULT '+n+' '+(ok?'PASS':'FAIL')+' '+(d||''));
  const shot=async n=>{console.log('AUTOTEST SHOT '+n);await sleep(3000)};
  const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
  const type=(el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))};
  const st=()=>NP().state();
  const waitFor=async(fn,ms)=>{const t=Date.now();while(Date.now()-t<ms){try{if(await fn())return true}catch(_){}await sleep(500)}return false};
  const hashIs=p=>(location.hash||'#/').startsWith(p);
  try{
  window.__noauto=true;
  await sleep(4000);
  location.hash='#/'; await sleep(1500);
  await shot('home');
  // pick a series with a SoundCloud-only lecture
  const scOnly=LECTURES.find(l=>l.r.soundcloud&&!l.r.youtube&&SERIES.find(s=>s.id===l.s)&&lecsOf(l.s).length>2);
  const ser=SERIES.find(s=>s.id===scOnly.s);
  const total=$$('#grid .card').length;
  type($('#q'),ser.title.split(' ').slice(0,2).join(' ')); await sleep(800);
  const n=$$('#grid .card').length;
  R('home-search',n>=1&&n<total,n+'/'+total);
  type($('#q'),''); await sleep(500);
  $('.feat').click(); await sleep(1500);
  R('course-banner',hashIs('#/course')&&$$('.week').length>0,location.hash);
  await shot('course');
  history.back(); await sleep(1500);
  R('back-from-course',hashIs('#/')&&!!$('#grid'),location.hash);
  location.hash='#/'; await sleep(800);
  const card=[...$$('#grid .card')].find(c=>c.getAttribute('onclick').includes("'#/series/"+ser.id+"'"))||$('#grid .card');
  card.click(); await sleep(1500);
  R('open-series',hashIs('#/series/')&&$$('.lec').length>0,$$('.lec').length+' lessons');
  const cnt=$$('.lec').length;
  type($('#q'),scOnly.title.split(' ').slice(0,2).join(' ')); await sleep(800);
  R('series-search',$$('.lec').length>=1&&$$('.lec').length<=cnt,$$('.lec').length+'/'+cnt);
  await shot('series');
  type($('#q'),''); await sleep(500);
  const el=[...$$('.lec')].find(e=>e.getAttribute('onclick').includes(scOnly.id));
  el.click(); await sleep(1500);
  R('open-lesson',hashIs('#/video/')&&!!$('#bplay'),location.hash);
  // audio playback
  $('#bplay').click();
  const ok=await waitFor(async()=>{const s=await st();return s.playing&&s.pos>2},40000);
  const s1=await st();
  R('soundcloud-audio-plays',ok,'source='+window.__nsource+' pos='+s1.pos+' dur='+s1.dur+' err='+s1.error);
  await shot('audio-playing');
  $('#bplay').click(); await sleep(1500);
  const p1=await st(); await sleep(2500); const p2=await st();
  R('pause',!p2.playing&&Math.abs(p2.pos-p1.pos)<0.5,p1.pos+'->'+p2.pos);
  $('#bplay').click(); await sleep(3000);
  const r1=await st(); R('resume',r1.playing&&r1.pos>p2.pos,p2.pos+'->'+r1.pos);
  const b=await st(); $('#bfwd').click(); await sleep(1500); const f=await st();
  R('seek-forward',f.pos>=b.pos+10,b.pos+'->'+f.pos);
  $('#bback').click(); await sleep(1500); const k=await st();
  R('seek-back',k.pos<f.pos-8,f.pos+'->'+k.pos);
  $('#bspeed').click(); await sleep(1200); const sp=await st();
  R('speed',sp.speed!==1&&$('#bspeed').textContent.indexOf(String(sp.speed))>=0,'speed='+sp.speed+' label='+$('#bspeed').textContent);
  await shot('audio-speed');
  // background playback
  const bp0=await st();
  console.log('AUTOTEST SHOT bg-home'); await sleep(40000);
  const bp1=await st();
  R('background-continues',bp1.playing&&bp1.pos>bp0.pos+10,bp0.pos+'->'+bp1.pos+' playing='+bp1.playing);
  // night mode
  $('#theme').click(); await sleep(800);
  R('theme-light',document.body.classList.contains('light'));
  await shot('light');
  $('#theme').click(); await sleep(500);
  R('theme-dark',!document.body.classList.contains('light'));
  history.back(); await sleep(1500);
  R('back-from-lesson',hashIs('#/series/'),location.hash);
  const a3=await st().catch(()=>({}));
  R('player-released-on-back',!a3.playing,JSON.stringify(a3));
  // audio-only button on a lesson that has both video and audio sources
  const both=LECTURES.find(l=>l.r.youtube&&l.r.soundcloud);
  if(both){
    location.hash='#/video/'+both.id; await sleep(1500);
    $('#baud').click();
    const aok=await waitFor(async()=>{const s=await st();return s.playing&&s.pos>2},60000);
    const as=await st();
    R('audio-only-button',aok&&!window.__nvideo,'lecture='+both.id+' source='+window.__nsource+' video='+window.__nvideo+' pos='+as.pos+' err='+as.error);
    await shot('audio-only');
  }
  // YouTube lesson
  const yl=LECTURES.find(l=>l.id===cfg.id)||LECTURES.find(l=>l.r.youtube);
  location.hash='#/video/'+yl.id; await sleep(1500);
  $('#bin').click();
  const yok=await waitFor(async()=>{const s=await st();return s.playing&&s.pos>2},60000);
  const ys=await st();
  R('youtube-lesson-plays',yok,'source='+window.__nsource+' video='+window.__nvideo+' hasSC='+!!yl.r.soundcloud+' pos='+ys.pos+' err='+ys.error+' status='+$('#pstatus').textContent);
  await shot('audio-youtube-lesson');
  // in-app watch page (for lectures whose stream cannot be extracted)
  window.__noauto=true;
  location.hash='#/video/'+yl.id; await sleep(1500);
  $('#bweb').click();
  console.log('AUTOTEST SHOT web-watch'); await sleep(70000);
  location.hash='#/video/'+yl.id; await sleep(1500);
  // source buttons
  const multi=LECTURES.find(l=>l.r.youtube&&l.r.soundcloud&&l.r.telegram&&l.r.spotify&&l['r']['apple-podcasts'])||LECTURES.find(l=>l.r.youtube&&l.r.telegram);
  location.hash='#/video/'+multi.id; await sleep(1500);
  const links=[...$$('.res')];
  R('source-buttons-present',links.length>=3,links.map(a=>a.firstChild.textContent+':'+a.getAttribute('href').slice(0,40)).join(' | '));
  for(const a of links){
    console.log('AUTOTEST SRC '+a.firstChild.textContent.trim().replace(/\s+/g,'_'));
    a.click(); await sleep(12000);
  }
  R('app-alive-after-sources',!!$('.res'),'');
  }catch(e){console.log('AUTOTEST RESULT exception FAIL '+(e&&e.message))}
  console.log('AUTOTEST DONE');
}
