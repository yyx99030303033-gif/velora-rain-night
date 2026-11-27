const sceneEntry = new URLSearchParams(location.search);
if (sceneEntry.has('original')) {
  document.title = 'Threejs-Punk · 原版雨夜街道';
  import('./main.js');
} else if (sceneEntry.has('coast')) {
  import('./coast/main.js');
} else {
  import('./miami/hi3d-main.js');
}
