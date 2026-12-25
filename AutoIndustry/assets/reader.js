"use strict";

const viewer = document.querySelector(".image-viewer");
const viewerImage = viewer?.querySelector("img");
const viewerCaption = viewer?.querySelector(".viewer-caption");
let openedFrom;

if (viewer && typeof viewer.showModal === "function") {
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-zoom]");
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    const thumbnail = link.querySelector("img");
    if (!thumbnail) return;
    event.preventDefault();
    openedFrom = link;
    viewerImage.src = link.href;
    viewerImage.alt = thumbnail.alt;
    viewerCaption.textContent = thumbnail.alt;
    viewer.showModal();
    viewer.querySelector(".close-viewer").focus();
  });

  viewer.querySelector(".close-viewer").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", (event) => {
    if (event.target !== viewer) return;
    const bounds = viewer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
  });
  viewer.addEventListener("close", () => {
    viewerImage.removeAttribute("src");
    openedFrom?.focus({ preventScroll: true });
  });
  document.addEventListener("autoindustry:languagechange", () => {
    if (!viewer.open) return;
    const alt = openedFrom?.querySelector("img")?.alt || "";
    viewerImage.alt = alt;
    viewerCaption.textContent = alt;
  });
}

const smallScreen = matchMedia("(max-width: 760px)");
const chapterPicker = document.querySelector(".book-nav");
const localNav = document.querySelector(".local-nav");
if (smallScreen.matches && chapterPicker) chapterPicker.open = false;

if (localNav) {
  const locationLinks = [...localNav.querySelectorAll('a[href^="#"]')];
  for (const link of locationLinks) {
    link.addEventListener("click", () => {
      if (smallScreen.matches) localNav.open = false;
      for (const target of locationLinks) target.removeAttribute("aria-current");
      link.setAttribute("aria-current", "location");
    });
  }
}
