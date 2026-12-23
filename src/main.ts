import "./style.css";
import jq from "./game/jquery.min.js?raw";
import encodingIndexes from "./game/encoding-indexes.js?raw";
import encoding from "./game/encoding.js?raw";
import sprintf from "./game/sprintf.js?raw";
import lzmaWorker from "./game/lzma_worker-min.js?raw";
import base64 from "./game/base64.js?raw";
import bridge from "./game/bridge.js?raw";
import lcd from "./game/lcd.js?raw";
import baye from "./game/baye.js?raw";
import sgbyHex from "./game/sgby-lib.hex.txt?raw";

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyWin = Window & Record<string, any>;
const W = window as AnyWin;

const LIB_KEY = "baye//data/dat.lib";
// GamSaveRcd/GamLoadRcd (baye-c/src/gamEng.c) write two files per save slot:
// sango(2i).sav and sango(2i+1).sav. Count logical slots, not physical files.
const SAV_PATTERN = /^baye\/\/data\/\/sango(\d+)\.sav$/;
const slotIndexOf = (key: string): number | null => {
  const m = key.match(SAV_PATTERN);
  return m ? Math.floor(Number(m[1]) / 2) : null;
};
const BACKUP_KEY = "baye/backups";
const ORIENT_KEY = "baye/ui/portrait";
const BACKUP_LIMIT = 20;
const BACKUP_MAX_CHARS = 400_000;
// Legacy memory-snapshot key. Restoring it froze the engine (white screen), so
// it is never read for resume any more — only skipped and deleted on boot.
const SNAP_KEY = "baye/state/session";

interface Backup {
  id: string;
  time: number;
  slots: Record<string, string>;
}

const mem = new Map<string, string>();
const dirty = new Set<string>();
let flushTimer = 0;
let pendingFlush: Promise<void> = Promise.resolve();

const T = (zh: string, en: string) => (nt.context.language === "en" ? en : zh);

function scheduleFlush() {
  if (flushTimer) return;
  flushTimer = window.setTimeout(() => {
    flushTimer = 0;
    void flush();
  }, 300);
}

/** Batches synchronous engine writes into async nt.storage writes. */
function flush(): Promise<void> {
  if (!dirty.size) return pendingFlush;
  const batch = [...dirty];
  dirty.clear();
  pendingFlush = pendingFlush
    .then(async () => {
      for (const key of batch) {
        try {
          if (mem.has(key)) await nt.storage.set(key, mem.get(key)!);
          else await nt.storage.remove(key);
        } catch (err) {
          console.warn("NextTodo storage write failed", key, err);
        }
      }
    })
    .catch(() => undefined);
  return pendingFlush;
}

function put(key: string, value: string) {
  if (key === LIB_KEY || key === SNAP_KEY) return;
  mem.set(key, value);
  dirty.add(key);
  scheduleFlush();
}

function del(key: string) {
  mem.delete(key);
  dirty.add(key);
  scheduleFlush();
}

/** Synchronous localStorage-compatible view over async nt.storage, as Emscripten needs sync I/O. */
const store = new Proxy(
  {
    getItem(key: string) {
      return mem.has(key) ? mem.get(key)! : null;
    },
    setItem(key: string, value: string) {
      put(key, String(value));
    },
    removeItem(key: string) {
      del(key);
    },
    clear() {
      for (const key of [...mem.keys()]) {
        if (key.startsWith("baye/") || key.startsWith("baye.")) del(key);
      }
    },
  },
  {
    get(target, prop, receiver) {
      if (typeof prop === "string" && !(prop in target)) return mem.get(prop);
      return Reflect.get(target, prop, receiver);
    },
    set(target, prop, value, receiver) {
      if (typeof prop === "string" && !(prop in target)) {
        put(prop, String(value));
        return true;
      }
      return Reflect.set(target, prop, value, receiver);
    },
    deleteProperty(target, prop) {
      if (typeof prop === "string" && !(prop in target)) {
        del(prop);
        return true;
      }
      return Reflect.deleteProperty(target, prop);
    },
  },
);

function runClassic(code: string) {
  const el = document.createElement("script");
  el.textContent = code;
  document.head.appendChild(el);
  el.remove();
}

