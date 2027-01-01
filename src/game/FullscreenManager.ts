export interface FullscreenState {
  active: boolean;
  supported: boolean;
  notice: string | null;
}

type FullscreenListener = (state: FullscreenState) => void;

interface WebkitDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface WebkitElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

/**
 * Reliable cross-browser Fullscreen API controller for PC and Android/mobile.
 * - Requests fullscreen strictly inside user gestures.
 * - Verifies actual browser fullscreen state before reporting success.
 * - Never fakes fullscreen if unsupported or blocked; emits clear feedback messages.
 * - Dispatches window resize on transitions so Phaser and responsive UI snap immediately.
 */
class FullscreenManagerImpl {
  private listeners = new Set<FullscreenListener>();
  private notice: string | null = null;
  private noticeTimer: number | null = null;
  private initialized = false;

  public init(): void {
    if (this.initialized || typeof document === 'undefined') return;
    this.initialized = true;
    const onChange = () => {
      this.emit();
      window.requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
      });
    };
    const onError = () => {
      this.showNotice('Browser ne fullscreen request block kar di.');
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange as EventListener);
    document.addEventListener('fullscreenerror', onError);
    document.addEventListener('webkitfullscreenerror', onError as EventListener);
  }

  public getFullscreenElement(): Element | null {
    if (typeof document === 'undefined') return null;
    const doc = document as WebkitDocument;
    return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
  }

  public isFullscreen(): boolean {
    return this.getFullscreenElement() !== null;
  }

  public isSupported(): boolean {
    if (typeof document === 'undefined') return false;
    const doc = document as WebkitDocument;
    const root = document.documentElement as WebkitElement;
    const hasRequest =
      typeof root.requestFullscreen === 'function' ||
      typeof root.webkitRequestFullscreen === 'function';
    const enabled =
      typeof doc.fullscreenEnabled === 'boolean'
        ? doc.fullscreenEnabled
        : typeof doc.webkitFullscreenEnabled === 'boolean'
        ? doc.webkitFullscreenEnabled
        : hasRequest;
    return hasRequest && enabled;
  }

  public getState(): FullscreenState {
    return {
      active: this.isFullscreen(),
      supported: this.isSupported(),
      notice: this.notice,
    };
  }

  public subscribe(fn: FullscreenListener): () => void {
    this.init();
    this.listeners.add(fn);
    fn(this.getState());
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(): void {
    const snap = this.getState();
    this.listeners.forEach((fn) => fn(snap));
  }

  public showNotice(message: string): void {
    this.notice = message;
    if (this.noticeTimer !== null) {
      window.clearTimeout(this.noticeTimer);
    }
    this.emit();
    this.noticeTimer = window.setTimeout(() => {
      this.notice = null;
      this.noticeTimer = null;
      this.emit();
    }, 3600);
  }

  public clearNotice(): void {
    if (this.noticeTimer !== null) {
      window.clearTimeout(this.noticeTimer);
      this.noticeTimer = null;
    }
    if (this.notice !== null) {
      this.notice = null;
      this.emit();
    }
  }

  public async toggle(): Promise<boolean> {
    this.init();
    if (this.isFullscreen()) {
      return this.exit();
    }
    return this.enter();
  }

  public async enter(): Promise<boolean> {
    if (typeof document === 'undefined') return false;
    if (!this.isSupported()) {
      this.showNotice('Is browser ya device mein Fullscreen supported nahi hai.');
      this.emit();
      return false;
    }

    const root = document.documentElement as WebkitElement;
    try {
      if (typeof root.requestFullscreen === 'function') {
        await root.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
      } else if (typeof root.webkitRequestFullscreen === 'function') {
        await Promise.resolve(root.webkitRequestFullscreen());
      } else {
        this.showNotice('Is browser mein Fullscreen API uplabdh nahi hai.');
        return false;
      }

      // Verify browser actually entered fullscreen (never pretend it worked!)
      const entered = this.isFullscreen();
      if (!entered) {
        this.showNotice('Fullscreen activate nahi ho saka. Browser permission check karein.');
      }
      this.emit();
      window.requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
      return entered;
    } catch {
      this.showNotice('Browser ne fullscreen request reject kar di.');
      this.emit();
      return false;
    }
  }

  public async exit(): Promise<boolean> {
    if (typeof document === 'undefined') return false;
    if (!this.isFullscreen()) return true;
    const doc = document as WebkitDocument;
    try {
      if (typeof doc.exitFullscreen === 'function') {
        await doc.exitFullscreen();
      } else if (typeof doc.webkitExitFullscreen === 'function') {
        await Promise.resolve(doc.webkitExitFullscreen());
      }
      this.emit();
      window.requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
      return !this.isFullscreen();
    } catch {
      this.showNotice('Fullscreen band karne ke liye Escape dabayein.');
      this.emit();
      return false;
    }
  }
}

export const FullscreenManager = new FullscreenManagerImpl();
