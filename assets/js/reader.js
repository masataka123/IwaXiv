"use strict";

const byId = id => document.getElementById(id);
const viewport = byId("viewport");
const pages = byId("pages");
const seek = byId("seek");
const gallery = byId("gallery");
const modes = document.querySelectorAll("[data-mode]");
const reader = byId("reader");
const ui = JSON.parse(reader.dataset.ui);
const sheets = Array.from(byId("sheets").content.querySelectorAll("img"));
// A cover is page zero. The comic itself always starts at page one.
const start = sheets[0].hasAttribute("data-cover") ? 0 : 1;
const count = sheets.length - 1 + start;
const zoomLevels = [75, 100, 125, 150, 175, 200, 250, 300];
const clamp = page => Math.max(start, Math.min(count, page));
function pageRange() {
  if (mode !== "spread" || page === 0) return [page, page];
  const first = page - (page - 1) % 2;
  return [first, clamp(first + 1)];
}
let page = pageFromUrl();
let mode = "column";
let zoom = 100;
let gesture = null;
let scrollingTo = null;

function pageFromUrl() {
  const match = location.hash.match(/^#p(\d+)$/);
  return match ? clamp(Number(match[1])) : start;
}

function pageImage(number, lazy = false) {
  const img = sheets[number - start].cloneNode();
  img.draggable = false;
  img.loading = lazy ? "lazy" : "eager";
  return img;
}

function updateControls() {
  const [first, last] = pageRange();
  const label = first === last ? String(page) : first + "–" + last;
  const total = document.createElement("span");
  total.textContent = " / " + count;
  if (page === 0) byId("pageLabel").replaceChildren(ui.cover);
  else byId("pageLabel").replaceChildren(label, total);
  seek.value = page;
  seek.dir = mode === "column" ? "ltr" : "rtl";
  seek.style.setProperty("--end", seek.dir === "rtl" ? "left" : "right");
  seek.setAttribute("aria-valuetext", page === 0 ? ui.cover : label + " / " + count);
  seek.style.setProperty("--pos", 100 * (page - start) / Math.max(1, count - start) + "%");
  byId("left").disabled = last === count;
  byId("right").disabled = first === start;
  reader.classList.toggle("vertical", mode === "column");
  byId("hint").textContent = zoom > 100 ? ui.drag :
    mode !== "column" ? ui.side_hint : page === count ? ui.end : ui.next_hint;
  byId("scale").textContent = zoom + "%";
  byId("minusZoom").disabled = zoom === zoomLevels[0];
  byId("plusZoom").disabled = zoom === zoomLevels.at(-1);
  viewport.classList.toggle("zoomed", zoom > 100);
  for (const button of modes) {
    button.setAttribute("aria-pressed", String(mode === button.dataset.mode));
  }
  const hash = page === 0 ? "#cover" : "#p" + page;
  if (location.hash !== hash) {
    try {
      history.replaceState(null, "", hash);
    } catch {
      // Some browsers restrict history changes when the file is opened directly.
      location.replace(hash);
    }
  }
}

function sizePages() {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const gutter = width > 670 ? 2 * (width - byId("right").offsetLeft + 10) : 0;
  const [first, last] = pageRange();
  const visible = last - first + 1;
  const fit = Math.min((width - gutter) / visible, (height - 20) * 2 / 3);
  const pageWidth = Math.max(1, fit * zoom / 100);
  pages.style.setProperty("--page-width", pageWidth + "px");
  pages.style.setProperty("--pad", Math.max(10, (height - pageWidth * 1.5) / 2) + "px");
}

function showPage(number, animate = false) {
  page = clamp(number);
  if (mode !== "column") {
    const [first, last] = pageRange();
    const images = [pageImage(first)];
    if (first !== last) images.push(pageImage(last));
    pages.replaceChildren(...images);
  } else if (pages.className !== "column") {
    pages.replaceChildren(...sheets.map((_, index) => pageImage(index + start, index + start !== page)));
  }
  pages.className = mode;
  pages.style.flexDirection = mode === "column" ? "column" : "row-reverse";
  sizePages();
  const top = mode === "column" ? pages.children[page - start].offsetTop - pages.firstElementChild.offsetTop : 0;
  const smooth = animate && mode === "column" && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  scrollingTo = smooth && "onscrollend" in viewport && Math.abs(viewport.scrollTop - top) > 1 ? top : null;
  viewport.scrollTo({top, left: viewport.scrollWidth, behavior: smooth ? "smooth" : "instant"});
  updateControls();
}

function step(delta) {
  alignReader();
  const [first, last] = pageRange();
  const next = delta > 0 ? last + 1 : first - (mode === "spread" ? 2 : 1);
  if (delta > 0 ? last < count : first > start) showPage(next, true);
}

// Keep the full page in view when starting to read below the archive summary.
function alignReader() {
  const frame = window.frameElement;
  if (!frame || document.fullscreenElement) return;
  const rect = frame.getBoundingClientRect();
  if (rect.top < -1 || rect.bottom > window.parent.innerHeight + 1) {
    frame.scrollIntoView({block: "center", behavior: "instant"});
  }
}

function turn(side) {
  step(side === "left" ? 1 : -1);
}

function setMode(nextMode) {
  mode = nextMode;
  zoom = 100;
  showPage(page);
}

function setZoom(newZoom) {
  const midX = viewport.clientWidth / 2;
  const midY = viewport.clientHeight / 2;
  const x = (viewport.scrollLeft + midX - pages.offsetLeft) / pages.offsetWidth;
  const y = (viewport.scrollTop + midY - pages.offsetTop) / pages.offsetHeight;
  zoom = newZoom;
  if (mode === "column" && zoom <= 100) return showPage(page);
  sizePages();
  viewport.scrollLeft = pages.offsetLeft + x * pages.offsetWidth - midX;
  viewport.scrollTop = pages.offsetTop + y * pages.offsetHeight - midY;
  updateControls();
}

function changeZoom(delta) {
  const value = zoomLevels[zoomLevels.indexOf(zoom) + delta];
  if (value) setZoom(value);
}

function openGallery() {
  if (!gallery.children.length) {
    sheets.forEach((entry, index) => {
      const button = document.createElement("button");
      const n = index + start;
      const image = pageImage(n, true);
      image.alt = "";
      const caption = document.createElement("span");
      const number = document.createElement("b");
      number.textContent = n ? String(n).padStart(2, "0") + " " : ui.cover + " ";
      caption.append(number, entry.dataset.title);
      button.append(image, caption);
      button.onclick = () => {
        byId("thumbnails").close();
        showPage(n);
      };
      gallery.append(button);
    });
  }
  gallery.querySelector("[aria-current]")?.removeAttribute("aria-current");
  const active = gallery.children[page - start];
  active.setAttribute("aria-current", "page");
  byId("thumbnails").showModal();
  active.scrollIntoView({block: "center"});
}

function syncFullscreen() {
  const active = document.fullscreenElement || document.body.classList.contains("immersive");
  const button = byId("expand");
  button.title = active ? ui.exit : ui.full;
  button.setAttribute("aria-label", button.title);
  button.querySelector("use").setAttribute("href", active ? "#exit" : "#fullscreen");
}

async function toggleFullscreen() {
  if (document.fullscreenElement) return document.exitFullscreen();
  if (document.fullscreenEnabled && !document.body.classList.contains("immersive")) {
    try {
      await reader.requestFullscreen();
      return;
    } catch {
      // Embedded browsers can decline native fullscreen. Hide the extra controls instead.
    }
  }
  document.body.classList.toggle("immersive");
  syncFullscreen();
}

for (const side of ["left", "right"]) {
  const button = byId(side);
  const forward = side === "left";
  button.title = forward ? ui.next : ui.previous;
  button.setAttribute("aria-label", button.title);
  button.onclick = () => turn(side);
}
for (const button of modes) button.onclick = () => setMode(button.dataset.mode);
for (const button of document.querySelectorAll("[data-close]")) {
  button.onclick = () => button.closest("dialog").close();
}
for (const dialog of document.querySelectorAll("dialog")) {
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}
if (byId("bonus")) {
  byId("bonus").onclick = () => {
    alignReader();
    const poster = byId("poster");
    const image = poster.querySelector("img");
    if (!image.hasAttribute("src")) image.src = poster.href;
    byId("predictions").showModal();
  };
  byId("switchBonus").onclick = event => {
    const timeline = byId("timeline");
    timeline.hidden = !timeline.hidden;
    byId("poster").hidden = !timeline.hidden;
    event.currentTarget.textContent = timeline.hidden ? ui.text : ui.image;
    byId("predictions").scrollTop = 0;
  };
}
byId("guide").onclick = () => byId("shortcuts").showModal();
byId("contents").onclick = openGallery;
byId("expand").onclick = toggleFullscreen;
document.addEventListener("fullscreenchange", syncFullscreen);
byId("plusZoom").onclick = () => changeZoom(1);
byId("minusZoom").onclick = () => changeZoom(-1);
byId("scale").onclick = () => setZoom(100);
seek.min = start;
seek.max = count;
seek.oninput = () => showPage(Number(seek.value));

viewport.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.button !== 0) {
    gesture = null;
    return;
  }
  viewport.setPointerCapture(event.pointerId);
  gesture = {
    x: event.clientX, y: event.clientY,
    left: viewport.scrollLeft, top: viewport.scrollTop,
    pan: (zoom > 100 || mode === "column") && event.pointerType === "mouse"
  };
});
viewport.addEventListener("pointermove", event => {
  if (!gesture?.pan) return;
  viewport.classList.add("panning");
  viewport.scrollLeft = gesture.left - (event.clientX - gesture.x);
  viewport.scrollTop = gesture.top - (event.clientY - gesture.y);
});
viewport.addEventListener("pointerup", event => {
  viewport.classList.remove("panning");
  if (!gesture) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  gesture = null;
  if (zoom > 100 || window.visualViewport?.scale > 1) return;
  if (mode === "column") {
    if (Math.hypot(dx, dy) < 9) step(1);
    return;
  }
  if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
    turn(dx > 0 ? "left" : "right");
  } else if (Math.hypot(dx, dy) < 9) {
    turn(event.clientX < viewport.clientWidth / 2 ? "left" : "right");
  }
});
viewport.addEventListener("pointercancel", () => {
  gesture = null;
  viewport.classList.remove("panning");
});

