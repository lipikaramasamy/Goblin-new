// Canvas and HUD elements
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const levelValue = document.getElementById("levelValue");
const scoreValue = document.getElementById("scoreValue");
const timerValue = document.getElementById("timerValue");
const restartBtn = document.getElementById("restartBtn");

// Keep pixel art crisp
ctx.imageSmoothingEnabled = false;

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

    // Pixel stars
    const stars = [
        [80, 40, 3], [160, 85, 2], [245, 32, 3], [330, 68, 2],
        [430, 28, 3], [520, 55, 2], [610, 42, 3], [820, 50, 2],
        [860, 95, 3], [115, 130, 2], [475, 105, 2]
    ];
    stars.forEach(([sx, sy, size]) => pxRect(sx, sy, size, size, "#f3e5c8"));

    // Pixel moon with soft halo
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
            // Moonlit right ridge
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

// 4. Blue river in the middle (x: 320 to 580)
function drawRiver() {
    const riverX = 310;
    const riverW = 280;
    const waterTop = 368;
    const waterH = canvas.height - waterTop;

    // Deep water base
    pxRect(riverX, waterTop, riverW, waterH, "#144b7a");
    // Mid-tone water band
    pxRect(riverX, waterTop + 8, riverW, 24, "#1d659e");
    // Surface foam / bank edge
    pxRect(riverX, waterTop, riverW, 6, "#4da6d9");

    // Pixel water ripples
    const ripples = [
        [340, 392, 36], [420, 405, 48], [500, 388, 32],
        [365, 430, 44], [455, 445, 52], [335, 468, 38],
        [490, 472, 42], [410, 484, 30]
    ];
    ripples.forEach(([rx, ry, rw]) => {
        pxRect(rx, ry, rw, 4, "#6ec4f0");
    });
}

// 5. Grassy platforms on both sides
function drawPlatform(x, y, w) {
    const h = canvas.height - y;

    // Earth / cliff body
    pxRect(x, y + 16, w, h - 16, "#4a301d");
    pxRect(x, y + 16, w, 10, "#382314");

    // Pixel earth texture blocks
    for (let bx = x + 12; bx < x + w - 20; bx += 36) {
        pxRect(bx, y + 36, 18, 10, "#5c3c24");
        pxRect(bx + 14, y + 64, 22, 12, "#3b2516");
        pxRect(bx + 4, y + 98, 16, 10, "#5c3c24");
    }

    // Lush grass top
    pxRect(x, y, w, 16, "#2e7d32");
    pxRect(x, y, w, 6, "#4caf50");

    // Pixel grass overhang tufts
    for (let gx = x + 6; gx < x + w - 10; gx += 18) {
        pxRect(gx, y + 16, 8, 6, "#2e7d32");
    }
}

// 6. Pixel-art trees
function drawTree(x, groundY, scale = 1) {
    const s = scale;
    // Trunk
    pxRect(x - 8 * s, groundY - 56 * s, 16 * s, 56 * s, "#5c3a21");
    pxRect(x - 2 * s, groundY - 56 * s, 6 * s, 56 * s, "#754c29");

    // Layered pixel foliage
    pxRect(x - 34 * s, groundY - 82 * s, 68 * s, 32 * s, "#1b4d23");
    pxRect(x - 26 * s, groundY - 106 * s, 52 * s, 30 * s, "#24662e");
    pxRect(x - 16 * s, groundY - 124 * s, 32 * s, 22 * s, "#31823c");
    // Highlight leaves
    pxRect(x - 12 * s, groundY - 118 * s, 14 * s, 10 * s, "#48a352");
}

// 7. Pixel-art bushes
function drawBush(x, groundY) {
    pxRect(x - 20, groundY - 18, 40, 18, "#1e5927");
    pxRect(x - 14, groundY - 26, 28, 12, "#2b7836");
    pxRect(x - 8, groundY - 22, 8, 6, "#48a352");
    // Tiny fantasy berries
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

// Render the complete 2D fantasy forest scene
function drawScene() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawSky();
    drawMountains();
    drawBackgroundTreeline();
    drawRiver();

    const groundY = 340;
    // Left and right grassy platforms
    drawPlatform(0, groundY, 320);
    drawPlatform(580, groundY, 320);

    // Left side flora & rocks
    drawTree(75, groundY, 1.05);
    drawTree(195, groundY, 0.9);
    drawBush(135, groundY);
    drawBush(265, groundY);
    drawRock(285, groundY, 0.9);
    drawRock(25, groundY, 0.8);

    // Right side flora & rocks
    drawTree(705, groundY, 0.95);
    drawTree(825, groundY, 1.1);
    drawBush(635, groundY);
    drawBush(765, groundY);
    drawRock(590, groundY, 0.95);
    drawRock(860, groundY, 0.75);
}

// Reset HUD display values
function resetHUD() {
    levelValue.textContent = "1";
    scoreValue.textContent = "0";
    timerValue.textContent = "00:00";
}

// Initialize the interface and scene
function init() {
    resetHUD();
    drawScene();
}

restartBtn.addEventListener("click", init);
window.addEventListener("load", init);
