import { download, pickFiles } from './files';
import { buildProjectFile, openProjectFile, PROJECT_ACCEPT, PROJECT_EXTENSION } from './project';
import { requestPersistence } from './storage';
import { projectStore } from './store';
import { ui } from './ui';
import { startOfflineSupport } from './update';
import { ZipTooLargeError } from './zip';

/**
 * What the app asks of the browser. Work lives in the browser's storage; exporting a
 * project file is how you keep a copy, and opening one replaces what's there.
 */
export const platform = {
  /** Set up what's needed at startup. */
  start(): void {
    startOfflineSupport();
    keepStorageOnceThereAreFiles();
  },

  /** Download a file the app makes, once `make` has made it. Resolves to whether it was saved. */
  async saveFile(filename: string, make: () => Promise<Blob>): Promise<boolean> {
    download(await make(), filename);
    return true;
  },

  /** Keep the project: export a copy of it. Resolves to whether it was kept. */
  async keepProject(): Promise<boolean> {
    if (ui.get().busy || ui.get().importing) return false;
    if (!Object.keys(projectStore.project.photos).length) {
      ui.set({ notice: 'Add some photos before exporting.' });
      return false;
    }
    try {
      const file = await buildProjectFile();
      download(file, `photo-book-${new Date().toISOString().slice(0, 10)}${PROJECT_EXTENSION}`);
      return true;
    } catch (e) {
      ui.set({ notice: e instanceof ZipTooLargeError ? e.message : "Couldn't export the project." });
      return false;
    }
  },

  /** Choose a project file and open it. */
  openProject(): void {
    if (ui.get().importing) return;
    pickFiles(PROJECT_ACCEPT, false, ([file]) => file && void openProjectFile(file));
  },

  /** Call `finish` with an Instagram sign-in that's come back (its URL's fragment), if one has. */
  onSignInReturn(finish: (fragment: string) => void): void {
    const { hash } = location;
    if (!/[#&]instagram(_error)?=/.test(hash)) return;
    // Out of the address bar right away (it's useless without this tab's verifier, but still).
    history.replaceState(history.state, '', location.pathname + location.search);
    finish(hash);
  },

  /** Make the window fullscreen, or not, to present the preview. */
  setFullscreen(on: boolean): void {
    // Refused (an embedded page, say), it stays a full-window preview.
    if (on) void document.documentElement.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  },

  /** Call `change` when the window goes in or out of fullscreen (also by the browser's own Esc); returns a stop. */
  watchFullscreen(change: (on: boolean) => void): () => void {
    const onChange = () => change(document.fullscreenElement !== null);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  },
};

/** Once the project has photos, ask (once) for the browser not to clear its storage. */
function keepStorageOnceThereAreFiles(): void {
  const stop = projectStore.subscribe(() => {
    if (!Object.keys(projectStore.project.photos).length) return;
    stop();
    void requestPersistence();
  });
}
