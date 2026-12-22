// Canvas and HUD elements
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const levelValue = document.getElementById("levelValue");
const scoreValue = document.getElementById("scoreValue");
const timerValue = document.getElementById("timerValue");
const levelsBtn = document.getElementById("levelsBtn");
const restartBtn = document.getElementById("restartBtn");
const nextLevelBtn = document.getElementById("nextLevelBtn");
const levelSelectOverlay = document.getElementById("levelSelectOverlay");
const levelGrid = document.getElementById("levelGrid");
const backToGameBtn = document.getElementById("backToGameBtn");

// Keep pixel art crisp
ctx.imageSmoothingEnabled = false;

const GROUND_Y = 340;

let animationFrameId = null;
let currentLevel = 1;
let unlockedLevel = 1;
let bridgeStage = 0; // Level 2: 0 = first gap, 1 = second gap
let score = 0;
let timeRemaining = 60;
let lastSecondTime = 0;
let gameState = "playing"; // "playing" | "crossing" | "won" | "gameover"
let gameOverReason = "";

function addScore(points) {
    score += points;
    scoreValue.textContent = String(score);
}

// Level 2 moving swamp hazards
const swampHazards = [
    { x: 430, y: GROUND_Y - 14, w: 22, h: 14, minX: 410, maxX: 495, speed: 1.2 },
    { x: 720, y: GROUND_Y - 14, w: 22, h: 14, minX: 705, maxX: 810, speed: 1.4 }
];

// Level 3+ moving goblin patrol obstacles
const ruinsPatrols = [
    { x: 430, y: GROUND_Y - 26, w: 20, h: 26, minX: 410, maxX: 495, speed: 1.5 },
    { x: 730, y: GROUND_Y - 26, w: 20, h: 26, minX: 705, maxX: 810, speed: 1.8 }
];

// Goblin state & keyboard input
const goblin = {
    x: 235,
    y: GROUND_Y,
    vy: 0,
    speed: 3,
    gravity: 0.5,
    jumpStrength: -10.5,
    isOnGround: true,
    facing: 1, // 1 = right, -1 = left
    minX: 22,
    maxX: 298
};

const keys = {
    ArrowLeft: false,
    ArrowRight: false,
    Space: false
};

// Temporary wooden bridge state
const bridge = {
    startX: 320,
    y: GROUND_Y,
    length: 0,
    minValidLength: 260,
    maxValidLength: 320,
    maxLength: 380,
    growSpeed: 3.5,
    angle: -Math.PI / 2, // -90deg (vertical) -> 0deg (horizontal)
    rotateSpeed: 0.08,
    state: "idle", // "idle" | "growing" | "rotating" | "placed"
    placedTimer: 0,
    maxPlacedFrames: 300 // ~5 seconds
};

// River ripple state for flowing water effect
const riverRipples = [
    { x: 330, y: 392, w: 36, speed: 0.35 },
    { x: 420, y: 406, w: 48, speed: 0.28 },
    { x: 505, y: 388, w: 32, speed: 0.42 },
    { x: 360, y: 430, w: 44, speed: 0.30 },
    { x: 455, y: 446, w: 52, speed: 0.25 },
    { x: 335, y: 468, w: 38, speed: 0.38 },
    { x: 490, y: 472, w: 42, speed: 0.32 },
    { x: 405, y: 486, w: 30, speed: 0.40 }
];

// Small water sparkles
const waterSparkles = [
    { x: 350, y: 380, phase: 0.0 },
    { x: 410, y: 396, phase: 1.4 },
    { x: 475, y: 378, phase: 2.8 },
    { x: 535, y: 412, phase: 0.7 },
    { x: 385, y: 440, phase: 2.1 },
    { x: 460, y: 458, phase: 3.5 },
    { x: 520, y: 435, phase: 4.2 },
    { x: 345, y: 476, phase: 1.9 }
];

// Gently drifting forest leaves
const driftingLeaves = [
    { x: 110, y: 210, speedX: 0.25, speedY: 0.18, phase: 0.2, color: "#48a352" },
    { x: 220, y: 170, speedX: 0.20, speedY: 0.15, phase: 1.5, color: "#6ec476" },
    { x: 700, y: 195, speedX: -0.22, speedY: 0.16, phase: 2.4, color: "#48a352" },
    { x: 810, y: 150, speedX: -0.18, speedY: 0.20, phase: 3.8, color: "#e6b84c" },
    { x: 450, y: 230, speedX: 0.15, speedY: 0.14, phase: 4.6, color: "#6ec476" }
];

