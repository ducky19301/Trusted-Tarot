/* Current journal exports. Builds PDFs from the live account data rather than a stale uploaded file. */
(() => {
  "use strict";
  const app = () => window.TarotApp;
  const safe = (v) => String(v == null ? "" : v).replace(/\s+/g, " ").trim();
  async function pdfLibrary() {
    if (window.jspdf && window.jspdf.jsPDF) return window.jspdf.jsPDF;
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/vendor/jspdf.umd.min.js";
      script.onload = resolve;
      script.onerror = () => reject(new Error("The PDF builder could not load. Check your connection and try again."));
      document.head.appendChild(script);
    });
    if (!window.jspdf || !window.jspdf.jsPDF) throw new Error("The PDF builder is unavailable.");
    return window.jspdf.jsPDF;
  }
  async function buildPdf(title, subtitle, entries, guest = false) {
    const JsPDF = await pdfLibrary();
    const doc = new JsPDF({ unit: "pt", format: "a4" });
    const width = doc.internal.pageSize.getWidth(), height = doc.internal.pageSize.getHeight();
    const margin = 48, maxWidth = width - margin * 2;
    let y = margin;
    const page = () => { doc.addPage(); y = margin; };
    const write = (value, options = {}) => {
      const text = safe(value);
      if (!text) return;
      const size = options.size || 10, leading = options.leading || size * 1.45;
      doc.setFont(options.font || "helvetica", options.style || "normal");
      doc.setFontSize(size);
      const lines = doc.splitTextToSize(text, maxWidth);
      if (y + lines.length * leading > height - margin) page();
      doc.text(lines, margin, y);
      y += lines.length * leading + (options.after == null ? 5 : options.after);
    };
    write(title, { size: 23, font: "times", style: "bold", after: 4 });
    write(subtitle, { size: 9, style: "italic", after: 18 });
    if (!entries.length) write("No saved readings yet.", { size: 11 });
    for (const entry of entries) {
      if (y > height - 100) page();
      write(entry.heading, { size: 15, font: "times", style: "bold", after: 3 });
      if (entry.context) write(entry.context, { size: 9, style: "italic", after: 8 });
      for (const card of entry.cards || []) {
        write([card.position, card.name, card.orientation].filter(Boolean).join(" · "), { size: 11, style: "bold", after: 2 });
        if (card.summary) write(card.summary, { size: 9, after: 3 });
        if (card.astro) write("Astro: " + card.astro, { size: 8, after: 5 });
      }
      if (entry.summary) write("Reading together: " + entry.summary, { size: 9, after: 6 });
      if (entry.journal) { write("Personal journal", { size: 10, style: "bold", after: 2 }); write(entry.journal, { size: 9, after: 6 }); }
      if (entry.notes) { write("Reading notes", { size: 10, style: "bold", after: 2 }); write(entry.notes, { size: 9, after: 6 }); }
      if (entry.insights) { write("Saved reflections", { size: 10, style: "bold", after: 2 }); write(entry.insights, { size: 9, after: 6 }); }
      y += 10;
    }
    const count = doc.getNumberOfPages();
    for (let i = 1; i <= count; i++) {
      doc.setPage(i); doc.setFont("helvetica", "normal"); doc.setFontSize(8);
      doc.text(title + " · " + i + " / " + count, width - margin, height - 22, { align: "right" });
    }
    const filename = (guest ? "trusted-tarot-" + title : "trusted-tarot-journal").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + ".pdf";
    doc.save(filename);
  }
  function personalEntries() {
    const S = app() && app().S;
    return [...(S && S.entries || [])].sort((a,b) => String(a.date).localeCompare(String(b.date))).map(day => ({
      heading: day.date || "Undated reading",
      context: [day.spread, day.question && "Question: " + day.question, day.intent].filter(Boolean).join(" · "),
      cards: (day.cards || []).map(c => ({ name: c.name, orientation: c.orientation, position: c.position, summary: c.summary, astro: c.astro })),
      journal: day.journal, notes: day.notes, summary: day.generated_reading && day.generated_reading.summary
    }));
  }
  function guestEntries(guest) {
    return [...(guest.readings || [])].sort((a,b) => String(a.date).localeCompare(String(b.date))).map(reading => ({
      heading: reading.date || "Undated reading",
      context: [reading.spread, reading.question && "Question: " + reading.question].filter(Boolean).join(" · "),
      cards: (reading.cards || []).map(c => ({ name: c.name, orientation: c.orientation, position: c.position, summary: c.core || c.summary, astro: c.astro })),
      notes: reading.notes,
      summary: reading.generated_reading && reading.generated_reading.summary
    }));
  }
  async function exportJournal(button, guest) {
    const original = button.textContent;
    button.disabled = true; button.textContent = "Preparing PDF…";
    try {
      if (guest) await buildPdf(guest.name + " readings", "Private guest reading history · exported from the current saved entries", guestEntries(guest), true);
      else await buildPdf("My Tarot Journal", "Current saved readings and personal journal entries", personalEntries());
    } catch (error) {
      const status = document.getElementById("journalExportStatus") || document.getElementById("guestExportStatus");
      if (status) status.textContent = error.message;
      else alert(error.message);
    } finally { button.disabled = false; button.textContent = original; }
  }
  function installGuestExport() {
    const S = app() && app().S, profile = document.getElementById("profile");
    if (!S || !profile || profile.querySelector("[data-export-guest]")) return;
    const guest = (S.guests || []).find(g => String(g.id) === String(S.guestSel));
    if (!guest) return;
    const button = document.createElement("button");
    button.type = "button"; button.className = "btn btn-ghost btn-sm guest-journal-export";
    button.dataset.exportGuest = guest.id; button.textContent = "Download " + guest.name + "’s journal PDF";
    const head = profile.querySelector(".profile-head");
    if (head) head.insertAdjacentElement("afterend", button); else profile.prepend(button);
  }
  document.addEventListener("click", event => {
    const personal = event.target.closest("#downloadJournal");
    if (personal) { event.preventDefault(); exportJournal(personal, null); return; }
    const guestButton = event.target.closest("[data-export-guest]");
    if (guestButton) {
      const S = app() && app().S, guest = (S && S.guests || []).find(g => String(g.id) === String(guestButton.dataset.exportGuest));
      if (guest) exportJournal(guestButton, guest);
    }
  });
  const profile = document.getElementById("profile");
  if (profile) new MutationObserver(installGuestExport).observe(profile, { childList: true, subtree: true });
  document.addEventListener("tarot:ready", installGuestExport);
  installGuestExport();
  window.TAROT_JOURNAL_EXPORT = { personalEntries, guestEntries, buildPdf };
})();