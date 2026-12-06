import * as core from "./coreMechanics.js";

// Character classad

export class Character {
    constructor(x, y, width, height, speed, health, isPlayer, hunger, imageList, angryImageList = []) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.speed = speed;
        this.health = health;
        this.isPlayer = isPlayer;
        this.hunger = hunger;
        this.moving = false;
        this.direction = "down";
        this.image = 0;
        this.frameTimer = 0;
        this.frameDelay = 0.50;

        this.wanderX = 0;
        this.wanderY = 0;
        this.wanderTimer = 0;

        this.knockbackX = 0;
        this.knockbackY = 0;
        this.knockbackTimer = 0;
        this.knockbackMultiplier = 4;

        this.aggressionTimer = 0;
        this.aggressionMultiplier = 2;
        this.touchingPlayer = false;

        this.imageList = this.loadImages(imageList);
        this.angryImageList = this.loadImages(angryImageList);
        this.isLast = false;
    }

    loadImages(paths) {
        return paths.map(path => {
            const img = new Image();
            img.src = path;
            return img;
        });
    }

    get activeImageList() {
        if (this.isLast) {
            return [this.imageList[0]]; //replace later
        }

        if (this.aggressionTimer > 0 && this.angryImageList.length > 0) {
            return this.angryImageList;
        }

        return this.imageList;
    }

    checkBoundaries() {
        this.x = Math.max(
            0,
            Math.min(this.x, core.canvas.width - this.width)
        );

        this.y = Math.max(
            0,
            Math.min(this.y, core.canvas.height - this.height)
        );
    }

    moveInDirection(dx, dy, deltaTime, multiplier = 1, blockers = [], ignoreBoundaries = false) {
        const length = Math.hypot(dx, dy);

        // normalize movement

        if (length > 0) {
            dx /= length;
            dy /= length;
        }

        const oldX = this.x;
        const oldY = this.y;

        let hitX = false;
        let hitY = false;

        // horizontal movement

        this.x += dx * this.speed * multiplier * deltaTime;

        if (this.x < 0 || this.x + this.width > core.canvas.width) {
            hitX = true;
        }

        if (!ignoreBoundaries) {
            this.checkBoundaries();
        }

        if (blockers.some(other =>
            other !== this &&
            other.health > 0 &&
            core.checkCollision(this, other)
        )) {
            this.x = oldX;
            hitX = true;
        }

        // vertical movement

        this.y += dy * this.speed * multiplier * deltaTime;

        if (this.y < 0 || this.y + this.height > core.canvas.height) {
            hitY = true;
        }

        if (!ignoreBoundaries) {
            this.checkBoundaries();
        }

        if (blockers.some(other =>
            other !== this &&
            other.health > 0 &&
            core.checkCollision(this, other)
        )) {
            this.y = oldY;
            hitY = true;
        }

        this.moving = this.x !== oldX || this.y !== oldY;

        return { hitX, hitY };
    }

    // player movement

    move(deltaTime) {
        let dx = 0;
        let dy = 0;

        if (core.keys["w"] || core.keys["arrowup"]) {
            dy -= 1;
            this.direction = "up";
        }

        if (core.keys["s"] || core.keys["arrowdown"]) {
            dy += 1;
            this.direction = "down";
        }

        if (core.keys["a"] || core.keys["arrowleft"]) {
            dx -= 1;
            this.direction = "left";
        }

        if (core.keys["d"] || core.keys["arrowright"]) {
            dx += 1;
            this.direction = "right";
        }

        this.moveInDirection(dx, dy, deltaTime);
    }

    // random enemy movement

    wander(deltaTime, blockers = []) {
        this.wanderTimer -= deltaTime;

        if (this.wanderTimer <= 0) {
            this.wanderX = Math.floor(Math.random() * 3) - 1;
            this.wanderY = Math.floor(Math.random() * 3) - 1;

            this.wanderTimer = Math.random() * 2 + 1;
        }

        const collision = this.moveInDirection(
            this.wanderX,
            this.wanderY,
            deltaTime,
            this.aggressionTimer > 0 ? this.aggressionMultiplier : 1,
            blockers
        );

        // Reverse direction when hitting something

        if (collision.hitX) {
            this.wanderX *= -1;
        }

        if (collision.hitY) {
            this.wanderY *= -1;
        }
    }

    chase(target, deltaTime, blockers = []) {
        const dx = target.x + target.width / 2 -
            (this.x + this.width / 2);

        const dy = target.y + target.height / 2 -
            (this.y + this.height / 2);

        this.moveInDirection(
            dx,
            dy,
            deltaTime,
            this.aggressionMultiplier,
            blockers
        );
    }

    knockback(attacker) {
        this.knockbackX = this.x + this.width / 2 -
            (attacker.x + attacker.width / 2);

        this.knockbackY = this.y + this.height / 2 -
            (attacker.y + attacker.height / 2);

        // Handle characters with identical positions

        if (this.knockbackX === 0 && this.knockbackY === 0) {
            this.knockbackX = 1;
        }

        this.knockbackTimer = 0.5;
    }

    updateEnemy(target, deltaTime, blockers = []) {
        if (this.health <= 0) {
            return;
        }

        this.aggressionTimer = Math.max(
            0,
            this.aggressionTimer - deltaTime
        );

        if (this.knockbackTimer > 0) {
            const knockbackTime = Math.min(
                deltaTime,
                this.knockbackTimer
            );

            this.moveInDirection(
                this.knockbackX,
                this.knockbackY,
                knockbackTime,
                this.knockbackMultiplier,
                blockers
            );

            this.knockbackTimer -= knockbackTime;

        } else if (
            this.aggressionTimer > 0 &&
            target &&
            target.health > 0
        ) {
            this.chase(target, deltaTime, blockers);

        } else {
            this.wander(deltaTime, blockers);
        }
    }

    // Sprite animation

    updateAnimation(deltaTime) {
        const frameCount = this.activeImageList.length;

        if (frameCount === 0) {
            return;
        }

        this.image %= frameCount;

        this.frameTimer += deltaTime;

        while (this.frameTimer >= this.frameDelay) {
            this.image++;
            this.frameTimer -= this.frameDelay;

            if (this.image >= frameCount) {
                this.image = 0;
            }
        }
    }


    draw() {
        const images = this.activeImageList;
        const sprite = images[this.image % images.length];

        if (this.health <= 0 && !this.isLast) {
            return;
        }

        if (sprite && sprite.complete && sprite.naturalWidth > 0) {
            core.ctx.drawImage(
                sprite,
                this.x,
                this.y,
                this.width,
                this.height
            );
        } else {
            core.ctx.fillStyle = "mediumpurple";

            core.ctx.fillRect(
                this.x,
                this.y,
                this.width,
                this.height
            );
        }

    }

    takeDamage(amount) {
        this.health = Math.max(0, this.health - amount);
    }
}