// Helper to draw a crisp pixel-aligned rectangle
function pxRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// 1. Fantasy twilight sky, moon, and stars
function drawSky() {
    const bands = [
        { y: 0, h: 70, color: "#0b1524" },
        { y: 70, h: 70, color: "#112136" },
        { y: 140, h: 70, color: "#172d44" },
        { y: 210, h: 70, color: "#1e3b52" },
        { y: 280, h: 80, color: "#264b5e" }
    ];
    bands.forEach((b) => pxRect(0, b.y, canvas.width, b.h, b.color));

    const stars = [
        [80, 40, 3], [160, 85, 2], [245, 32, 3], [330, 68, 2],
        [430, 28, 3], [520, 55, 2], [610, 42, 3], [820, 50, 2],
        [860, 95, 3], [115, 130, 2], [475, 105, 2]
    ];
    stars.forEach(([sx, sy, size]) => pxRect(sx, sy, size, size, "#f3e5c8"));

    pxRect(700, 48, 64, 64, "rgba(243, 229, 200, 0.14)");
    pxRect(708, 56, 48, 48, "rgba(243, 229, 200, 0.25)");
    pxRect(716, 64, 32, 32, "#f3e5c8");
    pxRect(722, 70, 8, 8, "#e2cfa8");
    pxRect(734, 80, 6, 6, "#e2cfa8");
}

// 2. Distant pixel-art mountains
function drawMountains() {
    const peaks = [
        { x: 0, baseY: 340, w: 220, h: 150, color: "#1a2a3a", highlight: "#294157" },
        { x: 160, baseY: 340, w: 260, h: 185, color: "#162433", highlight: "#243a4f" },
        { x: 370, baseY: 340, w: 240, h: 145, color: "#1a2a3a", highlight: "#294157" },
        { x: 540, baseY: 340, w: 250, h: 195, color: "#14212e", highlight: "#22364a" },
        { x: 720, baseY: 340, w: 220, h: 160, color: "#1a2a3a", highlight: "#294157" }
    ];

    peaks.forEach((p) => {
        const steps = 16;
        const stepH = p.h / steps;
        for (let i = 0; i < steps; i++) {
            const ratio = (i + 1) / steps;
            const rowW = p.w * ratio;
            const rowX = p.x + (p.w - rowW) / 2;
            const rowY = p.baseY - p.h + i * stepH;
            pxRect(rowX, rowY, rowW, stepH + 1, p.color);
            pxRect(rowX + rowW * 0.55, rowY, rowW * 0.45, stepH + 1, p.highlight);
        }
    });
}

// 3. Distant forest treeline
function drawBackgroundTreeline() {
    for (let x = 0; x < canvas.width; x += 28) {
        const h = 44 + ((x * 17) % 28);
        pxRect(x, 340 - h, 24, h, "#0e2419");
        pxRect(x + 4, 340 - h - 10, 16, 12, "#133022");
    }
}

// 4. Flowing blue river with ripples and sparkles
function drawRiver(time) {
    const riverX = 310;
    const riverW = 280;
    const waterTop = 368;
    const waterH = canvas.height - waterTop;

    // Deep water base
    pxRect(riverX, waterTop, riverW, waterH, "#144b7a");
    // Mid-tone water band
    pxRect(riverX, waterTop + 8, riverW, 24, "#1d659e");
    // Gentle surface shimmer
    const waveShift = Math.sin(time * 0.003) * 2;
    pxRect(riverX, waterTop + waveShift * 0.4, riverW, 6, "#4da6d9");

    // Flowing pixel water ripples
    riverRipples.forEach((r) => {
        r.x += r.speed;
        if (r.x > riverX + riverW) {
            r.x = riverX - r.w;
        }
        const visibleX = Math.max(r.x, riverX);
        const visibleEnd = Math.min(r.x + r.w, riverX + riverW);
        const visibleW = visibleEnd - visibleX;
        if (visibleW > 0) {
            pxRect(visibleX, r.y, visibleW, 4, "#6ec4f0");
        }
    });

    // Small twinkling water sparkles
    waterSparkles.forEach((s) => {
        const glow = (Math.sin(time * 0.004 + s.phase) + 1) * 0.5;
        if (glow > 0.35) {
            ctx.fillStyle = `rgba(243, 248, 255, ${(glow * 0.85).toFixed(2)})`;
            ctx.fillRect(s.x, s.y, 4, 4);
            if (glow > 0.75) {
                ctx.fillRect(s.x - 2, s.y + 1, 8, 2);
                ctx.fillRect(s.x + 1, s.y - 2, 2, 8);
            }
        }
    });
}

// 5. Grassy platforms on both sides
function drawPlatform(x, y, w) {
    const h = canvas.height - y;

    pxRect(x, y + 16, w, h - 16, "#4a301d");
    pxRect(x, y + 16, w, 10, "#382314");

    for (let bx = x + 12; bx < x + w - 20; bx += 36) {
        pxRect(bx, y + 36, 18, 10, "#5c3c24");
        pxRect(bx + 14, y + 64, 22, 12, "#3b2516");
        pxRect(bx + 4, y + 98, 16, 10, "#5c3c24");
    }

    pxRect(x, y, w, 16, "#2e7d32");
    pxRect(x, y, w, 6, "#4caf50");

    for (let gx = x + 6; gx < x + w - 10; gx += 18) {
        pxRect(gx, y + 16, 8, 6, "#2e7d32");
    }
}

