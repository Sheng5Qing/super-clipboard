import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  getClips: (category?: string) => ipcRenderer.invoke('clips:list', category),
  searchClips: (query: string) => ipcRenderer.invoke('clips:search', query),
  deleteClip: (id: number) => ipcRenderer.invoke('clips:delete', id),
  togglePin: (id: number) => ipcRenderer.invoke('clips:togglePin', id),
  onNewClip: (cb: (clip: unknown) => void) => {
    ipcRenderer.on('clips:new', (_e, clip) => cb(clip));
    return () => ipcRenderer.removeAllListeners('clips:new');
  },
  onClipUpdated: (cb: (clip: unknown) => void) => {
    ipcRenderer.on('clips:updated', (_e, clip) => cb(clip));
    return () => ipcRenderer.removeAllListeners('clips:updated');
  },
});
