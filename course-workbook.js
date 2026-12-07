"use strict";

function downloadFile(file, filename) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

const captionDownload = document.querySelector("#caption-download");
if (captionDownload) {
  const captionSample = document.querySelector("#caption-sample");
  captionDownload.addEventListener("click", (event) => {
    event.preventDefault();
    const file = new Blob([captionSample.textContent.trimEnd(), "\n"], { type: "text/plain;charset=utf-8" });
    downloadFile(file, captionDownload.download);
  });
}

const quiz = document.querySelector("#knowledge-check");

if (quiz) {
  const questions = [...quiz.querySelectorAll("[data-question]")];
  const score = document.querySelector("#quiz-score");

  quiz.addEventListener("submit", (event) => {
    event.preventDefault();
    let correct = 0;
    let answered = 0;
    for (const question of questions) {
      const selected = question.querySelector("input:checked");
      const feedback = question.querySelector("[data-feedback]");
      if (!selected) {
        feedback.textContent = "Choose an answer to see feedback.";
        continue;
      }
      answered += 1;
      const isCorrect = selected.value === question.dataset.correct;
      if (isCorrect) correct += 1;
      feedback.textContent = `${isCorrect ? "Correct." : "Try again."} ${question.dataset.explanation}`;
    }
    score.textContent = `${correct} of ${questions.length} correct. ${answered} of ${questions.length} answered.`;
  });

  quiz.addEventListener("reset", () => {
    score.textContent = "";
    for (const question of questions) {
      question.querySelector("[data-feedback]").textContent = "";
    }
  });
}

const workbook = document.querySelector("#workbook");

if (workbook) {
  const session = workbook.dataset.session;
  const title = workbook.dataset.workbookTitle || (session === "capstone" ? "Capstone" : `Session ${session}`);
  const key = `innovate-ai-tl${session}-draft-v1`;
  const fields = [...workbook.querySelectorAll("[data-save]")];
  const requiredFields = fields.filter((field) => field.required);
  const submissionSections = [...workbook.querySelectorAll("[data-submission-section]")];
  const storageStatus = document.querySelector("#storage-status");
  const progress = document.querySelector("#work-progress");
  const count = document.querySelector("#work-count");
  const previewButton = document.querySelector("#preview-button");
  const previewBox = document.querySelector("#preview-box");
  const preview = document.querySelector("#submission-preview");
  const exportStatus = document.querySelector("#export-status");
  const clearButton = document.querySelector("#clear-draft");
  const downloadDraft = document.querySelector("#download-draft");
  const student = document.querySelector("#student");

  function readDraft() {
    try {
      const saved = localStorage.getItem(key);
      if (!saved) return;
      const draft = JSON.parse(saved);
      if (!draft || typeof draft !== "object") return;
      for (const field of fields) {
        if (typeof draft[field.id] === "string") field.value = draft[field.id];
      }
    } catch {
      storageStatus.textContent = "Saved drafts are unavailable in this browser. Download or copy your answers before closing the page.";
    }
  }

  function saveDraft() {
    try {
      const draft = Object.fromEntries(fields.map((field) => [field.id, field.value]));
      localStorage.setItem(key, JSON.stringify(draft));
      storageStatus.textContent = "Draft saved in this browser. Download a copy before leaving.";
    } catch {
      storageStatus.textContent = "This browser could not save the draft. Download or copy your answers before closing the page.";
    }
  }

  function formatSubmission(isDraft = false) {
    const lines = ["INNOVATE WITH GENERATIVE AI", `${title} ${isDraft ? "draft" : "submission"}`,
      `Student: ${student.value.trim() || "[Unanswered]"}`, ""];
    for (const section of submissionSections) {
      lines.push(section.querySelector("h2").textContent, "");
      for (const field of section.querySelectorAll("[data-save]")) {
        lines.push(field.dataset.label, field.value.trim() || "[Unanswered]", "");
      }
    }
    const exit = workbook.querySelector("#exit-note");
    lines.push(exit.dataset.label, exit.value.trim() || "[Unanswered]", "");
    return lines.join("\r\n");
  }

  function updateProgress() {
    const completed = requiredFields.filter((field) => field.value.trim()).length;
    progress.value = completed;
    count.textContent = `${completed} of ${requiredFields.length} required fields completed`;
    if (!previewBox.hidden) preview.value = formatSubmission(completed < requiredFields.length);
  }

  progress.max = requiredFields.length;
  readDraft();
  updateProgress();

  workbook.addEventListener("input", () => {
    saveDraft();
    updateProgress();
    exportStatus.textContent = "";
  });

  previewButton.addEventListener("click", () => {
    previewBox.hidden = !previewBox.hidden;
    previewButton.setAttribute("aria-expanded", String(!previewBox.hidden));
    if (!previewBox.hidden) {
      preview.value = formatSubmission(progress.value < progress.max);
      preview.focus();
    }
  });

  function saveFile(isDraft) {
    const suffix = student.value.trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 36);
    const file = new Blob(["\uFEFF", formatSubmission(isDraft)], { type: "text/plain;charset=utf-8" });
    const fileType = title.replaceAll(" ", "-") + (isDraft ? "-draft" : "");
    downloadFile(file, `${fileType}${suffix ? `-${suffix}` : ""}.txt`);
    exportStatus.textContent = isDraft ? "Check your browser downloads for the draft file." : "Check your browser downloads for the submission file.";
  }

  workbook.addEventListener("submit", (event) => {
    event.preventDefault();
    const empty = requiredFields.find((field) => !field.value.trim());
    if (empty) {
      exportStatus.textContent = "Complete every required field before downloading your final submission.";
      empty.focus();
      return;
    }
    saveFile(false);
  });

  downloadDraft.addEventListener("click", () => saveFile(true));

  clearButton.addEventListener("click", () => {
    if (!window.confirm("Clear every workbook answer saved in this browser? Download your work first if you need a copy.")) return;
    workbook.reset();
    for (const field of fields) field.value = "";
    try {
      localStorage.removeItem(key);
      storageStatus.textContent = "The saved draft was cleared from this browser.";
    } catch {
      storageStatus.textContent = "The answers on this page were cleared. The browser could not remove saved data.";
    }
    exportStatus.textContent = "";
    updateProgress();
    for (const area of workbook.querySelectorAll("textarea[data-word-min], textarea[data-word-max]")) {
      area.dispatchEvent(new Event("refresh-counter"));
    }
  });

  function countWords(text) {
    const trimmed = text.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }

  for (const area of workbook.querySelectorAll("textarea[data-word-min], textarea[data-word-max]")) {
    const min = area.dataset.wordMin ? Number(area.dataset.wordMin) : 0;
    const max = area.dataset.wordMax ? Number(area.dataset.wordMax) : Infinity;
    const counter = document.createElement("p");
    counter.className = "word-counter";
    counter.setAttribute("aria-live", "polite");
    area.insertAdjacentElement("afterend", counter);

    function refreshCounter() {
      const words = countWords(area.value);
      const targetText = min && Number.isFinite(max)
        ? `Target: ${min}–${max} words`
        : Number.isFinite(max)
          ? `Target: up to ${max} words`
          : `Target: at least ${min} words`;
      counter.classList.remove("in-range", "over");
      if (words === 0) {
        counter.textContent = `0 words · ${targetText}`;
      } else if (words > max) {
        counter.classList.add("over");
        counter.textContent = `${words} words · Over limit (${targetText})`;
      } else if (words < min) {
        counter.textContent = `${words} words · Keep going (${targetText})`;
      } else {
        counter.classList.add("in-range");
        counter.textContent = `${words} words · In range (${targetText})`;
      }
    }

    area.addEventListener("input", refreshCounter);
    area.addEventListener("refresh-counter", refreshCounter);
    refreshCounter();
  }
}