// 6. Pixel-art trees with gently swaying leaves
function drawTree(x, groundY, scale, time, phase) {
    const s = scale;
    const sway = Math.sin(time * 0.002 + phase) * 2.5;

    // Trunk
    pxRect(x - 8 * s, groundY - 56 * s, 16 * s, 56 * s, "#5c3a21");
    pxRect(x - 2 * s, groundY - 56 * s, 6 * s, 56 * s, "#754c29");

    // Layered pixel foliage with gentle breeze sway
    pxRect(x - 34 * s + sway * 0.4, groundY - 82 * s, 68 * s, 32 * s, "#1b4d23");
    pxRect(x - 26 * s + sway * 0.7, groundY - 106 * s, 52 * s, 30 * s, "#24662e");
    pxRect(x - 16 * s + sway, groundY - 124 * s, 32 * s, 22 * s, "#31823c");
    pxRect(x - 12 * s + sway, groundY - 118 * s, 14 * s, 10 * s, "#48a352");
}

// 7. Pixel-art bushes
function drawBush(x, groundY) {
    pxRect(x - 20, groundY - 18, 40, 18, "#1e5927");
    pxRect(x - 14, groundY - 26, 28, 12, "#2b7836");
    pxRect(x - 8, groundY - 22, 8, 6, "#48a352");
    pxRect(x - 10, groundY - 12, 4, 4, "#e6b84c");
    pxRect(x + 6, groundY - 16, 4, 4, "#e6b84c");
}

// 8. Pixel-art rocks
function drawRock(x, groundY, size = 1) {
    const w = 28 * size;
    const h = 16 * size;
    pxRect(x, groundY - h, w, h, "#5a6570");
    pxRect(x + 4 * size, groundY - h - 4 * size, w - 10 * size, 6 * size, "#788591");
    pxRect(x + 4 * size, groundY - h + 2 * size, 8 * size, 4 * size, "#9aa6b2");
}

// 9. Cute green goblin player character (pixel art with idle breathing & blinking)
function drawGoblin(x, groundY, time = 0) {
    // Gentle breathing offset for upper body (feet stay planted)
    const breath = Math.round((Math.sin(time * 0.004) + 1) * 0.75);
    // Periodic eye blink every ~3.5 seconds
    const blinkCycle = time % 3500;
    const isBlinking = blinkCycle > 3360;

    // Feet / boots (fixed on ground)
    pxRect(x - 10, groundY - 6, 8, 6, "#3b2314");
    pxRect(x + 2, groundY - 6, 8, 6, "#3b2314");

    // Legs
    pxRect(x - 8, groundY - 12, 6, 6, "#4f8f3d");
    pxRect(x + 2, groundY - 12, 6, 6, "#4f8f3d");

    // Fantasy tunic / clothes
    pxRect(x - 12, groundY - 28 + breath, 24, 16, "#7a4e2d");
    pxRect(x - 10, groundY - 26 + breath, 20, 12, "#94613b");
    // Belt & gold buckle
    pxRect(x - 12, groundY - 18 + breath, 24, 4, "#3b2314");
    pxRect(x - 2, groundY - 18 + breath, 6, 4, "#e6b84c");

    // Arms
    pxRect(x - 16, groundY - 26 + breath, 4, 10, "#5ea847");
    pxRect(x + 12, groundY - 26 + breath, 4, 10, "#5ea847");

    // Pointy goblin ears
    pxRect(x - 18, groundY - 40 + breath, 6, 6, "#4f8f3d");
    pxRect(x - 22, groundY - 42 + breath, 4, 4, "#5ea847");
    pxRect(x + 12, groundY - 40 + breath, 6, 6, "#4f8f3d");
    pxRect(x + 18, groundY - 42 + breath, 4, 4, "#5ea847");

    // Head
    pxRect(x - 12, groundY - 46 + breath, 24, 18, "#5ea847");
    pxRect(x - 10, groundY - 48 + breath, 20, 4, "#74c259");

    // Cute eyes (open or blinking, facing movement direction)
    const eyeOffset = goblin.facing === 1 ? 0 : -4;
    if (isBlinking) {
        pxRect(x - 4 + eyeOffset, groundY - 38 + breath, 6, 2, "#2c5421");
        pxRect(x + 4 + eyeOffset, groundY - 38 + breath, 6, 2, "#2c5421");
    } else {
        pxRect(x - 4 + eyeOffset, groundY - 41 + breath, 6, 6, "#ffffff");
        pxRect(x + 4 + eyeOffset, groundY - 41 + breath, 6, 6, "#ffffff");
        const pupilShift = goblin.facing === 1 ? 3 : 0;
        pxRect(x - 4 + eyeOffset + pupilShift, groundY - 39 + breath, 3, 4, "#141a14");
        pxRect(x + 4 + eyeOffset + pupilShift, groundY - 39 + breath, 3, 4, "#141a14");
    }

    // Tiny nose & smile
    pxRect(x + 1, groundY - 35 + breath, 3, 2, "#3f7a30");
    pxRect(x - 2, groundY - 32 + breath, 6, 2, "#2c5421");
}

