// ==========================================
// 1. Get HTML elements
// ==========================================

const preview = document.getElementById("preview");
const canvas = document.getElementById("handCanvas");
const toggle = document.getElementById("trackHands");
const message = document.getElementById("handStatus");

const ctx = canvas.getContext("2d");


// ==========================================
// 2. MediaPipe configuration
// ==========================================

const base =
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35";

const model =
    "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

let detector;
let drawing;
let connections;

let loop;
let lastTime = -1;


// ==========================================
// 3. Load MediaPipe hand detection model
// ==========================================

async function loadTracker() {

    const {
        FilesetResolver,
        HandLandmarker,
        DrawingUtils
    } = await import(base + "/vision_bundle.mjs");

    const files = await FilesetResolver.forVisionTasks(
        base + "/wasm"
    );

    detector = await HandLandmarker.createFromOptions(
        files,
        {
            baseOptions: {
                modelAssetPath: model
            },

            runningMode: "VIDEO",

            numHands: 2
        }
    );

    drawing = new DrawingUtils(ctx);

    connections = HandLandmarker.HAND_CONNECTIONS;

    console.log("Hand tracking model loaded.");
}


// ==========================================
// 4. Clear previous drawings
// ==========================================

function clearOverlay() {

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    lastTime = -1;
}


// ==========================================
// 5. Detect and draw hand landmarks
// ==========================================

function track(now) {

    if (!toggle.checked) {
        return;
    }

    // Check whether the camera is active.

    if (
        preview.hidden ||
        !preview.srcObject ||
        preview.readyState < 2
    ) {

        clearOverlay();

        message.textContent = "Waiting for camera…";

    }

    // Process each new video frame.

    else if (preview.currentTime !== lastTime) {

        lastTime = preview.currentTime;

        // Match the original video resolution.

        if (
            canvas.width !== preview.videoWidth ||
            canvas.height !== preview.videoHeight
        ) {
            canvas.width = preview.videoWidth;
            canvas.height = preview.videoHeight;
        }

        try {

            // Perform hand detection.

            const result = detector.detectForVideo(
                preview,
                now
            );

            // Remove the previous skeleton.

            ctx.clearRect(
                0,
                0,
                canvas.width,
                canvas.height
            );

            // Process every detected hand.

            for (const hand of result.landmarks) {

                // Draw connections between joints.

                drawing.drawConnectors(
                    hand,
                    connections,
                    {
                        color: "#00ffae",
                        lineWidth: 3
                    }
                );

                // Draw all 21 landmarks.

                drawing.drawLandmarks(
                    hand,
                    {
                        color: "white",
                        fillColor: "white",
                        radius: 3
                    }
                );

                // Highlight the index fingertip.

                drawing.drawLandmarks(
                    [hand[8]],
                    {
                        color: "gold",
                        fillColor: "gold",
                        radius: 6
                    }
                );
            }

            // Display detection statistics.

            const count = result.landmarks.length;

           message.textContent = `Hands: ${count} · Points: ${count * 21}`;

        } catch (error) {

            toggle.checked = false;

            clearOverlay();

            message.textContent =
                "Tracking stopped. Check the console.";

            console.error(error);

            return;
        }
    }

    // Schedule the next detection cycle.

    loop = requestAnimationFrame(track);
}


// ==========================================
// 6. Handle the tracking switch
// ==========================================

toggle.addEventListener("change", async () => {

    cancelAnimationFrame(loop);

    clearOverlay();

    message.textContent = "";

    if (!toggle.checked) {
        return;
    }

    toggle.disabled = true;

    message.textContent = "Loading MediaPipe…";

    try {

        // Load the model only once.

        if (!detector) {
            await loadTracker();
        }

        loop = requestAnimationFrame(track);

    } catch (error) {

        toggle.checked = false;

        message.textContent =
            "Model failed to load. Check your connection and retry.";

        console.error(error);

    } finally {

        toggle.disabled = false;
    }
});