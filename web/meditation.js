/* Small, page-contained meditation timer. No account data or network requests. */
(() => {
  "use strict";
  const duration = document.getElementById("medDuration");
  const start = document.getElementById("medStart");
  const pause = document.getElementById("medPause");
  const reset = document.getElementById("medReset");
  const display = document.getElementById("medTimer");
  const frame = document.getElementById("medFrame");
  const open = document.getElementById("medOpen");
  if (!duration || !start || !pause || !reset || !display) return;

  let remaining = Math.max(1, Number(duration.value) || 10) * 60 * 1000;
  let deadline = 0;
  let interval = 0;
  let running = false;
  let started = false;

  const format = (ms) => {
    const seconds = Math.max(0, Math.ceil(ms / 1000));
    return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
  };
  const selectedMs = () => Math.max(1, Number(duration.value) || 10) * 60 * 1000;
  function render(message) {
    display.textContent = format(remaining) + " · " + (message || (running ? "Session in progress" : started ? "Paused" : "Ready when you are"));
    start.disabled = running;
    pause.disabled = !started || remaining <= 0;
    pause.textContent = running ? "Pause" : "Resume";
    reset.disabled = !started && remaining === selectedMs();
  }
  function stopClock() {
    if (interval) window.clearInterval(interval);
    interval = 0;
  }
  function tick() {
    remaining = Math.max(0, deadline - Date.now());
    if (remaining <= 0) {
      stopClock();
      running = false;
      started = false;
      remaining = 0;
      render("Session complete · take a moment");
      return;
    }
    render();
  }
  function resetTimer() {
    stopClock();
    running = false;
    started = false;
    remaining = selectedMs();
    render("Ready when you are");
  }

  start.addEventListener("click", () => {
    if (running) return;
    if (!started) remaining = selectedMs();
    started = true;
    running = true;
    deadline = Date.now() + remaining;
    stopClock();
    interval = window.setInterval(tick, 250);
    render();
  });
  pause.addEventListener("click", () => {
    if (running) {
      remaining = Math.max(0, deadline - Date.now());
      stopClock();
      running = false;
      render("Paused");
    } else if (started && remaining > 0) {
      running = true;
      deadline = Date.now() + remaining;
      interval = window.setInterval(tick, 250);
      render();
    }
  });
  reset.addEventListener("click", resetTimer);
  duration.addEventListener("change", resetTimer);
  document.addEventListener("visibilitychange", () => { if (running) tick(); });

  if (frame && !frame.getAttribute("src")) frame.src = "/meditate/natalie-tones.html";
  if (open) open.href = "/meditate/natalie-tones.html";
  render("Ready when you are");
})();