// 10. Temporary wooden bridge & visual length indicator
function drawBridge() {
    if (bridge.length <= 0) return;

    const bx = bridge.startX;
    const by = bridge.y;
    const bw = bridge.length;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(bridge.angle);

    // Wooden plank body (drawn from pivot 0,0 along +X)
    pxRect(0, 0, bw, 10, "#7a4e2d");
    pxRect(0, 0, bw, 4, "#94613b");
    pxRect(0, 8, bw, 2, "#4a301d");

    // Pixel plank dividers
    for (let px = 16; px < bw - 4; px += 16) {
        pxRect(px, 1, 2, 8, "#4a301d");
    }
    ctx.restore();

    // Visual bridge length badge
    const isConnected =
        bridge.state === "placed" &&
        bw >= bridge.minValidLength &&
        bw <= bridge.maxValidLength;
    const label = isConnected
        ? `Bridge: ${Math.round(bw)}px (Connected!)`
        : `Bridge: ${Math.round(bw)}px`;
    const badgeX = bx + (bridge.state === "growing" ? 0 : bw / 2);
    const badgeY = bridge.state === "growing" ? by - bw - 18 : by - 18;

    ctx.font = "bold 13px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const textW = ctx.measureText(label).width + 14;
    pxRect(badgeX - textW / 2, badgeY - 11, textW, 22, "rgba(11, 25, 18, 0.8)");
    ctx.fillStyle = isConnected ? "#6ec476" : "#e6b84c";
    ctx.fillText(label, badgeX, badgeY);
}

// Starting point & destination markers
function drawMarkers(time) {
    // Start sign on left platform (x = 195)
    pxRect(193, GROUND_Y - 28, 4, 28, "#5c3a21");
    pxRect(181, GROUND_Y - 38, 28, 12, "#7a4e2d");
    ctx.font = "bold 9px Georgia, serif";
    ctx.fillStyle = "#f3e5c8";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("START", 195, GROUND_Y - 32);

    // Destination flag on right platform
    const goalX = currentLevel === 1 ? 640 : 770;
    const wave = Math.sin(time * 0.006) * 2;
    pxRect(goalX - 2, GROUND_Y - 46, 4, 46, "#e6b84c");
    pxRect(goalX + 2, GROUND_Y - 44 + wave * 0.3, 24, 14, "#2e7d32");
    pxRect(goalX + 4, GROUND_Y - 42 + wave * 0.3, 20, 10, "#4caf50");
    ctx.font = "bold 10px Georgia, serif";
    ctx.fillStyle = "#e6b84c";
    ctx.fillText("GOAL", goalX, GROUND_Y - 54);
}

// 11. Gently drifting leaves in the forest air
function drawDriftingLeaves(time) {
    driftingLeaves.forEach((leaf) => {
        leaf.x += leaf.speedX + Math.sin(time * 0.002 + leaf.phase) * 0.15;
        leaf.y += leaf.speedY;

        if (leaf.y > 345) {
            leaf.y = 140;
            leaf.x = (leaf.x + 180) % canvas.width;
        }
        if (leaf.x < 0) leaf.x = canvas.width;
        if (leaf.x > canvas.width) leaf.x = 0;

        pxRect(leaf.x, leaf.y, 4, 4, leaf.color);
    });
}

// Level 2: Muddy swamp water & floating logs
function drawSwampWater(time) {
    const waterTop = 368;
    const waterH = canvas.height - waterTop;
    pxRect(0, waterTop, canvas.width, waterH, "#2d361c");
    pxRect(0, waterTop + 8, canvas.width, 22, "#3c4726");
    pxRect(0, waterTop, canvas.width, 6, "#5a6939");

    // Floating logs in the swamp
    const logs = [
        { x: 265, y: 382, w: 54, phase: 0 },
        { x: 565, y: 392, w: 58, phase: 2.1 }
    ];
    logs.forEach((log) => {
        const bob = Math.sin(time * 0.003 + log.phase) * 2;
        pxRect(log.x, log.y + bob, log.w, 12, "#4a301d");
        pxRect(log.x + 2, log.y + 2 + bob, log.w - 4, 4, "#6b472b");
    });
}