/* Interactive tab explorers ([data-explorer]) */
for (const explorer of document.querySelectorAll("[data-explorer]")) {
  const tabs = [...explorer.querySelectorAll("[data-tab]")];
  const panels = [...explorer.querySelectorAll("[data-panel]")];

  function activate(id) {
    for (const tab of tabs) {
      const active = tab.dataset.tab === id;
      tab.setAttribute("aria-selected", String(active));
      tab.classList.toggle("is-active", active);
    }
    for (const panel of panels) {
      panel.hidden = panel.dataset.panel !== id;
    }
  }

  for (const tab of tabs) {
    tab.addEventListener("click", () => activate(tab.dataset.tab));
  }
  if (tabs[0]) activate(tabs[0].dataset.tab);
}

/* Interactive claim-triage drill ([data-claim-game]) */
for (const game of document.querySelectorAll("[data-claim-game]")) {
  const cards = [...game.querySelectorAll(".claim-card[data-answer]")];
  for (const card of cards) {
    const buttons = [...card.querySelectorAll(".claim-btn[data-choice]")];
    const feedback = card.querySelector(".claim-feedback");
    for (const btn of buttons) {
      btn.addEventListener("click", () => {
        for (const b of buttons) b.setAttribute("aria-pressed", String(b === btn));
        const correct = btn.dataset.choice === card.dataset.answer;
        feedback.classList.remove("is-right", "is-wrong");
        feedback.classList.add(correct ? "is-right" : "is-wrong");
        feedback.textContent = `${correct ? "Spot on." : "Not quite."} ${card.dataset.reason || ""}`;
      });
    }
  }
}