function syncScrolledPage() {
  if (mode !== "column") return;
  if (scrollingTo !== null && Math.abs(viewport.scrollTop - scrollingTo) > 1) return;
  scrollingTo = null;
  const center = viewport.scrollTop + viewport.clientHeight / 2;
  let visible = start;
  for (const image of pages.children) {
    if (center < image.offsetTop + image.offsetHeight + pages.firstElementChild.offsetTop || visible === count) break;
    visible++;
  }
  if (viewport.scrollTop + viewport.clientHeight >= viewport.scrollHeight - 1) visible = count;
  if (visible !== page) {
    page = visible;
    updateControls();
  }
}
viewport.addEventListener("scroll", syncScrolledPage);
viewport.addEventListener("scrollend", () => {
  scrollingTo = null;
  syncScrolledPage();
});
viewport.addEventListener("wheel", event => {
  if (event.deltaY > 0 && viewport.scrollTop <= 1 && !event.ctrlKey) alignReader();
}, {passive: true});
window.addEventListener("keydown", event => {
  if (event.ctrlKey || event.altKey || event.metaKey || document.querySelector("dialog[open]")) return;
  if (event.target === seek && ["Home", "End", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
  const actions = {
    ArrowDown: () => step(1), ArrowUp: () => step(-1),
    PageDown: () => step(1), PageUp: () => step(-1),
    ArrowLeft: () => turn("left"), ArrowRight: () => turn("right"),
    Home: () => showPage(start), End: () => showPage(count),
    "1": () => setMode("single"), "2": () => setMode("spread"), "3": () => setMode("column"),
    t: openGallery, f: toggleFullscreen, "?": () => byId("shortcuts").showModal(),
    "+": () => changeZoom(1), "=": () => changeZoom(1), "-": () => changeZoom(-1),
    "0": () => setZoom(100),
    Escape: () => {
      document.body.classList.remove("immersive");
      syncFullscreen();
    }
  };
  const run = actions[event.key] || actions[event.key.toLowerCase()];
  if (!run) return;
  event.preventDefault();
  run();
});
window.addEventListener("hashchange", () => {
  if (pageFromUrl() !== page) showPage(pageFromUrl());
});
new ResizeObserver(() => showPage(page)).observe(viewport);
showPage(page);