// Level 2: Moving swamp hazards
function drawSwampHazards() {
    if (currentLevel !== 2) return;
    swampHazards.forEach((h) => {
        pxRect(h.x, h.y, h.w, h.h, "#6b2d5c");
        pxRect(h.x + 3, h.y - 3, h.w - 6, 4, "#8c3b78");
        pxRect(h.x + 4, h.y + 3, 4, 4, "#e6b84c");
        pxRect(h.x + h.w - 8, h.y + 3, 4, 4, "#e6b84c");
    });
}

// Level 3: Ancient castle background, broken stone platforms, and waterfalls
function drawAncientCastle() {
    // Distant castle silhouette
    pxRect(310, 175, 280, 165, "#1b1f29");
    // Left & right towers
    pxRect(290, 130, 56, 210, "#232836");
    pxRect(554, 130, 56, 210, "#232836");
    // Battlements
    for (let bx = 290; bx < 346; bx += 14) pxRect(bx, 118, 8, 12, "#232836");
    for (let bx = 554; bx < 610; bx += 14) pxRect(bx, 118, 8, 12, "#232836");
    for (let bx = 350; bx < 550; bx += 20) pxRect(bx, 163, 12, 12, "#1b1f29");
    // Mysterious glowing windows
    pxRect(312, 165, 10, 16, "#4da6d9");
    pxRect(576, 165, 10, 16, "#4da6d9");
    pxRect(442, 210, 16, 24, "#e6b84c");
}

function drawWaterfall(x, y, w, h, time) {
    pxRect(x, y, w, h, "#1d659e");
    const shift = (time * 0.08) % 16;
    for (let wy = y + shift; wy < y + h - 6; wy += 16) {
        pxRect(x + 3, wy, w - 6, 6, "#6ec4f0");
    }
    pxRect(x - 4, y + h - 6, w + 8, 6, "#a8e0ff");
}

function drawStonePlatform(x, y, w) {
    const h = canvas.height - y;
    pxRect(x, y + 12, w, h - 12, "#323742");
    pxRect(x, y, w, 12, "#545b6b");
    pxRect(x, y, w, 4, "#737c91");
    for (let sx = x + 10; sx < x + w - 20; sx += 32) {
        pxRect(sx, y + 24, 20, 10, "#434957");
        pxRect(sx + 12, y + 54, 18, 12, "#252933");
    }
}

function drawRuinsPatrols() {
    if (currentLevel < 3) return;
    ruinsPatrols.forEach((p) => {
        pxRect(p.x, p.y + 8, p.w, 18, "#434957"); // Armor
        pxRect(p.x + 2, p.y, p.w - 4, 10, "#4f8f3d"); // Goblin head
        pxRect(p.x + 4, p.y + 3, 4, 3, "#e66b4c"); // Glowing red eye
        pxRect(p.x + p.w - 8, p.y + 3, 4, 3, "#e66b4c");
    });
}

