import { drawIcon } from './icons.js';
import { library, describeVideo } from './library.js';

const byId = id => document.getElementById(id);
const preview = byId('preview');
const device = byId('device');
const stage = byId('stage');
const player = byId('player');
const review = byId('review');
let stream;
let cameraRequest = 0;
let recorder;
let countdown;
let clock;
let sampling;
let busy = false;
let clips = [];
let selectedClip;

function notify(message = '') {
  byId('notice').textContent = message;
  byId('notice').hidden = !message;
}

function status(message, style = '') {
  byId('status').textContent = message;
  byId('status').className = style;
}

function setBusy(value) {
  busy = value;
  byId('importButton').disabled = value;
  byId('settings').disabled = value;
  byId('enable').disabled = value;
  byId('disable').disabled = value;
}

function renderClips() {
  byId('empty').hidden = clips.length > 0;
  byId('clips').replaceChildren();
  for (const clip of clips) {
    const card = document.createElement('button');
    card.className = 'clip';
    const image = document.createElement('img');
    image.src = clip.thumbnail;
    image.alt = '';
    const title = document.createElement('strong');
    title.textContent = clip.name;
    const info = document.createElement('small');
    info.textContent = clipDetails(clip);
    card.append(image, title, info);
    card.onclick = () => openReview(clip);
    byId('clips').append(card);
  }
}

function clipDetails(clip) {
  const details = [clip.width + ' × ' + clip.height];
  if (clip.duration) details.push(clip.duration.toFixed(1) + ' s');
  details.push(new Date(clip.created).toLocaleString([], {month:'short', day:'numeric', hour:'numeric',minute:'2-digit'}));
  if (clip.temporary) details.push('This tab only');
  return details.join('  ·  ');
}

function openReview(clip) {
  selectedClip = clip;
  byId('clipTitle').textContent = clip.name;
  byId('clipInfo').textContent = clipDetails(clip);
  const url = URL.createObjectURL(clip.blob);
  player.src = url;
  byId('save').href = url;
  byId('save').download = clip.name;
  review.showModal();
}

review.onclose = () => {
  player.pause();
  URL.revokeObjectURL(player.src);
  player.removeAttribute('src');
  player.load();
  byId('save').removeAttribute('href');
  selectedClip = null;
};

byId('remove').onclick = async () => {
  const clip = selectedClip;
  if (!confirm('Delete this clip from this browser?')) return;
  try {
    if (!clip.temporary) await library('delete', clip.id);
    clips = clips.filter(item => item.id !== clip.id);
    renderClips();
    if (selectedClip === clip) review.close();
  } catch {
    byId('clipInfo').textContent = 'Could not delete this clip. Try again.';
  }
};

async function addClip(blob, name, elapsed) {
  setBusy(true);
  notify();
  try {
    const clip = await describeVideo(blob, name, elapsed);
    try {
      await library('put', clip);
    } catch {
      clip.temporary = true;
      notify('Local storage is unavailable. Download this clip before closing the tab.');
    }
    clips.unshift(clip);
    renderClips();
    openReview(clip);
  } catch {
    notify('This video could not be decoded. Try a playable WebM or MP4 with a video track.');
  } finally {
    setBusy(false);
  }
}

byId('importButton').onclick = () => byId('file').click();
byId('file').onchange = event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file || busy) return;
  turnOff();
  addClip(file, file.name);
};

// The browser can deliver a different size and frame rate than requested.
// Count presented frames over elapsed time, independently of the rendering timer.
function measure(streamInUse) {
  const settings = streamInUse.getVideoTracks()[0].getSettings();
  const size = preview.videoWidth + ' × ' + preview.videoHeight;
  const metrics = byId('metrics');
  metrics.textContent = size;
  if (!preview.requestVideoFrameCallback) {
    if (settings.frameRate) metrics.textContent += ' · ' + Math.round(settings.frameRate) + ' FPS (reported)';
    return;
  }
  let first;
  function sample(now, metadata) {
    if (streamInUse !== stream) return;
    if (!first) first = {time: now, frames: metadata.presentedFrames};
    const seconds = (now - first.time) / 1000;
    if (seconds >= 1.5) {
      const fps = (metadata.presentedFrames - first.frames) / seconds;
      metrics.textContent = size + ' · ' + fps.toFixed(1) + ' FPS';
      first = null;
    }
    sampling = preview.requestVideoFrameCallback(sample);
  }
  sampling = preview.requestVideoFrameCallback(sample);
}