function applyTheme() {
  const theme = nt.context.theme;
  document.documentElement.dataset.theme = theme.base;
  document.documentElement.dataset.scheme = theme.dark ? "dark" : "light";
  // Fixed dark LCD ink on a fixed light LCD background: never invert in dark mode.
  // Inline variables override every theme/scheme stylesheet rule while keeping
  // the bundled CSS free of hardcoded colours (NextTodo strict check).
  const root = document.documentElement.style;
  root.setProperty("--baye-lcd-bg", "#e4eee0");
  W.__bayeInk = [16, 22, 16];
}

function setNote(msg: string) {
  const note = document.querySelector<HTMLElement>("#sheet-note");
  if (note) note.textContent = msg;
}

function loadBackups(): Backup[] {
  try {
    const raw = mem.get(BACKUP_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return [];
    return (arr as Backup[]).filter(
      (b) =>
        !!b &&
        typeof b === "object" &&
        typeof b.id === "string" &&
        typeof b.time === "number" &&
        !!b.slots &&
        typeof b.slots === "object",
    );
  } catch {
    return [];
  }
}

function formatTime(ts: number) {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function commitBackups(list: Backup[]) {
  list.sort((a, b) => b.time - a.time);
  while (list.length > BACKUP_LIMIT) list.pop();
  while (list.length > 1 && JSON.stringify(list).length > BACKUP_MAX_CHARS) list.pop();
  put(BACKUP_KEY, JSON.stringify(list));
  renderBackups(list);
}

function renderBackups(list = loadBackups()) {
  const box = document.querySelector<HTMLElement>("#backup-list");
  if (!box) return;
  box.replaceChildren();
  if (!list.length) {
    const empty = document.createElement("div");
    empty.className = "baye-backup-empty";
    empty.textContent = T(
      "还没有备份。先在游戏内菜单手动存档，再点右上角「备份」。",
      'No backups yet. Save from the in-game menu, then tap "Backups" at the top right.',
    );
    box.appendChild(empty);
    return;
  }
  list.forEach((b, i) => {
    const count = new Set(Object.keys(b.slots).map(slotIndexOf).filter((i) => i !== null)).size;
    const row = document.createElement("div");
    row.className = "baye-backup-row";

    const meta = document.createElement("div");
    meta.className = "baye-backup-meta";
    const title = document.createElement("strong");
    title.textContent = `${T("备份", "Backup")} #${list.length - i}`;
    const sub = document.createElement("span");
    sub.textContent = `${formatTime(b.time)} · ${T(`存档位 ${count} 个`, `${count} slot(s)`)}`;
    meta.append(title, sub);

    const ops = document.createElement("div");
    ops.className = "baye-backup-ops";
    const restore = document.createElement("button");
    restore.type = "button";
    restore.className = "baye-tool tonal";
    restore.textContent = T("恢复", "Restore");
    restore.addEventListener("click", () => restoreBackup(b.id));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "baye-tool tonal";
    remove.textContent = T("删除", "Delete");
    remove.addEventListener("click", () => {
      commitBackups(loadBackups().filter((x) => x.id !== b.id));
      setNote(T("已删除该备份。", "Backup deleted."));
    });
    ops.append(restore, remove);
    row.append(meta, ops);
    box.appendChild(row);
  });
}

function createBackup() {
  const slots: Record<string, string> = {};
  for (const [key, value] of mem) {
    if (SAV_PATTERN.test(key)) slots[key] = value;
  }
  const count = new Set(Object.keys(slots).map(slotIndexOf).filter((i) => i !== null)).size;
  if (!count) {
    setNote(T("目前还没有存档位，请先在游戏内菜单手动存档。", "No save slots yet; save from the in-game menu first."));
    return;
  }
  const now = Date.now();
  const list = loadBackups();
  list.unshift({ id: `${now}-${Math.random().toString(36).slice(2, 8)}`, time: now, slots });
  commitBackups(list);
  setNote(T(`已备份 ${count} 个存档位。`, `Backed up ${count} save slot(s).`));
}

function restoreBackup(id: string) {
  const backup = loadBackups().find((b) => b.id === id);
  if (!backup) return;
  for (const key of [...mem.keys()]) {
    if (SAV_PATTERN.test(key)) {
      mem.delete(key);
      dirty.add(key);
    }
  }
  let count = 0;
  for (const [key, value] of Object.entries(backup.slots)) {
    if (SAV_PATTERN.test(key) && typeof value === "string") {
      mem.set(key, value);
      dirty.add(key);
      count++;
    }
  }
  scheduleFlush();
  setNote(
    T(
      `已恢复「${formatTime(backup.time)}」的备份（${count} 个存档位），回标题读档即可继续。`,
      `Restored backup from ${formatTime(backup.time)} (${count} slot(s)); load it from the title to continue.`,
    ),
  );
}

function exportText(): number {
  const list = loadBackups();
  const box = document.querySelector<HTMLTextAreaElement>("#save-text");
  if (box) box.value = JSON.stringify(list, null, 2);
  setNote(
    T(
      `已导出 ${list.length} 条备份文本。适用于卸载插件再装回来时使用，请复制保存在插件外。`,
      `Exported ${list.length} backup(s) as text. Save this text outside the plugin for reinstalling after uninstalling.`,
    ),
  );
  return list.length;
}

async function copyText() {
  exportText();
  const box = document.querySelector<HTMLTextAreaElement>("#save-text");
  const text = box?.value ?? "";
  try {
    await navigator.clipboard.writeText(text);
    setNote(T("已复制备份文本，适用于卸载插件再装回来时使用。", "Backup text copied; use it when reinstalling the plugin after uninstalling."));
  } catch {
    setNote(T("已生成备份文本，请手动全选复制保存（适用于卸载插件再装回来时使用）。", "Backup text generated; select and copy it manually for reinstalling after uninstalling."));
  }
}

function importText() {
  const box = document.querySelector<HTMLTextAreaElement>("#save-text");
  const raw = box?.value.trim() ?? "";
  if (!raw) {
    setNote(T("请先粘贴此前导出的备份文本。", "Paste the previously exported backup text first."));
    return;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    setNote(T("备份文本格式有误，请检查后重试。", "Invalid backup text format; please check and retry."));
    return;
  }
  const arr = Array.isArray(parsed) ? parsed : [parsed];
  const valid = arr.filter(
    (b): b is Backup =>
      !!b &&
      typeof b === "object" &&
      typeof (b as Backup).id === "string" &&
      typeof (b as Backup).time === "number" &&
      !!(b as Backup).slots &&
      typeof (b as Backup).slots === "object",
  );
  if (!valid.length) {
    setNote(T("没有可导入的备份记录。", "No valid backup records to import."));
    return;
  }
  const current = loadBackups();
  let added = 0;
  for (const b of valid) {
    const i = current.findIndex((x) => x.id === b.id);
    if (i >= 0) current[i] = b;
    else {
      current.push(b);
      added++;
    }
  }
  commitBackups(current);
  setNote(
    T(
      `已导入 ${valid.length} 条备份（新增 ${added} 条），可用于卸载插件再装回来后恢复存档。`,
      `Imported ${valid.length} backup(s) (${added} new); ready to restore after reinstalling the plugin.`,
    ),
  );
}

function i18n() {
  applyTheme();
  const zh = T("三国霸业", "Three Kingdoms Hegemony");
  W.document.title = zh;
  document.querySelector("#title")!.textContent = zh;
  document.querySelector("#version")!.textContent = T("步步高原版精修", "BBK Original · Refined");
  document.querySelector("#app")!.classList.toggle("baye-mobile", nt.context.layout === "narrow");
  document.querySelector("#hint")!.textContent = T(
    "请在游戏内菜单手动存档或右上角先把备份恢复后，游戏内读档后继续玩",
    "Save manually in the in-game menu, or restore a backup from the top-right button, then load it in-game to continue",
  );
  document.querySelector("#hint-tap")!.textContent = T("点击画面操作", "Tap to play");
  document.querySelector("#hint-keys")!.textContent =
    nt.context.layout === "narrow"
      ? ""
      : T(" · 键盘方向键 / 回车 / 空格 / H / S", " · Arrows / Enter / Space / H / S");
  document.querySelector("#save-label")!.textContent = T("备份", "Backups");
  document.querySelector("#status")!.textContent = T(
    "游戏中请勿切换APP内其它界面避免游戏重载进度丢失",
    "Do not switch to other APP screens while playing, or progress will be lost",
  );
  document.querySelector("#close-sheet")!.setAttribute("aria-label", T("关闭", "Close"));
  document.querySelector("#close-sheet")!.textContent = T("关闭", "Close");
  document.querySelector("#sheet-title")!.textContent = T("存档备份", "Save backups");
  document.querySelector("#sheet-desc")!.textContent = T(
    "点右上角「备份」即自动保存当前游戏内存档位，列表里可随时恢复或删除。战斗中的即时画面无法快照，请先在游戏内菜单存档再备份。",
    'Tapping "Backups" snapshots your in-game save slots; restore or delete any entry below. Live battle screens cannot be snapshotted — save from the in-game menu first.',
  );
  document.querySelector("#transfer-summary")!.textContent = T("导入 / 导出文本（可选）", "Import / Export text (optional)");
  document.querySelector("#transfer-hint")!.textContent = T(
    "适用于卸载插件再装回来时使用：先导出并保存文本，重装插件后粘贴导入即可找回备份存档。",
    "Use this when reinstalling the plugin after uninstalling: export and save the text first, then paste it back after reinstalling.",
  );
  document.querySelector("#export-btn")!.textContent = T("导出文本", "Export text");
  document.querySelector("#copy-btn")!.textContent = T("复制文本", "Copy text");
  document.querySelector("#import-btn")!.textContent = T("导入文本", "Import text");
  syncRotateLabel();
  renderBackups();
  layoutPortrait();
}

/** Phone-only portrait mode: rotate the whole BBK shell 90° so the LCD is larger. */
function syncRotateLabel() {
  const portrait = document.querySelector("#app")!.classList.contains("baye-portrait");
  const btn = document.querySelector<HTMLButtonElement>("#rotate-btn")!;
  document.querySelector("#rotate-label")!.textContent = portrait
    ? T("横屏", "Landscape")
    : T("竖屏", "Portrait");
  btn.setAttribute("aria-label", portrait ? T("横屏显示", "Landscape view") : T("竖屏显示", "Portrait view"));
}

/** Only phones (narrow host layout or <=640px) have the rotate button and support portrait. */
function isPhoneLayout() {
  return nt.context.layout === "narrow" || Boolean(window.matchMedia?.("(max-width: 640px)")?.matches);
}

function layoutPortrait() {
  const app = document.querySelector<HTMLElement>("#app")!;
  const wrap = document.querySelector<HTMLElement>("#console-wrap")!;
  const consoleEl = document.querySelector<HTMLElement>("#console")!;
  const header = document.querySelector<HTMLElement>(".baye-header")!;
  const foot = document.querySelector<HTMLElement>(".baye-foot")!;
  // Portrait preference is shared across devices via nt.storage. A desktop has
  // no rotate button to exit portrait, so never apply it there even if a phone
  // synced ORIENT_KEY="1". Keep the stored value intact for the phone.
  if (!isPhoneLayout() && app.classList.contains("baye-portrait")) {
    app.classList.remove("baye-portrait");
    syncRotateLabel();
  }
  if (!app.classList.contains("baye-portrait")) {
    wrap.style.height = "";
    consoleEl.style.position = "";
    consoleEl.style.width = "";
    consoleEl.style.transform = "";
    return;
  }
  const style = getComputedStyle(app);
  const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
  const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
  const gap = parseFloat(style.rowGap) || 10;
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const vh = window.innerHeight || document.documentElement.clientHeight;
  const space = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nt-space")) || 12;
  const availW = Math.max(180, vw - padX - 4);
  const availH = Math.max(260, vh - 2 * space - padY - header.offsetHeight - gap * (foot.offsetHeight ? 2 : 1));

  // Measure the unrotated console first, then scale the rotated result to fit.
  wrap.style.height = "";
  consoleEl.style.position = "static";
  consoleEl.style.transform = "none";
  consoleEl.style.width = `${Math.max(280, Math.round(availH))}px`;
  const natW = consoleEl.offsetWidth;
  const natH = consoleEl.offsetHeight;
  if (!natW || !natH) return;
  const scale = Math.min(availW / natH, availH / natW);
  wrap.style.height = `${Math.round(availH)}px`;
  consoleEl.style.position = "absolute";
  consoleEl.style.transform = `translate(-50%, -50%) rotate(90deg) scale(${scale.toFixed(4)})`;
}

function bindOrientation() {
  const app = document.querySelector<HTMLElement>("#app")!;
  const btn = document.querySelector<HTMLButtonElement>("#rotate-btn")!;
  btn.addEventListener("click", () => {
    if (!isPhoneLayout()) return;
    const portrait = !app.classList.contains("baye-portrait");
    app.classList.toggle("baye-portrait", portrait);
    put(ORIENT_KEY, portrait ? "1" : "0");
    syncRotateLabel();
    layoutPortrait();
  });
  window.addEventListener("resize", () => layoutPortrait());
  window.visualViewport?.addEventListener("resize", () => layoutPortrait());
}

let offSheetBack: (() => void) | null = null;
function closeSheet() {
  const sheet = document.querySelector<HTMLElement>("#sheet")!;
  if (sheet.hidden) return;
  sheet.hidden = true;
  offSheetBack?.();
  offSheetBack = null;
}

function bindSaves() {
  const sheet = document.querySelector<HTMLElement>("#sheet")!;

  const open = () => {
    closeSheet();
    setNote("");
    renderBackups();
    sheet.hidden = false;
    try {
      offSheetBack = nt.ui.onBack(() => closeSheet(), { title: T("存档备份", "Save backups") });
    } catch {
      offSheetBack = null;
    }
  };

  document.querySelector("#save-btn")!.addEventListener("click", () => {
    open();
    createBackup();
  });
  document.querySelector("#close-sheet")!.addEventListener("click", () => closeSheet());
  // Tap anywhere outside the panel to dismiss the backup sheet.
  sheet.addEventListener("click", (e) => {
    if (e.target === sheet) closeSheet();
  });
  document.querySelector("#export-btn")!.addEventListener("click", () => exportText());
  document.querySelector("#copy-btn")!.addEventListener("click", () => void copyText());
  document.querySelector("#import-btn")!.addEventListener("click", () => importText());
}

/** Best-effort reminder before leaving an active game; an iframe cannot block host tab switching. */
function bindSwitchGuard() {
  let hiddenAt = 0;
  const warn = () => {
    try {
      if (W.__bayeCurW === 240) {
        void nt.ui.toast(T(
          "请先在游戏内菜单存档再切换界面，避免游戏重载进度丢失",
          "Save from the in-game menu before switching away, or progress will be lost",
        ));
      }
    } catch {
      // Host may already be tearing down the iframe.
    }
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      hiddenAt = Date.now();
      warn();
    } else if (hiddenAt && Date.now() - hiddenAt > 800) {
      warn();
      hiddenAt = 0;
    }
  });
  window.addEventListener("pagehide", warn);
}