// Render the animated 2D fantasy forest / swamp / ruins scene
function drawScene(time = 0) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawSky();
    drawMountains();
    drawBackgroundTreeline();

    const groundY = 340;

    if (currentLevel === 1) {
        drawRiver(time);
        drawPlatform(0, groundY, 320);
        drawPlatform(580, groundY, 320);
        drawBridge();

        drawTree(75, groundY, 1.05, time, 0.0);
        drawTree(195, groundY, 0.9, time, 1.2);
        drawBush(135, groundY);
        drawBush(265, groundY);
        drawRock(285, groundY, 0.9);
        drawRock(25, groundY, 0.8);

        drawTree(705, groundY, 0.95, time, 2.1);
        drawTree(825, groundY, 1.1, time, 3.4);
        drawBush(635, groundY);
        drawBush(765, groundY);
        drawRock(590, groundY, 0.95);
        drawRock(860, groundY, 0.75);
    } else if (currentLevel === 3) {
        drawAncientCastle();
        drawRiver(time);
        drawWaterfall(355, 220, 22, 150, time);
        drawWaterfall(525, 240, 18, 130, time);
        drawStonePlatform(0, groundY, 220);
        drawStonePlatform(400, groundY, 120);
        drawStonePlatform(700, groundY, 200);
        drawBridge();

        drawRock(55, groundY, 1.0);
        drawRock(145, groundY, 0.8);
        drawRock(735, groundY, 0.9);
        drawRock(830, groundY, 1.05);
        drawRuinsPatrols();
    } else {
        drawSwampWater(time);
        drawPlatform(0, groundY, 220);
        drawPlatform(400, groundY, 120);
        drawPlatform(700, groundY, 200);
        drawBridge();

        drawTree(65, groundY, 1.0, time, 0.5);
        drawTree(835, groundY, 1.05, time, 2.2);
        drawRock(140, groundY, 0.85);
        drawRock(730, groundY, 0.85);
        drawSwampHazards();
    }

    drawMarkers(time);

    // Cute green goblin
    drawGoblin(goblin.x, goblin.y, time);

    drawDriftingLeaves(time);

    // Level title & two-step instruction banner
    if (gameState === "playing" || gameState === "crossing") {
        pxRect(16, 14, 240, 28, "rgba(11, 25, 18, 0.78)");
        ctx.font = "bold 14px Georgia, serif";
        ctx.fillStyle = "#e6b84c";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(
            `Level ${currentLevel} – ${levelNames[currentLevel - 1]}`,
            26,
            28
        );

        if (gameState === "playing") {
            const tip = "Step 1: Hold SPACE to grow bridge  |  Step 2: Release SPACE to place";
            ctx.font = "13px Georgia, serif";
            const tipW = ctx.measureText(tip).width + 24;
            pxRect(canvas.width / 2 - tipW / 2, 50, tipW, 24, "rgba(11, 25, 18, 0.78)");
            ctx.fillStyle = "#f3e5c8";
            ctx.textAlign = "center";
            ctx.fillText(tip, canvas.width / 2, 62);
        }
    }

    // Win / Game Over overlay
    if (gameState === "won") {
        pxRect(0, 0, canvas.width, canvas.height, "rgba(7, 16, 11, 0.72)");

        // Celebration pixel sparkles / confetti
        for (let i = 0; i < 18; i++) {
            const sx = ((i * 97 + time * 0.04) % (canvas.width - 40)) + 20;
            const sy = ((i * 53 + time * 0.06) % (canvas.height - 40)) + 20;
            const colors = ["#e6b84c", "#6ec476", "#f3e5c8", "#4da6d9"];
            pxRect(sx, sy, 6, 6, colors[i % colors.length]);
        }

        // Fantasy victory card
        pxRect(220, 140, 460, 200, "#142b1f");
        pxRect(224, 144, 452, 192, "#1c3b2b");
        ctx.strokeStyle = "#e6b84c";
        ctx.lineWidth = 3;
        ctx.strokeRect(220, 140, 460, 200);

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "bold 36px Georgia, serif";
        ctx.fillStyle = "#e6b84c";
        ctx.fillText("LEVEL COMPLETED!", canvas.width / 2, 195);

        ctx.font = "bold 22px Georgia, serif";
        ctx.fillStyle = "#6ec476";
        ctx.fillText(`Final Score: ${score}`, canvas.width / 2, 245);

        ctx.font = "16px Georgia, serif";
        ctx.fillStyle = "#f3e5c8";
        ctx.fillText(
            "Click Next Level below to continue!",
            canvas.width / 2,
            292
        );
    } else if (gameState === "gameover") {
        pxRect(0, 0, canvas.width, canvas.height, "rgba(7, 16, 11, 0.78)");

        // Fantasy Game Over card
        pxRect(220, 115, 460, 260, "#2c1d12");
        pxRect(224, 119, 452, 252, "#1a120c");
        ctx.strokeStyle = "#e66b4c";
        ctx.lineWidth = 3;
        ctx.strokeRect(220, 115, 460, 260);

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "bold 36px Georgia, serif";
        ctx.fillStyle = "#e66b4c";
        ctx.fillText("GAME OVER", canvas.width / 2, 155);

        // Sad goblin pixel-art illustration
        const gx = canvas.width / 2;
        const gy = 218;
        // Droopy ears
        pxRect(gx - 24, gy - 6, 8, 6, "#4f8f3d");
        pxRect(gx + 16, gy - 6, 8, 6, "#4f8f3d");
        // Head
        pxRect(gx - 16, gy - 16, 32, 24, "#5ea847");
        // Sad eyes + tiny tear
        pxRect(gx - 9, gy - 8, 6, 4, "#141a14");
        pxRect(gx + 3, gy - 8, 6, 4, "#141a14");
        pxRect(gx - 8, gy - 2, 3, 4, "#6ec4f0");
        // Sad frown
        pxRect(gx - 6, gy + 3, 12, 2, "#2c5421");
        pxRect(gx - 8, gy + 5, 3, 2, "#2c5421");
        pxRect(gx + 5, gy + 5, 3, 2, "#2c5421");

        ctx.font = "bold 20px Georgia, serif";
        ctx.fillStyle = "#e6b84c";
        ctx.fillText(`Final Score: ${score}`, canvas.width / 2, 272);

        ctx.font = "15px Georgia, serif";
        ctx.fillStyle = "#f3e5c8";
        ctx.fillText(gameOverReason || "Better luck next time!", canvas.width / 2, 305);
        ctx.fillStyle = "#b88b2e";
        ctx.fillText("Click Restart below to try again.", canvas.width / 2, 338);
    }
}

