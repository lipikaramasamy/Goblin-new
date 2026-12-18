// Get the canvas element and its 2D drawing context
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Initialize the canvas with a clean starting state
function init() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw a simple placeholder background
    ctx.fillStyle = "#0f3460";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw title text to confirm the canvas is working
    ctx.fillStyle = "#ffffff";
    ctx.font = "28px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Goblin Bridge", canvas.width / 2, canvas.height / 2);
}

// Start initialization once the page has loaded
window.addEventListener("load", init);
