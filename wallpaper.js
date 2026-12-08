
"use strict";

// ============================================
// 1. INITIALIZATION
// ============================================

const canvas = document.getElementById("asciiCanvas");

if (!canvas) {
    throw new Error("Canvas #asciiCanvas not found in index.html");
}

const ctx = canvas.getContext("2d");

const statusEl = document.getElementById("status");

if (!ctx) {
    throw new Error("Canvas 2D context is unavailable.");
}

if (typeof ASCII_CONFIG === "undefined") {
    throw new Error("ASCII_CONFIG not found. Check portrait-data.js");
}

const config = ASCII_CONFIG;

// ============================================
// 2. CONFIGURATION
// ============================================

const CELL_W = 6;
const CELL_H = 10;

const WIDTH = config.width || 160;

const CHARS =
    config.characters || " .,:;irsXA253hMHGS#9B&@";

const CONTRAST = config.contrast ?? 1.5;

const sourceCanvas = document.createElement("canvas");

const sourceCtx = sourceCanvas.getContext("2d", {
    willReadFrequently: true
});

if (!sourceCtx) {
    throw new Error("Cannot create image processing canvas.");
}

// ============================================
// 3. MOUSE SETTINGS
// ============================================

const mouse = {
    x: -1000,
    y: -1000,

    targetX: -1000,
    targetY: -1000,

    strength: 0,
    active: false
};

let pixels = null;
let animationId = null;
let startTime = 0;
let lastFrame = 0;

// ============================================
// 4. STATUS MESSAGE
// ============================================

function showStatus(message, color = "#ffffff") {

    if (!statusEl) {
        console.log(message);
        return;
    }

    statusEl.textContent = message;
    statusEl.style.color = color;
}

// ============================================
// 5. LOAD STATIC IMAGE
// ============================================

// Keep portrait.webp in the same directory
// as index.html on your GitHub repository.

const image = new Image();

// IMPORTANT:
// Do not set crossOrigin for a same-origin
// image hosted alongside this website.

image.onload = function () {

    try {

        console.log(
            "Image loaded successfully:",
            image.naturalWidth,
            image.naturalHeight
        );

        setupPortrait();

        showStatus("");

        console.log("ASCII portrait is ready!");

    } catch (error) {

        console.error("RENDERING ERROR:", error);

        showStatus(
            "Rendering error: " + error.message,
            "#ff4444"
        );
    }
};

image.onerror = function () {

    const imageURL = new URL(
        "./portrait.webp",
        document.baseURI
    ).href;

    console.error("IMAGE LOADING FAILED:", imageURL);

    showStatus(
        "Image not found: portrait.webp. Check your GitHub repository.",
        "#ff4444"
    );
};

showStatus("Loading portrait...");

image.src = new URL(
    "./portrait.webp",
    document.baseURI
).href;

// ============================================
// 6. PREPARE IMAGE
// ============================================

function setupPortrait() {

    if (!image.complete || image.naturalWidth === 0) {
        throw new Error("Image is not fully loaded.");
    }

    const width = WIDTH;

    const height = Math.max(
        1,
        Math.round(
            width *
            image.naturalHeight /
            image.naturalWidth *
            (CELL_W / CELL_H)
        )
    );

    sourceCanvas.width = width;
    sourceCanvas.height = height;

    sourceCtx.clearRect(
        0,
        0,
        width,
        height
    );

    // Draw local GitHub-hosted image.
    sourceCtx.drawImage(
        image,
        0,
        0,
        width,
        height
    );

    // Read image pixels.
    const imageData = sourceCtx.getImageData(
        0,
        0,
        width,
        height
    );

    pixels = imageData.data;

    if (!pixels || pixels.length === 0) {
        throw new Error("Image pixel data is empty.");
    }

    // Set canvas dimensions.
    canvas.width = width * CELL_W;
    canvas.height = height * CELL_H;

    startTime = performance.now();
    lastFrame = 0;

    if (animationId !== null) {
        cancelAnimationFrame(animationId);
    }

    animationId = requestAnimationFrame(animate);
}

// ============================================
// 7. MOUSE MOVEMENT
// ============================================

