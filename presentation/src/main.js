import "./styles.css";
import { slides } from "./slides.js";

const content = document.querySelector("#slide-content");
const progress = document.querySelector("#progress");
const count = document.querySelector("#slide-count");

let current = 0;

function render() {
  const slide = slides[current];
  if (!slide || !content || !progress || !count) return;

  content.replaceChildren();

  const kicker = document.createElement("p");
  kicker.className = "kicker";
  kicker.textContent = slide.kicker ?? "";

  const title = document.createElement("h1");
  title.className = "headline";
  title.innerHTML = slide.title ?? "";

  const subtitle = document.createElement("p");
  subtitle.className = "subtitle";
  subtitle.textContent = slide.subtitle ?? "";

  content.append(kicker, title, subtitle);
  document.querySelector(".slide")?.setAttribute("data-type", slide.type ?? "content");
  progress.style.width = \`\${((current + 1) / slides.length) * 100}%\`;
  count.textContent = \`\${String(current + 1).padStart(2, "0")} / \${String(slides.length).padStart(2, "0")}\`;
}

function goTo(index) {
  current = Math.max(0, Math.min(slides.length - 1, index));
  render();
}

window.addEventListener("keydown", (event) => {
  if (["ArrowRight", " ", "PageDown"].includes(event.key)) {
    event.preventDefault();
    goTo(current + 1);
  } else if (["ArrowLeft", "PageUp"].includes(event.key)) {
    event.preventDefault();
    goTo(current - 1);
  } else if (event.key === "Home") {
    goTo(0);
  } else if (event.key === "End") {
    goTo(slides.length - 1);
  } else if (event.key.toLowerCase() === "f") {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }
});

document.querySelector(".stage")?.addEventListener("click", (event) => {
  if (event.target.closest("a, button, video, input")) return;
  const bounds = document.querySelector(".stage").getBoundingClientRect();
  goTo(event.clientX > bounds.left + bounds.width / 2 ? current + 1 : current - 1);
});

render();
