// Production: execute once after your logo has been rendered.
function startLogoPush(home) {
  // If a header clips its contents, put data-su-boundary on that container.
  const boundary = home.closest("[data-su-boundary]");
  const leftEdge = Math.max(0, boundary?.getBoundingClientRect().left ?? 0);
  const room = home.getBoundingClientRect().left - leftEdge;
  const travel = Math.min(48, Math.floor(room) - 48);
  if (travel < 16 || matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  home.style.setProperty("--su-travel", travel + "px");
  home.classList.add("su-play");
  return true;
}
document.querySelectorAll(".su-home").forEach(startLogoPush);