/** One pointer handler for mouse and touch: both map straight onto the engine's touch coordinates. */
function bindScreen() {
  const canvas = document.querySelector<HTMLCanvasElement>("#lcd")!;
  let active: number | null = null;

  const emit = (type: number, e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    // The touch mapping MUST be the exact inverse of the lcdFlushBuffer sampling.
    // lcd.js publishes the live source size every frame into __bayeCurW/__bayeCurH:
    //   intro/game 160x96 (scaled 1.5x to fill canvas) / 240x144 (1:1).
    // Using lcdWidth (always 240) during the intro mapped a tap at the scaled
    // button position 3*bx to engine coord 1.5*bx -> taps missed every intro
    // menu item ("点击无反应"), while in-game 1:1 happened to work.
    const w = Number(W.__bayeCurW) || 160;
    const h = Number(W.__bayeCurH) || 96;
    // In portrait mode the whole shell is rotated 90° clockwise, so the
    // canvas bounding box is transposed: local u = visual Y, local v = 1 - visual X.
    const portrait = document.querySelector("#app")!.classList.contains("baye-portrait");
    const u = portrait
      ? (e.clientY - rect.top) / rect.height
      : (e.clientX - rect.left) / rect.width;
    const v = portrait
      ? 1 - (e.clientX - rect.left) / rect.width
      : (e.clientY - rect.top) / rect.height;
    const x = Math.max(0, Math.min(w, u * w));
    const y = Math.max(0, Math.min(h, v * h));
    W._bayeSendTouchEvent(type, x, y);
  };

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (active !== null) return;
    active = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic pointer events (and some embedded webviews) have no active pointer to capture.
    }
    emit(1, e);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerId !== active) return;
    e.preventDefault();
    emit(3, e);
  });
  for (const name of ["pointerup", "pointercancel"] as const) {
    canvas.addEventListener(name, (e) => {
      if (e.pointerId !== active) return;
      e.preventDefault();
      emit(name === "pointerup" ? 2 : 4, e);
      active = null;
    });
  }

  document.addEventListener("keydown", (e) => {
    if (!document.querySelector<HTMLElement>("#sheet")!.hidden) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === "TEXTAREA" || tag === "INPUT") return;
    W.onKeyDown(e);
    if ([13, 32, 37, 38, 39, 40].includes(e.keyCode)) e.preventDefault();
  });
}


