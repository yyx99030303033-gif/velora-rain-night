// Local previews avoid automatic media requests that download-manager extensions intercept.
export const localPreview = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
export const previewAudioEnabled = !localPreview || new URLSearchParams(location.search).get('audio') === '1';
