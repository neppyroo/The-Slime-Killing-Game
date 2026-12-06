import * as core from "./coreMechanics.js";
import * as characters from "./characters.js";
import * as combat from "./combat.js";
import * as dialogue from "./dialogue.js";
import * as choices from "./choices.js";

let lastTime = 0;
let currentMode = "battle";
let currentBattle = null;

let zoomTimer = 0;
const zoomDuration = 4;
const targetZoom = 4;

// Keep story progress and characters
export const gameState = {
    shirley: characters.createShirley(),
    day: 1,
    choices: []
};

// Change battle
export function startBattle(player, enemies, options) {
    currentMode = "battle";
    currentBattle = combat.startBattle(player, enemies, options);
    return currentBattle;
}

export function startIntro() {
    const jacob = characters.createJacob();
    const slimes = characters.spawnSlimes(10, jacob);

    return startBattle(jacob, slimes, {
        enemyLabel: "Slimes left",

        onRetry: () => window.location.reload(),

        onWin: () => {
            core.showDisplay();
            currentMode = "introExit";
        }
    });
}

// Scenes
export function startDialogue(lines, onComplete) {
    currentMode = "dialogue";
    dialogue.startDialogue(lines, onComplete);
}

export function startChoice(choice, onComplete) {
    currentMode = "choice";
    choices.showChoice(choice, gameState, (next, option, index) => {
        gameState.choices.push(index);
        onComplete?.(next, option, index);
    });
}

// Jacob walks off-screen
function updateIntroExit(deltaTime) {
    const jacob = currentBattle.player;

    jacob.direction = "right";
    jacob.moveInDirection(1, 0, deltaTime, 1, [], true);
    jacob.updateAnimation(deltaTime);

    if (jacob.x >= core.canvas.width) {
        jacob.moving = false;
        zoomTimer = 0;
        currentMode = "slimeZoom";
    }
}

// zoom in on the last dead slime
function drawSlimeZoom(deltaTime) {
    const slime = currentBattle.enemies.find(enemy => enemy.isLast);

    if (!slime) {
        currentMode = "idle";
        return;
    }

    zoomTimer = Math.min(zoomTimer + deltaTime, zoomDuration);

    const progress = zoomTimer / zoomDuration;
    const t = progress * progress * (3 - 2 * progress);

    const zoom = 1 + (targetZoom - 1) * t;

    const targetX = slime.x + slime.width / 2;
    const targetY = slime.y + slime.height / 2;

    const centerX = core.canvas.width / 2;
    const centerY = core.canvas.height / 2;

    const screenX = targetX + (centerX - targetX) * t;
    const screenY = targetY + (centerY - targetY) * t;

    core.clearCanvas();
    core.ctx.save();

    core.ctx.translate(screenX, screenY);
    core.ctx.scale(zoom, zoom);
    core.ctx.translate(-targetX, -targetY);

    slime.draw();

    core.ctx.restore();
}

function gameLoop(currentTime) {
    let deltaTime = lastTime === 0
        ? 0
        : (currentTime - lastTime) / 1000;

    lastTime = currentTime;
    deltaTime = Math.min(deltaTime, 0.05);

    if (currentMode === "battle" && currentBattle) {
        combat.updateBattle(currentBattle, deltaTime);
        core.clearCanvas();
        combat.drawBattle(currentBattle);
    }

    else if (currentMode === "introExit") {
        updateIntroExit(deltaTime);
        core.clearCanvas();
        combat.drawBattle(currentBattle);
    }

    else if (currentMode === "slimeZoom") {
        drawSlimeZoom(deltaTime);
    }

    requestAnimationFrame(gameLoop);
}

startIntro();
requestAnimationFrame(gameLoop);