async function listCameras() {
  if (!navigator.mediaDevices?.enumerateDevices) return;
  const devices = await navigator.mediaDevices.enumerateDevices();
  const current = stream?.getVideoTracks()[0].getSettings().deviceId || device.value;
  device.replaceChildren(new Option('Default camera', ''));
  for (const camera of devices.filter(item => item.kind === 'videoinput' && item.deviceId)) {
    device.add(new Option(camera.label || 'Camera ' + device.length, camera.deviceId));
  }
  if ([...device.options].some(option => option.value === current)) device.value = current;
}

function resetRecordButton() {
  byId('record').classList.remove('stop');
  byId('recordText').textContent = 'Record';
  byId('record').disabled = false;
}

function turnOff() {
  cameraRequest++;
  if (countdown) cancelCountdown();
  if (recorder?.state === 'recording') finishRecording();
  if (sampling !== undefined) preview.cancelVideoFrameCallback?.(sampling);
  stream?.getTracks().forEach(track => track.stop());
  stream = null;
  preview.srcObject = null;
  preview.hidden = true;
  byId('activeControls').hidden = true;
  byId('start').hidden = false;
  byId('enable').disabled = busy;
  status('Camera off');
}

async function enableCamera() {
  if (busy) return;
  turnOff();
  notify();
  if (!navigator.mediaDevices?.getUserMedia) {
    notify('Open the studio in a browser over HTTPS or localhost to use a camera. You can also import a video.');
    return;
  }
  const request = cameraRequest;
  const height = Number(byId('resolution').value);
  const video = {width: {ideal: Math.round(height * 16 / 9)}, height: {ideal:height}, frameRate: {ideal:30}};
  if (device.value) video.deviceId = {exact:device.value};
  else video.facingMode = {ideal:'user'};
  byId('enable').disabled = true;
  status('Connecting…');
  try {
    const opened = await navigator.mediaDevices.getUserMedia({video, audio:false});
    // Permission can arrive after the user has switched tabs or devices.
    if (request !== cameraRequest) {
      opened.getTracks().forEach(track => track.stop());
      return;
    }
    stream = opened;
    opened.getVideoTracks()[0].onended = () => {
      if (stream !== opened) return;
      turnOff();
      notify('The camera disconnected. Reconnect it or import a saved clip.');
    };
    preview.srcObject = opened;
    preview.hidden = false;
    await preview.play();
    if (request !== cameraRequest) return;
    byId('start').hidden = true;
    byId('activeControls').hidden = false;
    resetRecordButton();
    status('Camera on', 'live');
    measure(opened);
    listCameras().catch(() => {});
  } catch (error) {
    if (request !== cameraRequest) return;
    turnOff();
    leaveExpanded();
    const errors = {
      NotAllowedError:'Camera permission was blocked. Allow it in the browser’s site settings or import a video.',
      NotFoundError:'No camera found. Connect a webcam or import a video.',
      OverconstrainedError:'Choose Default camera and try again.',
      NotReadableError:'Camera unavailable. Close other apps using the camera and try again.'
    };
    notify(errors[error.name] || 'Could not start the camera. Try another camera or import a video.');
  }
}

byId('enable').onclick = enableCamera;
byId('disable').onclick = turnOff;
device.onchange = byId('resolution').onchange = () => {
  if (stream || byId('enable').disabled) enableCamera();
};
byId('mirror').onchange = () => preview.classList.toggle('mirror', byId('mirror').checked);
byId('mirror').onchange();

function cancelCountdown() {
  clearInterval(countdown);
  countdown = null;
  byId('count').hidden = true;
  resetRecordButton();
  setBusy(false);
  status('Camera on', 'live');
}

function beginCountdown() {
  setBusy(true);
  if (!byId('delay').checked) return startRecording();
  let remaining = 3;
  byId('count').hidden = false;
  byId('count').textContent = remaining;
  byId('recordText').textContent = 'Cancel';
  countdown = setInterval(() => {
    remaining--;
    if (remaining > 0) {
      byId('count').textContent = remaining;
    } else {
      clearInterval(countdown);
      countdown = null;
      byId('count').hidden = true;
      startRecording();
    }
  }, 1000);
}

