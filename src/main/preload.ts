import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  pauseMonitor: () => ipcRenderer.invoke('clips:pauseMonitor'),
  getImageBase64: (filePath: string) => ipcRenderer.invoke('clips:getImage', filePath),
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  maximizeWindow: () => ipcRenderer.invoke('window:maximize'),
  closeWindow: () => ipcRenderer.invoke('window:close'),
  getClips: (category?: string, pinnedOnly?: boolean) => ipcRenderer.invoke('clips:list', category, pinnedOnly),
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
