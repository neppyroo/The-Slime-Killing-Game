import * as core from "./coreMechanics.js";

// Dialogue format: [{ speaker: "Name", text: "Dialogue line" }, ...]
let lines = [];
let index = 0;
let onComplete = null;
let active = false;

export function startDialogue(dialogueLines, callback) {
    lines = dialogueLines;
    index = 0;
    onComplete = callback;
    active = true;
    if (lines.length === 0) return endDialogue();
    displayDialogue();
}

export function displayDialogue() {
    if (!active) return;
    const line = lines[index];
    const speaker = core.createText(line.speaker ? `${line.speaker}:` : "", "dialogue_speaker");
    const text = core.createText(line.text, "dialogue_text");
    const button = core.createButton("next", nextDialogue);
    core.showDisplay(speaker, text, button);
}

export function nextDialogue() {
    if (!active) return;
    index++;
    if (index >= lines.length) return endDialogue();
    displayDialogue();
}

export function endDialogue() {
    if (!active) return;
    active = false;
    const callback = onComplete;
    onComplete = null;
    core.showDisplay();
    callback?.();
}