canvas.addEventListener("pointermove", function (event) {

    const rect = canvas.getBoundingClientRect();

    if (!rect.width || !rect.height) return;

    mouse.targetX =
        ((event.clientX - rect.left) / rect.width) *
        sourceCanvas.width;

    mouse.targetY =
        ((event.clientY - rect.top) / rect.height) *
        sourceCanvas.height;

    mouse.active = true;
});

canvas.addEventListener("pointerleave", function () {

    mouse.active = false;

});

// ============================================
// 8. ANIMATION LOOP
// ============================================

function animate(timestamp = 0) {

    animationId = requestAnimationFrame(animate);

    if (!pixels) return;

    // Limit to approximately 30 FPS.
    if (timestamp - lastFrame < 33) return;

    lastFrame = timestamp;

    const time =
        (timestamp - startTime) / 1000;

    try {

        drawASCII(time);

    } catch (error) {

        console.error("ANIMATION ERROR:", error);

        cancelAnimationFrame(animationId);

        animationId = null;

        showStatus(
            "Animation error: " + error.message,
            "#ff4444"
        );
    }
}

// ============================================
// 9. ASCII PORTRAIT GENERATOR
// ============================================

function drawASCII(time) {

    const width = sourceCanvas.width;
    const height = sourceCanvas.height;

    // Smooth cursor movement.
    mouse.x +=
        (mouse.targetX - mouse.x) * 0.18;

    mouse.y +=
        (mouse.targetY - mouse.y) * 0.18;

    // Fade interaction when cursor leaves.
    mouse.strength += (
        (mouse.active ? 1 : 0) - mouse.strength
    ) * 0.08;

    // Clear canvas.
    ctx.fillStyle = "#000000";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    ctx.font = "9px monospace";
    ctx.textBaseline = "top";

    // Process every pixel cell.
    for (let y = 0; y < height; y++) {

        for (let x = 0; x < width; x++) {

            // Cursor distance.
            const dx = x - mouse.x;
            const dy = y - mouse.y;

            const distance = Math.hypot(dx, dy);

            // Interaction radius.
            const radius = 19;

            const influence = Math.exp(
                -(distance * distance) /
                (radius * radius)
            ) * mouse.strength;

            // Animated ripple.
            const ripple =
                Math.sin(
                    distance * 0.65 - time * 7
                ) * influence * 4;

            // Character displacement.
            const push = influence * 5;

            const safeDistance =
                Math.max(distance, 0.001);

            const offsetX =
                (dx / safeDistance) *
                (push + ripple);

            const offsetY =
                (dy / safeDistance) *
                (push + ripple);

            // Sample displaced image.
            const sampleX = Math.max(
                0,
                Math.min(
                    width - 1,
                    Math.round(x - offsetX)
                )
            );

            const sampleY = Math.max(
                0,
                Math.min(
                    height - 1,
                    Math.round(y - offsetY)
                )
            );

            // Read RGB values.
            const index =
                (sampleY * width + sampleX) * 4;

            const r = pixels[index];
            const g = pixels[index + 1];
            const b = pixels[index + 2];

            // Calculate brightness.
            let brightness = (
                r * 0.299 +
                g * 0.587 +
                b * 0.114
            ) / 255;

            // Contrast adjustment.
            brightness = Math.max(
                0,
                Math.min(
                    1,
                    (brightness - 0.5) *
                    CONTRAST + 0.5
                )
            );

            // Optional inversion.
            if (config.invert) {
                brightness = 1 - brightness;
            }

            // Select character.
            const charIndex = Math.floor(
                brightness * (CHARS.length - 1)
            );

            const character = CHARS[charIndex];

            // Cursor glow.
            const glow = influence * 90;

            const shade = Math.min(
                255,
                Math.round(
                    65 + brightness * 190 + glow
                )
            );

            // Draw ASCII character.
            ctx.fillStyle =
                `rgb(${shade}, ${shade}, ${shade})`;

            ctx.fillText(
                character,
                x * CELL_W,
                y * CELL_H
            );
        }
    }
}

// ============================================
// 10. INITIALIZATION COMPLETE
// ============================================

console.log("Living ASCII Portrait initialized.");