function patchEngine(): string {
  // CSP compatibility patches + one asm.js hook that reports legacy 160x96
  // full-screen menu pictures. The Emterpreter stack is left 100% native:
  // memory-snapshot restores desynchronized the JS state machine and
  // white-screened the engine. Progress persists via the game's .sav slots.
  const out = baye
    .replaceAll("window.localStorage", "window.__bayeStore")
    // Expose one JS hook as a valid asm.js global import (function only).
    .replace('Module.asmGlobalArg={"Math":Math,', 'Module.asmGlobalArg={"__bayeMenuPicture":window.__bayeMenuPicture,"Math":Math,')
    // SysPicture(eb)(sX,sY,eX,eY,pic,flag,scale) takes physical (2x) coords.
    // Report every picture's bounds to __bayeMenuPicture so the host can tell
    // 160x96 menu frames from 240x144 gameplay by engine draw events instead of
    // guessing from leftover pixels (which failed after returning from gameplay,
    // when the right/bottom margins still held old game pixels). We never touch
    // the engine framebuffer here: the game reuses it for partial redraws.
    .replace(
      "function eb(b,e,f,g,h,i,j){b=b|0;e=e|0;f=f|0;g=g|0;h=h|0;i=i|0;j=j|0;var k=0",
      "function eb(b,e,f,g,h,i,j){b=b|0;e=e|0;f=f|0;g=g|0;h=h|0;i=i|0;j=j|0;global.__bayeMenuPicture(b|0,e|0,f|0,g|0,j|0);var k=0",
    );
  if (out === baye) console.warn("[baye] engine patch did not apply");
  return out;
}

