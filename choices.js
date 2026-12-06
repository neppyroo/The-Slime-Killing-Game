import * as core from "./coreMechanics.js";

// story choices here
// { text: "Option", consequence: (state) => { state.shirley.hunger -= 1; } }
// consequences can also return the ID of the next choice or scene.
export const choiceData = {};

let activeChoice = null;

export function showChoice(choice, state, onComplete) {
    // Each display has its own identity, preventing stale clicks or double choices.
    const session = { choice, state, onComplete };
    activeChoice = session;

    const question = core.createText(choice.question, "choice_question");
    const buttons = choice.options.map((option, index) =>
        core.createButton(option.text, () => {
            if (activeChoice === session) selectChoice(index);
        })
    );

    core.showDisplay(question, ...buttons);
}

export function selectChoice(index) {
    if (!activeChoice) return;
    const { choice, state, onComplete } = activeChoice;
    const option = choice.options[index];
    if (!option) return;

    activeChoice = null;
    core.showDisplay();
    const next = option.consequence?.(state);
    onComplete?.(next, option, index);
    return next;
}