// Create fresh character instances for each battle or story.
export function createShirley(x = 100, y = 100, health = 6, isPlayer = false, hunger = 3) {
    return new Character(x, y, 32, 32, 120, health, isPlayer, hunger, [
        "assets/shirley1.png",
        "assets/shirley2.png"
    ]);
}

export function createJacob(
    x = (core.canvas.width - 32) / 2,
    y = (core.canvas.height - 32) / 2,
    health = 6
) {
    return new Character(x, y, 32, 32, 120, health, true, null, [
        "assets/jacob_temp1.png",
        "assets/jacob_temp2.png"
    ]);
}

// spawn slimes without overlapping the player or one another.
export function spawnSlimes(amount, player) {
    const slimes = [];
    let attempts = 0;

    while (amount > 0 && attempts < 1000) {
        attempts++;

        let width = 32;
        let height = 32;

        let x = Math.random() * (core.canvas.width - width);
        let y = Math.random() * (core.canvas.height - height);

        let spawnArea = { x, y, width, height };

        if (player && core.checkCollision(spawnArea, player)) {
            continue;
        }

        if (slimes.some(slime =>
            slime.health > 0 && core.checkCollision(spawnArea, slime)
        )) {
            continue;
        }

        let health = Math.floor(Math.random() * 2) + 2;
        let speed = Math.random() * 20 + 20;

        const slime = new Character(
            x,
            y,
            width,
            height,
            speed,
            health,
            false,
            null,
            [
                "assets/slime_temp1.png",
                "assets/slime_temp2.png"
            ],
            [
                "assets/angry_temp1.png",
                "assets/angry_temp2.png"
            ]
        );

        slime.frameTimer = Math.random() * slime.frameDelay;

        slimes.push(slime);
        amount--;
    }
    return slimes;
}
