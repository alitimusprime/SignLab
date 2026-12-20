// IndexedDB stores actual video blobs in the current browser, alongside their metadata.
function openLibrary() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('signlab', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('clips', {keyPath: 'id'});
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function library(action, value) {
  const database = await openLibrary();
  try {
    return await new Promise((resolve, reject) => {
      const access = action === 'getAll' ? 'readonly' : 'readwrite';
      const transaction = database.transaction('clips', access);
      const store = transaction.objectStore('clips');
      const request = action === 'getAll' ? store.getAll() : store[action](value);
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

// Wait for a decoded frame so unsupported or blank files do not enter the library.
export async function describeVideo(blob, name, elapsed = 0) {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  const url = URL.createObjectURL(blob);
  let timeout;
  try {
    await new Promise((resolve, reject) => {
      video.onloadeddata = resolve;
      video.onerror = reject;
      timeout = setTimeout(reject, 15000);
      video.src = url;
    });
    if (!video.videoWidth || !video.videoHeight) throw new Error('Missing video track');
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 270;
    const scale = Math.min(canvas.width / video.videoWidth, canvas.height / video.videoHeight);
    const w = video.videoWidth * scale;
    const h = video.videoHeight * scale;
    const context = canvas.getContext('2d');
    context.fillStyle = '#101e2c';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(video, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    return {
      id: crypto.randomUUID(), name, blob, created: Date.now(),
      width: video.videoWidth, height: video.videoHeight,
      duration: Number.isFinite(video.duration) ? video.duration : elapsed,
      thumbnail: canvas.toDataURL('image/jpeg', .82)
    };
  } finally {
    clearTimeout(timeout);
    URL.revokeObjectURL(url);
    video.removeAttribute('src');
    video.load();
  }
}