function startRecording() {
  const seconds = Number(document.querySelector('input[name="duration"]:checked').value);
  const chunks = [];
  const startTime = performance.now();
  try {
    const types = ['video/webm;codecs=vp8','video/webm','video/mp4'];
    const mimeType = types.find(type => MediaRecorder.isTypeSupported(type));
    recorder = new MediaRecorder(stream, mimeType ? {mimeType} : {});
    recorder.ondataavailable = event => {
      if (event.data.size) chunks.push(event.data);
    };
    recorder.onstop = () => {
      clearInterval(clock);
      const elapsed = (performance.now() - startTime) / 1000;
      const type = chunks[0]?.type || recorder.mimeType;
      const extension = type.includes('mp4') ? 'mp4' : 'webm';
      const name = 'SignLab-' + new Date().toISOString().replace(/[:.]/g,'-') + '.' + extension;
      recorder = null;
      resetRecordButton();
      turnOff();
      leaveExpanded();
      if (!chunks.length) {
        setBusy(false);
        notify('The recording was empty. Start the camera and try again.');
        return;
      }
      addClip(new Blob(chunks, {type}), name, elapsed);
    };
    recorder.start();
  } catch {
    recorder = null;
    setBusy(false);
    resetRecordButton();
    leaveExpanded();
    notify('Recording is unavailable in this browser. Try an up-to-date Chrome, Firefox or Safari, or import a video.');
    return;
  }
  byId('record').classList.add('stop');
  byId('recordText').textContent = 'Stop';
  status('Recording · ' + seconds + ' s', 'recording');
  clock = setInterval(() => {
    const left = seconds - (performance.now() - startTime) / 1000;
    if (left <= 0) finishRecording();
    else status('Recording · ' + Math.ceil(left) + ' s', 'recording');
  }, 100);
}

function finishRecording() {
  clearInterval(clock);
  byId('record').disabled = true;
  if (recorder?.state === 'recording') recorder.stop();
}

byId('record').onclick = () => {
  if (countdown) cancelCountdown();
  else if (recorder) finishRecording();
  else if (stream && !busy) beginCountdown();
};

function leaveExpanded() {
  stage.classList.remove('expanded');
  if (document.fullscreenElement === stage) document.exitFullscreen().catch(() => {});
  refreshExpand();
}

function refreshExpand() {
  const expanded = document.fullscreenElement === stage || stage.classList.contains('expanded');
  const button = byId('expand');
  button.title = expanded ? 'Exit full screen' : 'Expand preview';
  button.setAttribute('aria-label', button.title);
  drawIcon(button.querySelector('i'), expanded ? 'shrink' : 'expand');
}

byId('expand').onclick = async () => {
  if (document.fullscreenElement || stage.classList.contains('expanded')) return leaveExpanded();
  try {
    await stage.requestFullscreen();
  } catch {
    stage.classList.add('expanded');
  }
  refreshExpand();
};
document.onfullscreenchange = refreshExpand;
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && stage.classList.contains('expanded')) leaveExpanded();
});
byId('help').onclick = () => byId('guide').showModal();
document.querySelectorAll('.close').forEach(button => {
  button.onclick = () => button.closest('dialog').close();
});

function showPage() {
  const browsing = location.hash === '#clips';
  if (browsing) turnOff();
  byId('title').textContent = browsing ? 'My clips' : 'Recording studio';
  byId('subtitle').textContent = browsing ? 'Review, download or delete clips saved in this browser.' :
    'Record or import a short ASL video to review your signing.';
  byId('studio').hidden = browsing;
  byId('library').hidden = !browsing;
  byId(browsing ? 'clipsTab' : 'studioTab').setAttribute('aria-current','page');
  byId(browsing ? 'studioTab' : 'clipsTab').removeAttribute('aria-current');
}

window.onhashchange = showPage;
window.onpagehide = turnOff;
showPage();
listCameras().catch(() => {});
try {
  const saved = await library('getAll');
  const known = new Set(clips.map(item => item.id));
  clips.push(...saved.filter(item => !known.has(item.id)));
  clips.sort((a, b) => b.created - a.created);
  renderClips();
} catch {
  notify('Storage is unavailable. Download each clip before closing this tab.');
}
