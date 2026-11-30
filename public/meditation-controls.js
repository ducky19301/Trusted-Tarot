/* Integrated meditation timer and soundboard. No nested page or iframe. */
(() => {
  "use strict";
  const duration=document.getElementById("medDuration"), display=document.getElementById("medTimer");
  const start=document.getElementById("medStart"), pause=document.getElementById("medPause"), reset=document.getElementById("medReset");
  const brain=document.getElementById("medBrainwaves"), sol=document.getElementById("medSolfeggio");
  const audioStatus=document.getElementById("medAudioStatus"), volume=document.getElementById("medVolume"), stopBtn=document.getElementById("medStop");
  if(!brain||!sol) return;
  const brainwaves=[
    ["alpha-10hz.wav","Alpha · 10 Hz","Relaxed awareness"],["theta-6hz.wav","Theta · 6 Hz","Deep meditation"],
    ["delta-2hz.wav","Delta · 2 Hz","Deep rest"],["gamma-40hz.wav","Gamma · 40 Hz","Focus and alertness"]
  ];
  const tones=[
    ["solfeggio-174hz.wav","174 Hz","Low, grounding tone"],["solfeggio-396hz.wav","396 Hz","Solfeggio tone"],
    ["solfeggio-417hz.wav","417 Hz","Solfeggio tone"],["solfeggio-432hz.wav","432 Hz","Soft single tone"],
    ["solfeggio-528hz.wav","528 Hz","Solfeggio tone"],["solfeggio-639hz.wav","639 Hz","Solfeggio tone"],
    ["solfeggio-741hz.wav","741 Hz","Solfeggio tone"],["solfeggio-852hz.wav","852 Hz","Solfeggio tone"],
    ["solfeggio-963hz.wav","963 Hz","Solfeggio tone"]
  ];
  const audio=new Audio(); audio.loop=true; audio.preload="none"; audio.volume=Number(volume?.value||.35);
  let active=null;
  function stopAudio(){audio.pause();audio.removeAttribute("src");audio.load();active=null;document.querySelectorAll(".meditation-tone").forEach(b=>b.setAttribute("aria-pressed","false"));if(audioStatus)audioStatus.textContent="Nothing playing";}
  function play(btn,tone){
    if(active===btn&&!audio.paused){stopAudio();return;}
    stopAudio();audio.src="/meditate/"+tone[0];audio.volume=Number(volume?.value||.35);
    audio.play().then(()=>{active=btn;btn.setAttribute("aria-pressed","true");audioStatus.textContent="Playing "+tone[1]+" · "+tone[2];})
      .catch(()=>{audioStatus.textContent="Could not play this tone. Check that the audio file is available and try again.";});
  }
  function render(host,list){list.forEach(t=>{const b=document.createElement("button");b.type="button";b.className="meditation-tone";b.setAttribute("aria-pressed","false");b.innerHTML="<b>"+t[1]+"</b><small>"+t[2]+"</small>";b.addEventListener("click",()=>play(b,t));host.appendChild(b);});}
  render(brain,brainwaves);render(sol,tones);
  if(volume)volume.addEventListener("input",()=>{audio.volume=Number(volume.value);});
  if(stopBtn)stopBtn.addEventListener("click",stopAudio);
  if(!duration||!display||!start||!pause||!reset)return;
  let remaining=Number(duration.value)*60,deadline=0,interval=null,running=false;
  const format=n=>String(Math.floor(Math.max(0,n)/60)).padStart(2,"0")+":"+String(Math.max(0,n)%60).padStart(2,"0");
  const paint=label=>{display.textContent=format(Math.ceil(remaining))+(label?" · "+label:"");};
  const stop=()=>{if(interval)clearInterval(interval);interval=null;running=false;pause.disabled=true;start.disabled=false;};
  const tick=()=>{remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));paint(remaining?"Session in progress":"Session complete · take a quiet moment");if(!remaining)stop();};
  const resetTimer=()=>{stop();remaining=Number(duration.value)*60;pause.textContent="Pause";paint("Ready when you are");};
  duration.addEventListener("change",resetTimer);
  start.addEventListener("click",()=>{if(running)return;if(remaining<=0)remaining=Number(duration.value)*60;deadline=Date.now()+remaining*1000;running=true;start.disabled=true;pause.disabled=false;pause.textContent="Pause";interval=setInterval(tick,250);tick();});
  pause.addEventListener("click",()=>{if(running){remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));stop();start.disabled=true;pause.disabled=false;pause.textContent="Resume";paint("Paused");}else if(remaining>0){deadline=Date.now()+remaining*1000;running=true;start.disabled=true;pause.disabled=false;pause.textContent="Pause";interval=setInterval(tick,250);tick();}});
  reset.addEventListener("click",resetTimer);paint("Ready when you are");
})();