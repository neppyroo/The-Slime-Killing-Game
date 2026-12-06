// canvas, keyboard input, collision detection and UI.
export const canvas = document.getElementById("game");
export const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

export const keys = {};

export function checkCollision(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    keys[key] = true;

    if (key.startsWith("arrow")) {
        event.preventDefault();
    }
});

document.addEventListener("keyup", (event) => {
    keys[event.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
    for (const key in keys) {
        keys[key] = false;
    }
});

export function clearCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

// display helpers
const display = document.querySelector(".display");

export function showDisplay(...elements) {
    display.replaceChildren(...elements);
}

export function createText(text = "", className = "") {
    const element = document.createElement("span");
    element.className = className;
    element.textContent = text;
    return element;
}

export function createButton(text, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    if (onClick) button.addEventListener("click", onClick);
    return button;
}

export function showButton(text, onClick) {
    const button = createButton(text, onClick);
    showDisplay(button);
    return button;
}

export function updateDisplay(element, text) {
    if (element.textContent !== text) element.textContent = text;
}
