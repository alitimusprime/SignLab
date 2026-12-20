# SignLab — ASL recording studio

Stage 1 of a short ASL request recognizer. You can record a silent clip or import an existing video, review it, and download it. The studio stores videos locally in IndexedDB in the current browser profile. Save copies of clips you want to keep.

## Run on Kubuntu

Open the extracted folder containing index.html in VS Code. Start a local web server in the terminal.

```bash
python3 -m http.server 5500 --bind 127.0.0.1
```

Open http://localhost:5500 in Chrome or Firefox. Use Ctrl+C in the terminal to stop the server. On Windows with the Python launcher, replace python3 with py. Camera permission requires localhost or HTTPS. Opening index.html by double-clicking it can also prevent JavaScript modules from loading.

## Your first experiment

1. Start with 720p and a five-second clip. Enable the camera, give permission and wait two seconds for the FPS estimate. Keep both hands and your shoulders visible.
2. Press Record. After the countdown, move one hand for five seconds. Review the result, download it, and then look in My clips. Reload to check that the clip persists.
3. Try 1080p in the same lighting. Compare motion blur, the received size and the displayed frame rate. Browsers can choose a different resolution than requested.
4. Find the duration radio buttons in index.html. Change the ten-second option to eight seconds by editing its value and visible text. Reload, select it and time your new recording. Explain why the recording code needs no change.

## Read the code in this order

- index.html defines the camera preview, settings and review window.
- studio.js — enableCamera() asks for a video stream. measure() counts displayed video frames per second. startRecording() collects encoded video chunks. MediaRecorder delivers the final chunk before its stop event. The stop handler combines them in one Blob, a file held in memory.
- library.js — describeVideo() decodes a frame for the thumbnail. library() reads and writes clips in IndexedDB. A storage failure leaves the clip in the current tab so you can still download it.
- style.css defines the layout. icons.js and hand.svg supply the artwork.

The estimate on the preview is displayed frames divided by time. A five-second clip at a stable 20 FPS should contain roughly 100 frames. Playback stalls, encoding and scheduling can change the count. Mirroring is a CSS effect on the preview and leaves the recorded pixels in their original orientation.

## Optional Python bridge

The website needs only a browser. To inspect a downloaded video with Python, use a separate environment. From the project folder on Kubuntu, run the following with uv installed.

```bash
uv venv --python 3.12
uv pip install opencv-python-headless==4.12.0.88
.venv/bin/python inspect_clip.py "/path/to/your/recording.webm"
```

Replace the example path with your file. Compare the decoded frame count with your estimate. OpenCV reads each frame as an array ordered by height, width and color channels. The next stage can pass these frames to MediaPipe for landmark extraction. Once labeled data exists, a Python classifier can learn from the movement sequences.

## Viva practice

Why could a 20 FPS clip be fine for a slow sign yet miss a quick finger movement? What would change if the app mirrored the saved video? Why would clips saved on a laptop be absent on a phone?

[Camera access](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) · [Recording](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder) · [Browser storage](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