/* Session 3 interactive prompt-ingredient simulator (#prompt-builder) */
const promptBuilder = document.querySelector("#prompt-builder");
if (promptBuilder) {
  const checks = {
    audience: promptBuilder.querySelector("#ing-audience"),
    facts: promptBuilder.querySelector("#ing-facts"),
    guard: promptBuilder.querySelector("#ing-guard"),
    format: promptBuilder.querySelector("#ing-format")
  };
  const promptOut = promptBuilder.querySelector("#pb-prompt");
  const draftOut = promptBuilder.querySelector("#pb-draft");
  const auditOut = promptBuilder.querySelector("#pb-audit");

  function updatePromptBuilder() {
    const hasAudience = checks.audience.checked;
    const hasFacts = checks.facts.checked;
    const hasGuard = checks.guard.checked;
    const hasFormat = checks.format.checked;

    const promptParts = ["Write an announcement for our campus repair clinic."];
    if (hasAudience) promptParts.push("Audience: first-time students who have never attended.");
    if (hasFacts) promptParts.push("Confirmed facts: Friday, 2–4 pm in Lab B; student volunteers show how to mend loose notebook covers; bring one notebook; 12 places, first come, first served.");
    if (hasGuard) promptParts.push("Constraint: Use ONLY the confirmed facts. Do not invent a fee or registration link.");
    if (hasFormat) promptParts.push("Format: Under 45 words, lead with the action, and end with the seat limit.");
    promptOut.textContent = promptParts.join("\n");

    if (!hasFacts && !hasGuard) {
      draftOut.textContent = "“Join our free Campus Repair Clinic this Friday from 2 to 5 pm in Lab B! Register online and bring any broken laptop, gadget or notebook—refreshments provided!”";
      auditOut.innerHTML = "<span class='badge badge-warn'>4 inventions</span> Without confirmed facts or guardrails, the AI guesses a 5 pm end time, invents “free” and “register online”, widens the task to laptops/gadgets, and adds refreshments.";
    } else if (hasFacts && !hasGuard) {
      draftOut.textContent = "“Don’t miss the Campus Repair Clinic this Friday from 2 to 4 pm in Lab B! Student volunteers will help you mend loose notebook covers. Bring one notebook—entry is free, and there are 12 places first come, first served. Sign up online to save your seat!”";
      auditOut.innerHTML = "<span class='badge badge-warn'>2 sneaky inventions</span> Adding facts fixed the time and activity—but without the constraint, the AI still slipped in “entry is free” and “Sign up online” to sound helpful!";
    } else if (hasFacts && hasGuard && !hasFormat && !hasAudience) {
      draftOut.textContent = "“The Campus Repair Clinic is scheduled for Friday from 2 to 4 pm in Lab B. During the session, student volunteers will demonstrate techniques for mending loose notebook covers. Attendees should bring one notebook. Participation is capped at 12 places on a first-come, first-served basis.”";
      auditOut.innerHTML = "<span class='badge badge-info'>Factual, but stiff</span> Every fact is accurate and nothing is invented—yet it sounds formal and buries the action until sentence three.";
    } else if (!hasFacts && hasGuard) {
      draftOut.textContent = "“[Cannot complete: please supply the confirmed day, time, venue, activity, and any limits so I do not guess.]”";
      auditOut.innerHTML = "<span class='badge badge-info'>Blocked safely</span> A strong constraint stops the AI from guessing—which proves why the confirmed brief must go into the prompt!";
    } else {
      draftOut.textContent = "“Got a loose notebook cover? Bring one notebook to Lab B this Friday, 2–4 pm—student volunteers will show you how to mend it. 12 places, first come, first served.”";
      auditOut.innerHTML = "<span class='badge badge-ok'>Ready to verify</span> Accurate facts, zero invented fees or links, beginner-friendly tone, action up front, and under 45 words!";
    }
  }

  for (const box of Object.values(checks)) {
    box.addEventListener("change", updatePromptBuilder);
  }
  updatePromptBuilder();
}

/* Session 7 interactive script-pace & shot-budget calculator (#script-timer) */
const scriptTimer = document.querySelector("#script-timer");
if (scriptTimer) {
  const lineInput = scriptTimer.querySelector("#st-line");
  const budgetSelect = scriptTimer.querySelector("#st-budget");
  const presetSelect = scriptTimer.querySelector("#st-preset");
  const statusOut = scriptTimer.querySelector("#st-result");

  function refreshTimer() {
    const text = lineInput.value.trim();
    const words = text ? text.split(/\s+/).length : 0;
    const budget = Number(budgetSelect.value);
    const estSeconds = words ? Math.max(1, Math.round((words / 2.3) * 10) / 10) : 0;
    statusOut.classList.remove("is-right", "is-wrong");
    if (words === 0) {
      statusOut.textContent = "Type or choose a narration line to check its speaking pace.";
      return;
    }
    if (estSeconds <= budget - 1) {
      statusOut.classList.add("is-right");
      statusOut.textContent = `${words} words ≈ ${estSeconds}s spoken at a natural pace — fits inside a ${budget}s shot with room to breathe!`;
    } else if (estSeconds <= budget) {
      statusOut.textContent = `${words} words ≈ ${estSeconds}s spoken — very tight for a ${budget}s shot. Read it aloud with a stopwatch.`;
    } else {
      statusOut.classList.add("is-wrong");
      statusOut.textContent = `${words} words ≈ ${estSeconds}s spoken — overruns your ${budget}s shot! Trim words or extend the shot.`;
    }
  }

  if (presetSelect) {
    presetSelect.addEventListener("change", () => {
      if (presetSelect.value) {
        lineInput.value = presetSelect.value;
        refreshTimer();
      }
    });
  }
  lineInput.addEventListener("input", refreshTimer);
  budgetSelect.addEventListener("change", refreshTimer);
  refreshTimer();
}
