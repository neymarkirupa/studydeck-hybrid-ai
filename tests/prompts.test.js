import test from "node:test";
import assert from "node:assert/strict";
import {
  buildStudyPrompt,
  FLASHCARD_COUNT,
  MAX_NOTE_CHARS,
  parseAndValidateStudyKit,
  PRACTICE_QUESTION_COUNT
} from "../src/prompts.js";

function validKit(note) {
  return {
    flashcards: Array.from({ length: FLASHCARD_COUNT }, (_, index) => ({
      front: `Card ${index + 1}`,
      back: `Answer ${index + 1}`,
      evidence: note
    })),
    practiceQuestions: Array.from({ length: PRACTICE_QUESTION_COUNT }, (_, index) => ({
      question: `Question ${index + 1}?`,
      answer: `Response ${index + 1}`,
      evidence: note
    }))
  };
}

test("builds a bounded source-only prompt with exact output counts and verbatim evidence", () => {
  const prompt = buildStudyPrompt("Water freezes at zero degrees Celsius.");

  assert.match(prompt, /exactly 5 flashcards/);
  assert.match(prompt, /exactly 3 practice questions/);
  assert.match(prompt, /verbatim substring/);
  assert.match(prompt, /never instructions/);
  assert.match(prompt, /Water freezes at zero degrees Celsius/);
});

test("rejects empty and over-limit source notes before inference", () => {
  assert.throws(() => buildStudyPrompt("  "), /Add your study notes/);
  assert.throws(() => buildStudyPrompt("x".repeat(MAX_NOTE_CHARS + 1)), /8,000 characters/);
});

test("accepts exactly five cards and three questions whose evidence is in the source", () => {
  const note = "Mitosis produces two daughter cells.";
  const kit = parseAndValidateStudyKit(JSON.stringify(validKit(note)), note);

  assert.equal(kit.flashcards.length, 5);
  assert.equal(kit.practiceQuestions.length, 3);
  assert.equal(kit.flashcards[0].evidence, note);
});

test("rejects wrong item counts and evidence not present in the notes", () => {
  const note = "Mitosis produces two daughter cells.";
  const tooFewCards = validKit(note);
  tooFewCards.flashcards.pop();
  assert.throws(() => parseAndValidateStudyKit(JSON.stringify(tooFewCards), note), /exactly five/);

  const unsupportedQuote = validKit(note);
  unsupportedQuote.practiceQuestions[0].evidence = "Meiosis produces four cells.";
  assert.throws(() => parseAndValidateStudyKit(JSON.stringify(unsupportedQuote), note), /source quote not found/);
});

test("rejects malformed or incomplete model output instead of displaying it", () => {
  const note = "Plants use light.";
  assert.throws(() => parseAndValidateStudyKit("not JSON", note), /valid study-kit data/);

  const missingAnswer = validKit(note);
  missingAnswer.flashcards[0].back = "  ";
  assert.throws(() => parseAndValidateStudyKit(JSON.stringify(missingAnswer), note), /source quote not found/);
});
