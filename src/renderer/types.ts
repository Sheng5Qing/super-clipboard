export type { Clip, Category, CategoryCount } from '../shared/types';

declare global {
  interface Window {
    api: {
      getClips: (category?: string) => Promise<import('../shared/types').Clip[]>;
      searchClips: (query: string) => Promise<import('../shared/types').Clip[]>;
      deleteClip: (id: number) => Promise<void>;
      togglePin: (id: number) => Promise<import('../shared/types').Clip>;
      onNewClip: (cb: (clip: import('../shared/types').Clip) => void) => () => void;
      onClipUpdated: (cb: (clip: import('../shared/types').Clip) => void) => () => void;
    };
  }
}