// Check if the goblin is supported by the left platform, right platform, or placed bridge
function isSupportedBySurface(x) {
    const onLeftPlatform =
        currentLevel === 1 ? x >= 0 && x <= 320 : x >= 0 && x <= 220;
    const onMiddlePlatform =
        currentLevel === 2 && x >= 400 && x <= 520;
    const onRightPlatform =
        currentLevel === 1 ? x >= 580 && x <= 900 : x >= 700 && x <= 900;
    const onPlacedBridge =
        bridge.state === "placed" &&
        x >= bridge.startX &&
        x <= bridge.startX + bridge.length;

    return onLeftPlatform || onMiddlePlatform || onRightPlatform || onPlacedBridge;
}

// Update goblin position with platform & bridge collision detection
function updateGoblin() {
    if (gameState === "crossing") {
        const isValid =
            bridge.length >= bridge.minValidLength &&
            bridge.length <= bridge.maxValidLength;

        goblin.facing = 1;
        goblin.x += 2.6;

        if (isValid) {
            const targetX =
                currentLevel === 1
                    ? 640
                    : bridgeStage === 0
                    ? 450
                    : 770;
            if (goblin.x >= targetX) {
                goblin.x = targetX;
                if (currentLevel === 2 && bridgeStage === 0) {
                    addScore(100);
                    bridgeStage = 1;
                    bridge.startX = 520;
                    bridge.length = 0;
                    bridge.angle = -Math.PI / 2;
                    bridge.state = "idle";
                    gameState = "playing";
                } else {
                    addScore(100);
                    gameState = "won";
                    unlockedLevel = Math.max(unlockedLevel, Math.min(5, currentLevel + 1));
                    nextLevelBtn.hidden = currentLevel >= 5;
                }
            }
        } else {
            const fallX =
                bridge.length < bridge.minValidLength
                    ? bridge.startX + bridge.length + 6
                    : bridge.startX + bridge.length - 10;
            if (goblin.x >= fallX) {
                goblin.vy += goblin.gravity;
                goblin.y += goblin.vy;
                if (goblin.y > canvas.height + 40) {
                    gameOverReason =
                        bridge.length < bridge.minValidLength
                            ? "Bridge was too short!"
                            : "Bridge was too long!";
                    gameState = "gameover";
                }
            }
        }
        return;
    }

    if (gameState !== "playing") return;

    if (keys.ArrowLeft) {
        goblin.x -= goblin.speed;
        goblin.facing = -1;
    }
    if (keys.ArrowRight) {
        goblin.x += goblin.speed;
        goblin.facing = 1;
    }

    if (goblin.x < goblin.minX) goblin.x = goblin.minX;
    if (goblin.x > 878) goblin.x = 878;

    // Apply gravity and vertical movement
    goblin.vy += goblin.gravity;
    goblin.y += goblin.vy;

    // Land on left platform, right platform, or placed wooden bridge
    if (goblin.vy >= 0 && goblin.y >= GROUND_Y && goblin.y <= GROUND_Y + 18 && isSupportedBySurface(goblin.x)) {
        goblin.y = GROUND_Y;
        goblin.vy = 0;
        goblin.isOnGround = true;
    } else if (!isSupportedBySurface(goblin.x) && goblin.y >= GROUND_Y) {
        goblin.isOnGround = false;
    }

    // Respawn on left platform if the goblin falls into the river
    if (goblin.y > canvas.height + 60) {
        goblin.x = 235;
        goblin.y = GROUND_Y;
        goblin.vy = 0;
        goblin.isOnGround = true;
        goblin.facing = 1;
    }
}

// Grow, rotate downward, and temporarily hold the wooden bridge
function updateBridge() {
    if (bridge.state === "growing") {
        if (keys.Space && bridge.length < bridge.maxLength) {
            bridge.length = Math.min(bridge.length + bridge.growSpeed, bridge.maxLength);
        }
    } else if (bridge.state === "rotating") {
        bridge.angle += bridge.rotateSpeed;
        if (bridge.angle >= 0) {
            bridge.angle = 0;
            bridge.state = "placed";
            bridge.placedTimer = bridge.maxPlacedFrames;
            if (
                bridge.length >= bridge.minValidLength &&
                bridge.length <= bridge.maxValidLength
            ) {
                addScore(50); // Successful bridge construction
                if (bridge.length <= bridge.minValidLength + 15) {
                    addScore(50); // Accuracy bonus
                }
            }
            gameState = "crossing";
        }
    } else if (bridge.state === "placed") {
        bridge.placedTimer -= 1;
        if (bridge.placedTimer <= 0 && goblin.x <= goblin.maxX) {
            bridge.state = "idle";
            bridge.length = 0;
            bridge.angle = -Math.PI / 2;
        }
    }
}

// Update Level 2 swamp hazards & Level 3+ goblin patrols
function updateHazards() {
    const activeList =
        currentLevel === 2 ? swampHazards : currentLevel >= 3 ? ruinsPatrols : [];
    activeList.forEach((h) => {
        h.x += h.speed;
        if (h.x <= h.minX || h.x + h.w >= h.maxX) {
            h.speed *= -1;
        }
        if (
            gameState === "playing" &&
            Math.abs(goblin.x - (h.x + h.w / 2)) < 16 &&
            goblin.y >= GROUND_Y - h.h
        ) {
            gameOverReason =
                currentLevel === 2
                    ? "Hit a swamp hazard!"
                    : "Caught by a ruins patrol!";
            gameState = "gameover";
        }
    });
}

