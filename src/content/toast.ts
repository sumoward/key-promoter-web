import type { FormattedShortcut } from "../shared/formatter.js";
import type { ToastPosition } from "../shared/types.js";

export const TOAST_HOST_ID = "key-promoter-web-host";

export interface ToastPayload {
  ruleId: string;
  label: string;
  formatted: FormattedShortcut;
  shownCount: number;
  taperThreshold: number;
  learned: boolean;
  durationMs: number;
  position: ToastPosition;
  onMarkLearned: (ruleId: string) => void;
}

const TOAST_STYLES = `
:host {
  all: initial;
  position: fixed;
  z-index: 2147483647;
  pointer-events: none;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
}

.kp-container {
  position: fixed;
  display: flex;
  flex-direction: column;
  gap: 8px;
  pointer-events: none;
}

.kp-container.bottom-right { bottom: 20px; right: 20px; align-items: flex-end; }
.kp-container.bottom-left { bottom: 20px; left: 20px; align-items: flex-start; }
.kp-container.top-right { top: 20px; right: 20px; align-items: flex-end; }
.kp-container.top-left { top: 20px; left: 20px; align-items: flex-start; }

.kp-toast {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 240px;
  max-width: 380px;
  padding: 10px 12px 10px 14px;
  border-radius: 12px;
  background: rgba(18, 20, 30, 0.94);
  color: #f3f5ff;
  border: 1px solid rgba(139, 148, 255, 0.28);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.36), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  opacity: 0;
  transform: translateY(10px) scale(0.98);
  transition: opacity 160ms ease, transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.kp-toast.kp-visible {
  opacity: 1;
  transform: translateY(0) scale(1);
}

.kp-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 0;
}

.kp-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.kp-label {
  font-size: 13px;
  font-weight: 600;
  color: #f8fafc;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.kp-meta {
  font-size: 11px;
  font-weight: 500;
  color: #9aa4c7;
  white-space: nowrap;
}

.kp-meta.kp-learned {
  color: #6ee7b7;
}

.kp-keys {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}

.kp-kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border-radius: 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  color: #eef2ff;
  background: linear-gradient(180deg, #2d334d 0%, #21263b 100%);
  border: 1px solid rgba(165, 180, 252, 0.34);
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.kp-sep {
  font-size: 11px;
  color: #8b95b8;
  margin: 0 2px;
}

.kp-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.kp-btn {
  all: unset;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 500;
  color: #a5b4fc;
  padding: 4px 7px;
  transition: background 120ms ease, color 120ms ease;
}

.kp-btn:hover {
  background: rgba(165, 180, 252, 0.16);
  color: #eef2ff;
}

.kp-close {
  width: 22px;
  height: 22px;
  padding: 0;
  font-size: 15px;
  color: #94a3b8;
}

.kp-close:hover {
  background: rgba(148, 163, 184, 0.16);
  color: #f8fafc;
}
`;

export class ToastManager {
  private host: HTMLElement | null = null;
  private container: HTMLDivElement | null = null;
  private activeToast: HTMLDivElement | null = null;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;
  private removeTimer: ReturnType<typeof setTimeout> | null = null;

  private ensureMounted(position: ToastPosition): HTMLDivElement {
    if (!this.host || !this.host.isConnected) {
      const existing = document.getElementById(TOAST_HOST_ID);
      if (existing) existing.remove();

      const host = document.createElement("div");
      host.id = TOAST_HOST_ID;
      const shadow = host.attachShadow({ mode: "open" });

      const style = document.createElement("style");
      style.textContent = TOAST_STYLES;

      const container = document.createElement("div");
      container.className = `kp-container ${position}`;
      container.setAttribute("role", "status");
      container.setAttribute("aria-live", "polite");

      shadow.appendChild(style);
      shadow.appendChild(container);
      document.documentElement.appendChild(host);

      this.host = host;
      this.container = container;
    } else if (this.container) {
      this.container.className = `kp-container ${position}`;
    }

    return this.container!;
  }

  show(payload: ToastPayload): void {
    const container = this.ensureMounted(payload.position);
    this.clearTimers();

    if (this.activeToast) {
      this.activeToast.remove();
      this.activeToast = null;
    }

    const toast = document.createElement("div");
    toast.className = "kp-toast";
    toast.dataset.ruleId = payload.ruleId;

    const body = document.createElement("div");
    body.className = "kp-body";

    const top = document.createElement("div");
    top.className = "kp-top";

    const label = document.createElement("span");
    label.className = "kp-label";
    label.textContent = payload.label;

    const meta = document.createElement("span");
    meta.className = payload.learned ? "kp-meta kp-learned" : "kp-meta";
    meta.textContent = payload.learned
      ? `${payload.shownCount}/${payload.taperThreshold} · Learned`
      : `${payload.shownCount}/${payload.taperThreshold}`;

    top.appendChild(label);
    top.appendChild(meta);

    const keysRow = document.createElement("div");
    keysRow.className = "kp-keys";

    payload.formatted.steps.forEach((chordTokens, stepIdx) => {
      if (stepIdx > 0) {
        const sep = document.createElement("span");
        sep.className = "kp-sep";
        sep.textContent = "then";
        keysRow.appendChild(sep);
      }
      chordTokens.forEach((token) => {
        const kbd = document.createElement("kbd");
        kbd.className = "kp-kbd";
        kbd.textContent = token;
        keysRow.appendChild(kbd);
      });
    });

    body.appendChild(top);
    body.appendChild(keysRow);

    const actions = document.createElement("div");
    actions.className = "kp-actions";

    if (!payload.learned) {
      const gotItBtn = document.createElement("button");
      gotItBtn.type = "button";
      gotItBtn.className = "kp-btn";
      gotItBtn.textContent = "Got it";
      gotItBtn.title = "Mark shortcut as learned and stop reminding";
      gotItBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        payload.onMarkLearned(payload.ruleId);
        this.dismiss();
      });
      actions.appendChild(gotItBtn);
    }

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "kp-btn kp-close";
    closeBtn.textContent = "×";
    closeBtn.setAttribute("aria-label", "Dismiss shortcut reminder");
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.dismiss();
    });
    actions.appendChild(closeBtn);

    toast.appendChild(body);
    toast.appendChild(actions);

    let remainingMs = payload.durationMs;
    const scheduleDismiss = () => {
      this.clearTimers();
      this.hideTimer = setTimeout(() => this.dismiss(), remainingMs);
    };

    toast.addEventListener("mouseenter", () => {
      this.clearTimers();
    });
    toast.addEventListener("mouseleave", () => {
      remainingMs = Math.min(payload.durationMs, 1800);
      scheduleDismiss();
    });

    container.appendChild(toast);
    this.activeToast = toast;

    requestAnimationFrame(() => {
      toast.classList.add("kp-visible");
    });

    scheduleDismiss();
  }

  dismiss(): void {
    this.clearTimers();
    const toast = this.activeToast;
    if (!toast) return;
    toast.classList.remove("kp-visible");
    this.removeTimer = setTimeout(() => {
      toast.remove();
      if (this.activeToast === toast) {
        this.activeToast = null;
      }
    }, 180);
  }

  destroy(): void {
    this.clearTimers();
    this.host?.remove();
    this.host = null;
    this.container = null;
    this.activeToast = null;
  }

  private clearTimers(): void {
    if (this.hideTimer !== null) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
    if (this.removeTimer !== null) {
      clearTimeout(this.removeTimer);
      this.removeTimer = null;
    }
  }
}
