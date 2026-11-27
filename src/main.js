import "../styles.css";
import {
  createStudyKit,
  getFirebaseInitializationError,
  isFirebaseAIReady,
  missingFirebaseConfig
} from "./firebase-ai.js";
import {
  buildStudyPrompt,
  MAX_NOTE_CHARS,
  parseAndValidateStudyKit
} from "./prompts.js";

const elements = {
  form: document.querySelector("#study-form"),
  notes: document.querySelector("#study-notes"),
  charCount: document.querySelector("#char-count"),
  allowCloud: document.querySelector("#allow-cloud"),
  makeDeck: document.querySelector("#make-deck"),
  buttonLabel: document.querySelector("#button-label"),
  clearNotes: document.querySelector("#clear-notes"),
  loadExample: document.querySelector("#load-example"),
  status: document.querySelector("#status-message"),
  source: document.querySelector("#source-pill"),
  resultsEmpty: document.querySelector("#results-empty"),
  resultsContent: document.querySelector("#results-content"),
  flashcards: document.querySelector("#flashcards"),
  questions: document.querySelector("#practice-questions"),
  setupNotice: document.querySelector("#setup-notice"),
  setupMessage: document.querySelector("#setup-message")
};

const exampleNote = "Photosynthesis converts light energy into chemical energy in plants. Chlorophyll, found in chloroplasts, absorbs light. During the light-dependent reactions, water molecules are split and oxygen is released. The Calvin cycle uses carbon dioxide and energy carriers to build sugars. Photosynthesis takes place mainly in the leaves.";
let generating = false;

function setStatus(message, kind = "") {
  elements.status.textContent = message;
  elements.status.dataset.kind = kind;
}

function setInferenceSource(source) {
  const labels = {
    ON_DEVICE: "ON DEVICE",
    IN_CLOUD: "CLOUD FALLBACK",
    UNKNOWN: "SOURCE UNKNOWN"
  };
  const label = labels[source] ?? labels.UNKNOWN;
  elements.source.replaceChildren(document.createElement("span"), document.createTextNode(` ${label}`));
  elements.source.dataset.source = labels[source] ? source : "UNKNOWN";
}

function resetInferenceSource() {
  elements.source.replaceChildren(document.createElement("span"), document.createTextNode(" WAITING"));
  elements.source.dataset.source = "";
}

function setGenerating(value) {
  generating = value;
  elements.makeDeck.disabled = value || !isFirebaseAIReady();
  elements.buttonLabel.textContent = value
    ? "Building your recall kit…"
    : isFirebaseAIReady()
      ? "Make my recall kit"
      : "Check Firebase setup";
  elements.notes.readOnly = value;
  elements.loadExample.disabled = value;
  elements.clearNotes.disabled = value;
  elements.allowCloud.disabled = value;
}

function updateCharacterCount() {
  elements.charCount.textContent = `${elements.notes.value.length.toLocaleString()} / ${MAX_NOTE_CHARS.toLocaleString()}`;
  elements.charCount.classList.toggle("counter-warning", MAX_NOTE_CHARS - elements.notes.value.length < 300);
}

function addEvidence(parent, quote) {
  const details = document.createElement("details");
  details.className = "evidence";
  const summary = document.createElement("summary");
  summary.textContent = "View source quote";
  const blockquote = document.createElement("blockquote");
  blockquote.textContent = `“${quote}”`;
  details.append(summary, blockquote);
  parent.append(details);
}

function renderKit(kit) {
  elements.flashcards.replaceChildren();
  elements.questions.replaceChildren();

  kit.flashcards.forEach((card, index) => {
    const article = document.createElement("article");
    article.className = "flashcard";
    const number = document.createElement("span");
    number.className = "card-number";
    number.textContent = String(index + 1).padStart(2, "0");
    const front = document.createElement("h5");
    front.textContent = card.front;
    const answer = document.createElement("p");
    answer.className = "card-answer";
    answer.textContent = card.back;
    const toggle = document.createElement("button");
    toggle.className = "answer-toggle";
    toggle.type = "button";
    toggle.textContent = "Show answer";
    answer.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.addEventListener("click", () => {
      answer.hidden = !answer.hidden;
      toggle.textContent = answer.hidden ? "Show answer" : "Hide answer";
      toggle.setAttribute("aria-expanded", String(!answer.hidden));
    });
    article.append(number, front, toggle, answer);
    addEvidence(article, card.evidence);
    elements.flashcards.append(article);
  });

  kit.practiceQuestions.forEach((item, index) => {
    const row = document.createElement("li");
    const question = document.createElement("h5");
    question.textContent = item.question;
    const answer = document.createElement("p");
    answer.className = "practice-answer";
    answer.textContent = item.answer;
    const toggle = document.createElement("button");
    toggle.className = "answer-toggle";
    toggle.type = "button";
    toggle.textContent = "Reveal answer";
    answer.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.addEventListener("click", () => {
      answer.hidden = !answer.hidden;
      toggle.textContent = answer.hidden ? "Reveal answer" : "Hide answer";
      toggle.setAttribute("aria-expanded", String(!answer.hidden));
    });
    const evidence = document.createElement("div");
    addEvidence(evidence, item.evidence);
    row.append(question, toggle, answer, evidence);
    elements.questions.append(row);
  });

  elements.resultsEmpty.hidden = true;
  elements.resultsContent.hidden = false;
}

