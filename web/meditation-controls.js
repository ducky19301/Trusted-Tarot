/* Inline meditation session timer. It never controls or interrupts the soundboard. */
(() => {
  "use strict";
  const duration = document.getElementById("medDuration");
  const display = document.getElementById("medTimer");
  const start = document.getElementById("medStart");
  const pause = document.getElementById("medPause");
  const reset = document.getElementById("medReset");
  if (!duration || !display || !start || !pause || !reset) return;
  const frame = document.getElementById("medFrame");
  const openLink = document.getElementById("medOpen");
  if (frame && !frame.getAttribute("src")) frame.src = "/meditate/natalie-tones.html";
  if (openLink) openLink.href = "/meditate/natalie-tones.html";
  let remaining = Number(duration.value) * 60, deadline = 0, interval = null, running = false;
  const format = (seconds) => {
    const n = Math.max(0, Math.ceil(seconds));
    return String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
  };
  const paint = (label) => { display.textContent = format(remaining) + (label ? " · " + label : ""); };
  const stop = () => { if (interval) clearInterval(interval); interval = null; running = false; pause.disabled = true; start.disabled = false; };
  const tick = () => {
    remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    paint(remaining ? "Session in progress" : "Session complete · take a quiet moment");
    if (!remaining) stop();
  };
  duration.addEventListener("change", () => { stop(); remaining = Number(duration.value) * 60; paint("Ready when you are"); });
  start.addEventListener("click", () => {
    if (running) return;
    if (remaining <= 0) remaining = Number(duration.value) * 60;
    deadline = Date.now() + remaining * 1000; running = true;
    start.disabled = true; pause.disabled = false; pause.textContent = "Pause";
    tick(); interval = setInterval(tick, 250);
  });
  pause.addEventListener("click", () => {
    if (!running) {
      if (remaining > 0) { deadline = Date.now() + remaining * 1000; running = true; start.disabled = true; pause.textContent = "Pause"; interval = setInterval(tick, 250); }
      return;
    }
    remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    stop(); pause.disabled = false; pause.textContent = "Resume"; paint("Paused");
  });
  reset.addEventListener("click", () => { stop(); remaining = Number(duration.value) * 60; pause.textContent = "Pause"; paint("Ready when you are"); });
  paint("Ready when you are");
})();