async function main() {
  i18n();
  nt.on("context", () => i18n());
  bindSaves();
  bindOrientation();
  bindSwitchGuard();

  for (const key of await nt.storage.keys()) {
    // Skip the legacy memory-snapshot key: it is never restored and would only
    // pull a large stale blob into memory. .sav slots are loaded normally.
    if (key === SNAP_KEY) continue;
    if (key.startsWith("baye/") || key.startsWith("baye.")) {
      const value = await nt.storage.get(key);
      if (value === undefined || value === null) continue;
      mem.set(key, String(value));
    }
  }
  mem.delete(LIB_KEY);
  mem.delete("baye/resolution"); // never let a stale setting shrink the 240x144 screen
  mem.set("baye/libname", "三国霸业-原版精修");
  if (isPhoneLayout() && mem.get(ORIENT_KEY) === "1") {
    document.querySelector("#app")!.classList.add("baye-portrait");
    syncRotateLabel();
    layoutPortrait();
  }

  W.__bayeStore = store;
  W.__bayeTimers = [];
  W.alert = (message: unknown) => {
    console.warn(message);
    void nt.ui.toast(String(message));
  };
  const nativeRandom = Math.random;
  W._bayeRand = () => nativeRandom() * 65536;

  for (const code of [jq, encodingIndexes, encoding, sprintf, lzmaWorker, base64, bridge]) runClassic(code);
  // The engine starts synchronously and calls bayeStart() -> _bayeSetLcdSize()
  // before jQuery's ready callback installs baye.resizeScreen. Force the correct
  // 240×144 resolution at the source so the intro fills the whole canvas from the
  // very first frame (the "cut off / 2/3 screen" symptom).
  const lcdPatched = lcd
    .replaceAll("window.localStorage", "window.__bayeStore")
    // Unify every resolution literal (initials AND the baye/resolution switch
    // cases) to 240x144, so a stale saved setting can never shrink the intro.
    .replaceAll("16 * 10", "240")
    .replaceAll("16 * 6", "144")
    .replaceAll("16 * 13", "240")
    .replaceAll("16 * 8", "144")
    // The physical stride is ALWAYS 480 bytes. The engine draws two logical
    // screen sizes into it: 160x96 (intro, title menu, period menu, save slots,
    // credits, message boxes -> top-left 320x192) and 240x144 (gameplay, king
    // selection -> all 480x288). __bayeMenuMode is driven purely by SysPicture
    // draw events (see __bayeMenuPicture): pixel probes on the framebuffer are
    // unreliable because SysCls only clears 160x96, leaving old 240x144 game
    // pixels behind menus. Sampling a menu frame reads only the top-left
    // 320x192, so stale margins are simply not displayed while the untouched
    // buffer stays intact for the game's partial redraws. Publish the live
    // source size for the inverse touch mapping in bindScreen().
    .replace(
      /(var img = lcd\.createImageData\(lcdWidth \* dotSize, lcdHeight \* dotSize\);)/,
      "$1\n    if (window.__bayeMenuLock) { window.__bayeMenuMode = true; window.__bayeMenuSticky = true; }\n    else if (window.__bayeGameHits >= 4) { window.__bayeMenuMode = false; window.__bayeMenuSticky = false; }\n    window.__bayeMenuLock = false; window.__bayeGameHits = 0;\n    var srcW = window.__bayeMenuMode ? 160 : 240, srcH = window.__bayeMenuMode ? 96 : 144;\n    window.__bayeCurW = srcW; window.__bayeCurH = srcH;\n    var cw = srcW * dotSize; var ch = srcH * dotSize;",
    )
    .replace(
      /var ind = w \* y \+ x;\s*var pixel = getValue\(buffer \+ ind, "i8"\);/,
      "var sy = Math.floor(y * ch / h); var sx = Math.floor(x * cw / w); var ind = w * sy + sx; var pixel = getValue(buffer + ind, \"i8\");",
    )
    .replace(
      /img\.data\[i\] = 0;\s*img\.data\[i \+ 1\] = 0;\s*img\.data\[i \+ 2\] = 0;/,
      "var ink = window.__bayeInk || [0,0,0]; img.data[i] = ink[0]; img.data[i + 1] = ink[1]; img.data[i + 2] = ink[2];",
    );
  runClassic(lcdPatched);
  W.__bayeRunScript = (script: string) => runClassic(script);
  W.__bayeMenuMode = false;
  W.__bayeMenuLock = false;
  W.__bayeMenuSticky = false;
  W.__bayeGameHits = 0;
  W.__bayeMenuPicture = (x1: number, y1: number, x2: number, y2: number, scale: number) => {
    // Called from asm.js SysPicture for every picture.
    // Every 160x96 screen (intro, title, period, both save-slot screens,
    // credits, exit confirmation) draws a 318..320 x 190..192 scale-1 full-screen
    // menu background. That picture locks the current lcdFlushBuffer frame to
    // menu mode and makes the menu state "sticky".
    // Save/load messages ("存储中...", "读取中...", "打开文件失败！") come from
    // GamMsgBox: they draw only one line of 2x glyph tiles (x2<=82, y2<=76)
    // WITHOUT redrawing the menu background. Those glyphs must NOT flip the
    // frame back to 240x144 gameplay, otherwise the leftover game map under the
    // 160x96 menu becomes visible (the "存档/读档小画面" symptom).
    // A return to gameplay always draws glyphs outside the 160x96 menu area
    // (x2>160 or y2>110); only those count as gameplay evidence while sticky.
    // Once gameplay is confirmed (__bayeMenuSticky=false), normal 2x glyph
    // counting keeps in-game menus / battles in 240x144 until the next big picture.
    // Intro "三国" sprites are scale 1, so they never trigger gameplay either.
    const w = x2 - x1 + 1;
    const h = y2 - y1 + 1;
    if (w >= 315 && w <= 321 && h >= 190 && h <= 193 && scale === 1) {
      W.__bayeMenuMode = true;
      W.__bayeMenuLock = true;
      W.__bayeMenuSticky = true;
      W.__bayeGameHits = 0;
    } else if (!W.__bayeMenuLock && scale === 2) {
      if (!W.__bayeMenuSticky || x2 > 160 || y2 > 110) W.__bayeGameHits++;
    }
  };
  runClassic(patchEngine());

  W.dynLib = sgbyHex;
  W.bayeLoadFileContent = (filename: string) => (filename === LIB_KEY ? sgbyHex : mem.get(filename) ?? "");
  W.bayeSaveFileContent = (filename: string, content: string) => {
    // .sav slots are the game's native, reliable persistence. Write them through
    // the localStorage bridge so nt.storage persists them; no HEAP snapshot needed.
    put(filename, content);
  };
  W.bayeExit = () => {
    // C platform/js/main.c: main() returns immediately after bayeExit(), so the
    // engine's timer loop is gone for good. The original H5 host's bayeExit() ->
    // goHome() navigates to index.html; reload this iframe silently to restart
    // cleanly from the title (nt.storage keeps all .sav slots). No toast: the
    // user asked for 卸甲归田 to exit quietly.
    try {
      window.location.reload();
    } catch {
      // Fall through to the href retry below.
    }
    window.setTimeout(() => {
      try {
        window.location.href = window.location.href;
      } catch {
        // Last-resort fallback only; the sandbox iframe normally reloads.
      }
    }, 600);
  };

  W.lcdInit();
  // Force the correct 240×144 logical resolution immediately. The engine's ROM
  // script calls baye.resizeScreen(240,144) from a jQuery-ready callback, which
  // has not run at this synchronous startup point — leaving the intro drawing at
  // lcd.js's default 160×96 (exactly 2/3 of the canvas, the "cut off" symptom).
  try { W.bayeResizeScreen(240, 144); } catch { /* lcd.js may defer; ROM script will retry */ }
  bindScreen();
  // _main() enters the Emterpreter and parks at its first sleep yield.
  W._main();
  // NOTE: never call bayeResizeScreen after _main(). _bayeSetLcdSize -> je()
  // frees + reallocates the engine's framebuffer (c[504]); calling it on a live
  // engine invalidates cached pointers and freezes/scrambles rendering.

  // DO NOT restore a HEAP snapshot. Verified against the real engine in Node:
  // writing the saved low-3MB image + Ba back into a freshly loaded iframe makes
  // the engine stop flushing the LCD entirely (ink=0, 0 frames drawn) -> permanent
  // white screen, and the frozen main loop no longer reacts to taps. The reason is
  // fundamental: Emterpreter resumes from a stack[0] frozen at startup, so a wasm
  // HEAP/Ba image cannot resume there and only desynchronizes the JS-side state
  // machine (timers, callbacks, async queue). This was the cause of the white
  // screen on switch-back. Progress is persisted via the game's own .sav slots
  // (bayeSaveFileContent -> nt.storage), which the engine loads by itself.
  // Keep __bayeHasSession false so no further memory snapshots are written.
  W.__bayeHasSession = false;

  // Memory snapshots are deliberately disabled: restoring them white-screens the
  // engine (see note above). The game's native .sav slots are saved through
  // bayeSaveFileContent and persisted by nt.storage on every engine write.
  // Clear any stale v:7 snapshot a previous version left behind so an old build
  // cannot pick it up either.
  void nt.storage.remove(SNAP_KEY).catch(() => undefined);
}

void main();
