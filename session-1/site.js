"use strict";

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

const tokenDemo = document.querySelector("#token-demo");

if (tokenDemo) {
  const select = tokenDemo.querySelector("#token-example");
  const output = tokenDemo.querySelector("#tokens-output");
  const illustratedSplits = {
    short: ["Open", "a", "tab", "."],
    long: ["Un", "help", "ful", "!"],
    dash: ["Room", "2", "—", "ready", "."]
  };

  function showExampleSplit() {
    const parts = illustratedSplits[select.value];
    const split = document.createElement("div");
    split.className = "token-row";
    for (const [index, part] of parts.entries()) {
      if (index > 0) split.append(" | ");
      const token = document.createElement("code");
      token.textContent = part;
      split.append(token);
    }
    output.replaceChildren(split, `${parts.length} illustrated pieces`);
  }

  select.addEventListener("change", showExampleSplit);
  showExampleSplit();
  tokenDemo.hidden = false;
}

const workbook = document.querySelector("#workbook");

if (workbook) {
  const key = "innovate-ai-tl1-draft-v1";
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
    const lines = ["INNOVATE WITH GENERATIVE AI", isDraft ? "Session 1 draft" : "Session 1 submission",
      `Student: ${student.value.trim() || "[Unanswered]"}`, ""];
    for (const section of submissionSections) {
      const sectionFields = [...section.querySelectorAll("[data-save]")];
      const exportFields = section.hasAttribute("data-optional")
        ? sectionFields.filter((field) => field.value.trim())
        : sectionFields;
      if (!exportFields.length) continue;
      lines.push(section.querySelector("h2, summary").textContent, "");
      for (const field of exportFields) {
        lines.push(field.dataset.label, field.value.trim() || "[Unanswered]", "");
      }
    }
    lines.push("Exit ticket", document.querySelector("#exit-note").value.trim() || "[Unanswered]", "");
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
    const suffix = student.value.trim().replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 36);
    const file = new Blob(["\uFEFF", formatSubmission(isDraft)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    const fileType = isDraft ? "Session-1-draft" : "Session-1";
    link.download = `${fileType}${suffix ? `-${suffix}` : ""}.txt`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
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

  function revealLinkedTask() {
    const target = document.getElementById(window.location.hash.slice(1));
    if (target instanceof HTMLDetailsElement && target.hasAttribute("data-optional")) {
      target.open = true;
    }
  }

  window.addEventListener("hashchange", revealLinkedTask);
  revealLinkedTask();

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
  });
}

const copyButton = document.querySelector("#copy-prompt");

if (copyButton) {
  copyButton.addEventListener("click", async () => {
    const prompt = document.querySelector("#prompt-text");
    const status = document.querySelector("#copy-status");
    try {
      await navigator.clipboard.writeText(prompt.textContent);
      status.textContent = "Teaching prompt copied.";
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(prompt);
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = "Prompt selected. Press Ctrl+C or Command+C to copy.";
    }
  });
}
