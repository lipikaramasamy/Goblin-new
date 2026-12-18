// Canvas and HUD elements
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const levelValue = document.getElementById("levelValue");
const scoreValue = document.getElementById("scoreValue");
const timerValue = document.getElementById("timerValue");
const restartBtn = document.getElementById("restartBtn");

// Draw the static medieval forest backdrop on the canvas
function drawForestBackdrop() {
    const skyGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    skyGradient.addColorStop(0, "#0b1912");
    skyGradient.addColorStop(0.6, "#142b1f");
    skyGradient.addColorStop(1, "#0d1f16");

    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle moonlit glow
    const moonGlow = ctx.createRadialGradient(720, 95, 10, 720, 95, 140);
    moonGlow.addColorStop(0, "rgba(243, 229, 200, 0.25)");
    moonGlow.addColorStop(1, "rgba(243, 229, 200, 0)");
    ctx.fillStyle = moonGlow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Distant forest silhouette
    ctx.fillStyle = "#09140e";
    ctx.beginPath();
    ctx.moveTo(0, canvas.height);
    for (let x = 0; x <= canvas.width; x += 45) {
        const treeHeight = 330 + Math.sin(x * 0.04) * 35;
        ctx.lineTo(x, treeHeight);
        ctx.lineTo(x + 22, treeHeight - 30);
    }
    ctx.lineTo(canvas.width, canvas.height);
    ctx.closePath();
    ctx.fill();

    // Placeholder title on canvas
    ctx.fillStyle = "#e6b84c";
    ctx.font = "bold 28px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Goblin Bridge", canvas.width / 2, canvas.height / 2);
}

// Reset HUD display values
function resetHUD() {
    levelValue.textContent = "1";
    scoreValue.textContent = "0";
    timerValue.textContent = "00:00";
}

// Initialize the interface
function init() {
    resetHUD();
    drawForestBackdrop();
}

restartBtn.addEventListener("click", init);
window.addEventListener("load", init);
