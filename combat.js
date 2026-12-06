import * as core from "./coreMechanics.js";

// Default contact rules, shared by any battle that uses these mechanics.
export function resolveHit(player, enemy) {
    if (enemy.aggressionTimer > 0) {
        player.takeDamage(1);
    } else {
        enemy.takeDamage(1);
        if (enemy.health > 0) enemy.aggressionTimer = 3;
    }

    if (enemy.health > 0) {
        enemy.knockback(player)
    };
}

export function checkCombat(player, enemies, onHit = resolveHit) {
    if (player.health <= 0) return;

    for (const enemy of enemies) {
        if (enemy.health <= 0) continue;
        if (player.health <= 0) break;

        const touching = core.checkCollision(player, enemy);

        if (touching && !enemy.touchingPlayer) {
            onHit(player, enemy);

            // identify last enemy
            if (enemy.health <= 0 &&
                enemies.every(other => other.health <= 0)) {
                enemy.isLast = true;
                enemy.moving = false;
            }
        }

        enemy.touchingPlayer = touching;
    }
}

export function startBattle(player, enemies, {
    enemyLabel = "Enemies left",
    onWin,
    onRetry,
    onHit = resolveHit,
    updateEnemy = (enemy, player, deltaTime, enemies) => {
        enemy.updateEnemy(player, deltaTime, enemies);
    }
} = {}) {
    for (const enemy of enemies) enemy.touchingPlayer = false;

    const battle = {
        player,
        enemies,
        enemyLabel,
        onWin,
        onRetry,
        onHit,
        updateEnemy,
        result: null,
        displayHealth: core.createText("", "display_health"),
        displayEnemies: core.createText("", "display_slimes")
    };

    core.showDisplay(battle.displayHealth, battle.displayEnemies);
    updateBattleDisplay(battle);
    return battle;
}

export function countEnemies(battle) {
    return battle.enemies.filter(enemy => enemy.health > 0).length;
}

function updateBattleDisplay(battle) {
    const remaining = countEnemies(battle);
    core.updateDisplay(battle.displayHealth, `Health: ${battle.player.health}`);
    core.updateDisplay(battle.displayEnemies, `${battle.enemyLabel}: ${remaining}`);

    if (battle.player.health <= 0) {
        battle.result = "defeat";
        core.showButton("retry", battle.onRetry);
    } else if (remaining === 0) {
        battle.result = "victory";
        core.showButton("next level", battle.onWin);
    }
}

export function updateBattle(battle, deltaTime) {
    if (battle.result !== null) return;
    const { player, enemies } = battle;

    if (player.health > 0) {
        player.move(deltaTime);
        player.updateAnimation(deltaTime);
    }

    for (const enemy of enemies) {
        if (enemy.health <= 0) continue;
        battle.updateEnemy(enemy, player, deltaTime, enemies);
        enemy.updateAnimation(deltaTime);
    }

    checkCombat(player, enemies, battle.onHit);
    updateBattleDisplay(battle);
}

export function drawBattle(battle) {
    for (const enemy of battle.enemies) {
        enemy.draw();
    }

    battle.player.draw();
}