function clearResults() {
  elements.resultsContent.hidden = true;
  elements.resultsEmpty.hidden = false;
  elements.flashcards.replaceChildren();
  elements.questions.replaceChildren();
  resetInferenceSource();
}

if (!isFirebaseAIReady()) {
  elements.setupNotice.hidden = false;
  const reason = missingFirebaseConfig.length
    ? `Missing Firebase settings: ${missingFirebaseConfig.join(", ")}. Add them locally or configure the GitHub Pages build.`
    : `Firebase could not initialize: ${getFirebaseInitializationError()} Check App Check and the Firebase settings.`;
  elements.setupMessage.textContent = `${reason} This build cannot verify inference without your Firebase project settings.`;
  setStatus("Firebase AI is not configured. Your notes stay in this tab, but no model request can run yet.", "warning");
} else {
  elements.makeDeck.disabled = false;
  elements.buttonLabel.textContent = "Make my recall kit";
  setStatus("Firebase AI Logic is ready. Choose on-device-only or allow cloud fallback.", "ready");
}

elements.notes.addEventListener("input", updateCharacterCount);

elements.allowCloud.addEventListener("change", () => {
  setStatus(elements.allowCloud.checked
    ? "Cloud fallback is allowed: try on-device first; if needed, your notes may be sent to Google-hosted Gemini."
    : "On-device-only: notes will not be sent to the cloud. Supported Chrome desktop and a ready local model are required.", "ready");
});

elements.loadExample.addEventListener("click", () => {
  elements.notes.value = exampleNote;
  updateCharacterCount();
  elements.notes.focus();
  setStatus("Sample loaded. It is fictional, non-sensitive biology material.", "ready");
});

elements.clearNotes.addEventListener("click", () => {
  elements.notes.value = "";
  updateCharacterCount();
  clearResults();
  setStatus("Notes and results cleared from this tab. The browser clipboard, if used, is not affected.", "ready");
  elements.notes.focus();
});

elements.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearResults();

  let prompt;
  try {
    prompt = buildStudyPrompt(elements.notes.value);
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "Please check your notes.", "error");
    elements.notes.focus();
    return;
  }

  setGenerating(true);
  setStatus("Preparing the on-device model…");
  setInferenceSource("UNKNOWN");
  try {
    const result = await createStudyKit(prompt, elements.allowCloud.checked, (progress) => {
      setStatus(`Preparing the on-device model: ${Math.round(progress * 100)}%.`);
    });
    const kit = parseAndValidateStudyKit(result.text, elements.notes.value);
    renderKit(kit);
    setInferenceSource(result.source);
    if (result.deviceInitializationError && result.source === "IN_CLOUD") {
      setStatus("The on-device model was unavailable; the cloud fallback you allowed was used. Check the source quotes and answers.", "ready");
    } else if (result.deviceInitializationError) {
      setStatus("The on-device model could not be verified and Firebase did not confirm cloud inference. Check each quote and answer.", "warning");
    } else if (result.source === "IN_CLOUD") {
      setStatus("Created with Google-hosted Gemini using your opt-in. Check the source quotes and answers.", "ready");
    } else if (result.source === "ON_DEVICE") {
      setStatus("Created on this device. Check each source quote and answer before studying.", "ready");
    } else {
      setStatus("Created a kit, but Firebase did not report the inference source. Check each quote and answer.", "warning");
    }
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "The recall kit could not be created. Check Firebase setup and try again.", "error");
  } finally {
    setGenerating(false);
  }
});

updateCharacterCount();
