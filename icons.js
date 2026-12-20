// Outline icons share one stroke style. Paths are authored in a 24 × 24 grid.
const paths = {
  hand: 'M7 12V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v8-5a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7h-.5c-3 0-5-2-6.5-4.5l-3-5a1.7 1.7 0 0 1 2.6-2L7 13.5V12 M8.5 15.5q2.7-2.6 5.5 0',
  camera: 'M4 5h10q2 0 2 2v10q0 2-2 2H4a2 2 0 0 1-2-2V7q0-2 2-2ZM16 10l6-4v12l-6-4',
  cameraOff: 'M2 2l20 20M8 5h6a2 2 0 0 1 2 2v6m0-3 6-4v11M3 5a2 2 0 0 0-1 2v10q0 2 2 2h10q2 0 2-2',
  film: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5q-2 0-2-2V5q0-2 2-2ZM7 3v18M17 3v18M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4.6 2.55Q12 12.5 12 14m0 3h.01',
  upload: 'M12 16V3M7 8l5-5 5 5M3 15v4a2 2 0 0 0 2 2h14q2 0 2-2v-4',
  download: 'M12 3v12m-5-5 5 5 5-5M3 16v3q0 2 2 2h14q2 0 2-2v-3',
  expand: 'M3 9V4a1 1 0 0 1 1-1h5M15 3h5a1 1 0 0 1 1 1v5M21 15v5a1 1 0 0 1-1 1h-5M9 21H4a1 1 0 0 1-1-1v-5',
  shrink: 'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3',
  settings: 'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h5m4 0h9M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm-5 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  down: 'm7 10 5 5 5-5',
  flip: 'M12 3v3m0 5v2m0 5v3M8 4 2 18h6V4Zm8 0 6 14h-6V4Z',
  timer: 'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM10 2h4M12 14l3-4m3-2 2-2',
  frame: 'M3 8V5q0-2 2-2h3m8 0h3q2 0 2 2v3m0 8v3q0 2-2 2h-3m-8 0H5q-2 0-2-2v-3M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM7 18c.9-4 9.1-4 10 0',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  layers: 'm12 2 10 5-10 5L2 7l10-5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2Zm6 5v2',
  close: 'm5 5 14 14M19 5 5 19',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7'
};

export function drawIcon(element, name) {
  element.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + paths[name] + '"/></svg>';
}

document.querySelectorAll('[data-icon]').forEach(el => drawIcon(el, el.dataset.icon));