function formatTimer(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function updateTimer(time) {
    if (gameState !== "playing" && gameState !== "crossing") return;
    if (lastSecondTime === 0) {
        lastSecondTime = time;
        return;
    }
    if (time - lastSecondTime >= 1000) {
        lastSecondTime += 1000;
        timeRemaining = Math.max(0, timeRemaining - 1);
        timerValue.textContent = formatTimer(timeRemaining);
        if (timeRemaining === 0) {
            gameOverReason = "Time's up!";
            gameState = "gameover";
        }
    }
}

// Animation loop
function animate(time) {
    updateTimer(time);
    updateGoblin();
    updateBridge();
    updateHazards();
    drawScene(time);
    animationFrameId = requestAnimationFrame(animate);
}

// Reset HUD display values
function resetHUD() {
    score = 0;
    levelValue.textContent = "1";
    scoreValue.textContent = "0";
    timerValue.textContent = "00:00";
}

// Initialize the interface and start the scene animation
function init() {
    if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
    }
    goblin.x = currentLevel === 1 ? 235 : 140;
    goblin.y = GROUND_Y;
    goblin.vy = 0;
    goblin.isOnGround = true;
    goblin.facing = 1;
    bridgeStage = 0;
    bridge.startX = currentLevel === 1 ? 320 : 220;
    bridge.minValidLength = currentLevel === 1 ? 260 : 180;
    bridge.maxValidLength =
        currentLevel === 1 ? 320 : currentLevel === 2 ? 230 : 210;
    bridge.growSpeed = currentLevel === 1 ? 3.5 : 4.4 + (currentLevel - 2) * 0.4;
    bridge.length = 0;
    bridge.angle = -Math.PI / 2;
    bridge.state = "idle";
    bridge.placedTimer = 0;
    keys.Space = false;
    gameState = "playing";
    gameOverReason = "";
    nextLevelBtn.hidden = true;
    if (currentLevel === 1) resetHUD();
    timeRemaining = currentLevel === 1 ? 60 : 75;
    lastSecondTime = 0;
    timerValue.textContent = formatTimer(timeRemaining);
    animationFrameId = requestAnimationFrame(animate);
}

window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        keys[e.key] = true;
    }
    if (e.code === "Space" || e.key === " ") {
        e.preventDefault();
        if (!keys.Space && bridge.state === "idle") {
            bridge.state = "growing";
            bridge.length = 0;
            bridge.angle = -Math.PI / 2;
        }
        keys.Space = true;
        if (goblin.isOnGround) {
            goblin.vy = goblin.jumpStrength;
            goblin.isOnGround = false;
        }
    }
});

window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        keys[e.key] = false;
    }
    if (e.code === "Space" || e.key === " ") {
        keys.Space = false;
        if (bridge.state === "growing") {
            bridge.state = "rotating";
        }
    }
});

// Render 5-level selection cards
const levelNames = [
    "Forest Crossing",
    "Goblin Swamp",
    "Ancient Ruins",
    "Shadow Gorge",
    "Dragon's Bridge"
];

function renderLevelSelect() {
    levelGrid.innerHTML = "";
    for (let lvl = 1; lvl <= 5; lvl++) {
        const isUnlocked = lvl <= unlockedLevel;
        const card = document.createElement("button");
        card.type = "button";
        card.className = isUnlocked ? "level-card" : "level-card locked";
        card.disabled = !isUnlocked;

        card.innerHTML = `
            <span class="level-card-num">Level ${lvl}</span>
            <span class="level-card-name">${levelNames[lvl - 1]}</span>
            <span class="level-card-status">${isUnlocked ? "Unlocked" : "🔒 Locked"}</span>
        `;

        if (isUnlocked) {
            card.addEventListener("click", () => {
                currentLevel = lvl;
                levelSelectOverlay.hidden = true;
                init();
                levelValue.textContent = String(currentLevel);
            });
        }
        levelGrid.appendChild(card);
    }
}

levelsBtn.addEventListener("click", () => {
    renderLevelSelect();
    levelSelectOverlay.hidden = false;
});

backToGameBtn.addEventListener("click", () => {
    levelSelectOverlay.hidden = true;
});

nextLevelBtn.addEventListener("click", () => {
    currentLevel = Math.min(5, currentLevel + 1);
    init();
    levelValue.textContent = String(currentLevel);
});
restartBtn.addEventListener("click", () => {
    score = 0;
    scoreValue.textContent = "0";
    init();
    levelValue.textContent = String(currentLevel);
});
window.addEventListener("load", init);
