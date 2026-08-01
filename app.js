import { rotationForIndex } from "./wheel-logic.js";

const DEFAULT_OPTIONS = [
  "中式炒菜",
  "粉面米线",
  "炸鸡汉堡",
  "日韩料理",
  "轻食沙拉",
  "烧烤",
  "麻辣烫",
  "披萨意面",
];

const COLORS = ["#e9432f", "#f4bd27", "#3b6850", "#f6eedc", "#f09772", "#c8d6b9"];
const EMOJIS = new Map([
  ["中式炒菜", "🥘"],
  ["粉面米线", "🍜"],
  ["炸鸡汉堡", "🍔"],
  ["日韩料理", "🍣"],
  ["轻食沙拉", "🥗"],
  ["烧烤", "🍢"],
  ["麻辣烫", "🌶️"],
  ["披萨意面", "🍕"],
]);
const STORAGE_KEY = "meal-wheel-options-v1";
const MAX_OPTIONS = 12;
const MIN_OPTIONS = 2;

const canvas = document.querySelector("#wheelCanvas");
const context = canvas.getContext("2d");
const wheelFrame = document.querySelector("#wheelFrame");
const spinButton = document.querySelector("#spinButton");
const spinButtonSecondary = document.querySelector("#spinButtonSecondary");
const optionCount = document.querySelector("#optionCount");
const wheelStatus = document.querySelector("#wheelStatus");
const optionList = document.querySelector("#optionList");
const addForm = document.querySelector("#addForm");
const optionInput = document.querySelector("#optionInput");
const formMessage = document.querySelector("#formMessage");
const resetButton = document.querySelector("#resetButton");
const resultDialog = document.querySelector("#resultDialog");
const resultName = document.querySelector("#resultName");
const resultEmoji = document.querySelector("#resultEmoji");
const dialogClose = document.querySelector("#dialogClose");
const againButton = document.querySelector("#againButton");
const acceptButton = document.querySelector("#acceptButton");
const dateStamp = document.querySelector("#dateStamp");

let options = loadOptions();
let currentRotation = 0;
let isSpinning = false;
let animationFrame = null;

function loadOptions() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (
      Array.isArray(stored) &&
      stored.length >= MIN_OPTIONS &&
      stored.length <= MAX_OPTIONS &&
      stored.every((item) => typeof item === "string" && item.trim() && item.length <= 12)
    ) {
      return stored.map((item) => item.trim());
    }
  } catch {
    // Storage can be unavailable in privacy modes; defaults remain usable.
  }
  return [...DEFAULT_OPTIONS];
}

function saveOptions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(options));
  } catch {
    setFormMessage("菜单已更新，但当前浏览器无法长期保存", true);
  }
}

function setToday() {
  const today = new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).format(new Date());
  dateStamp.textContent = today.replaceAll("/", ".");
}

function setFormMessage(message, isError = false) {
  formMessage.textContent = message;
  formMessage.classList.toggle("is-error", isError);
}

function secureRandomIndex(length) {
  if (length <= 0) return 0;
  if (!window.crypto?.getRandomValues) return Math.floor(Math.random() * length);

  const range = 0x100000000;
  const limit = range - (range % length);
  const random = new Uint32Array(1);
  do {
    window.crypto.getRandomValues(random);
  } while (random[0] >= limit);
  return random[0] % length;
}

function drawWheel() {
  const size = canvas.width;
  const center = size / 2;
  const radius = center - 10;
  const slice = (Math.PI * 2) / options.length;
  const startOffset = -Math.PI / 2 - slice / 2;

  context.clearRect(0, 0, size, size);
  context.save();
  context.translate(center, center);

  options.forEach((label, index) => {
    const start = startOffset + index * slice;
    const end = start + slice;
    context.beginPath();
    context.moveTo(0, 0);
    context.arc(0, 0, radius, start, end);
    context.closePath();
    context.fillStyle = COLORS[index % COLORS.length];
    context.fill();
    context.lineWidth = 4;
    context.strokeStyle = "#171814";
    context.stroke();

    const middle = start + slice / 2;
    const labelRadius = radius * (options.length > 9 ? 0.67 : 0.64);
    const x = Math.cos(middle) * labelRadius;
    const y = Math.sin(middle) * labelRadius;
    const isDark = index % COLORS.length === 0 || index % COLORS.length === 2;

    context.save();
    context.translate(x, y);
    context.fillStyle = isDark ? "#fffaf0" : "#171814";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = `900 ${options.length > 9 ? 24 : 28}px "Noto Sans SC", sans-serif`;
    drawLabel(context, label, options.length > 9 ? 78 : 92);
    context.restore();
  });

  context.beginPath();
  context.arc(0, 0, radius * 0.26, 0, Math.PI * 2);
  context.fillStyle = "#f6eedc";
  context.fill();
  context.lineWidth = 5;
  context.strokeStyle = "#171814";
  context.stroke();

  for (let index = 0; index < options.length; index += 1) {
    const angle = startOffset + index * slice;
    context.beginPath();
    context.arc(Math.cos(angle) * radius * 0.91, Math.sin(angle) * radius * 0.91, 5, 0, Math.PI * 2);
    context.fillStyle = "#fffaf0";
    context.fill();
  }

  context.restore();
  canvas.setAttribute("aria-label", `外卖选项转盘：${options.join("、")}`);
}

function drawLabel(ctx, label, maxWidth) {
  if (label.length <= 5) {
    ctx.fillText(label, 0, 0, maxWidth);
    return;
  }

  const breakAt = Math.ceil(label.length / 2);
  ctx.fillText(label.slice(0, breakAt), 0, -17, maxWidth);
  ctx.fillText(label.slice(breakAt), 0, 17, maxWidth);
}

function renderOptions() {
  optionList.replaceChildren();
  const fragment = document.createDocumentFragment();

  options.forEach((name, index) => {
    const chip = document.createElement("div");
    chip.className = "option-chip";
    chip.style.setProperty("--tilt", `${[-1.1, 0.7, -0.4, 1][index % 4]}deg`);

    const label = document.createElement("span");
    label.className = "chip-name";
    label.textContent = name;

    const remove = document.createElement("button");
    remove.className = "chip-delete";
    remove.type = "button";
    remove.dataset.index = String(index);
    remove.setAttribute("aria-label", `删除 ${name}`);
    remove.textContent = "×";
    remove.disabled = options.length <= MIN_OPTIONS || isSpinning;

    chip.append(label, remove);
    fragment.append(chip);
  });

  optionList.append(fragment);
  optionCount.textContent = String(options.length).padStart(2, "0");
  drawWheel();
  syncControls();
}

function syncControls() {
  const cannotSpin = isSpinning || options.length < MIN_OPTIONS;
  spinButton.disabled = cannotSpin;
  spinButtonSecondary.disabled = cannotSpin;
  optionInput.disabled = isSpinning;
  resetButton.disabled = isSpinning;
  optionList.querySelectorAll(".chip-delete").forEach((button) => {
    button.disabled = isSpinning || options.length <= MIN_OPTIONS;
  });
}

function easeOutQuint(progress) {
  return 1 - Math.pow(1 - progress, 5);
}

function spin() {
  if (isSpinning || options.length < MIN_OPTIONS) return;

  const targetIndex = secureRandomIndex(options.length);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = reducedMotion ? 650 : 4300;
  const extraSpins = reducedMotion ? 1 : 6 + secureRandomIndex(3);
  const startRotation = currentRotation;
  const targetRotation = rotationForIndex(currentRotation, targetIndex, options.length, extraSpins);
  const startedAt = performance.now();

  isSpinning = true;
  syncControls();
  wheelStatus.textContent = "命运正在认真思考…";

  function animate(now) {
    const progress = Math.min((now - startedAt) / duration, 1);
    currentRotation = startRotation + (targetRotation - startRotation) * easeOutQuint(progress);
    wheelFrame.style.transform = `rotate(${currentRotation}deg)`;

    if (progress < 1) {
      animationFrame = requestAnimationFrame(animate);
      return;
    }

    currentRotation = targetRotation;
    wheelFrame.style.transform = `rotate(${currentRotation}deg)`;
    isSpinning = false;
    animationFrame = null;
    syncControls();
    showResult(options[targetIndex]);
  }

  animationFrame = requestAnimationFrame(animate);
}

function showResult(name) {
  resultName.textContent = name;
  resultEmoji.textContent = EMOJIS.get(name) ?? "🍽️";
  wheelStatus.textContent = `决定了：今天吃${name}`;
  resultDialog.showModal();
}

function closeDialog() {
  if (resultDialog.open) resultDialog.close();
}

function addOption(event) {
  event.preventDefault();
  const value = optionInput.value.trim().replace(/\s+/g, " ");

  if (!value) {
    setFormMessage("先写下一个想吃的选项", true);
    optionInput.focus();
    return;
  }
  if (value.length > 12) {
    setFormMessage("名字太长啦，请控制在 12 个字以内", true);
    optionInput.focus();
    return;
  }
  if (options.some((item) => item.toLocaleLowerCase() === value.toLocaleLowerCase())) {
    setFormMessage("这个选项已经在菜单里了", true);
    optionInput.select();
    return;
  }
  if (options.length >= MAX_OPTIONS) {
    setFormMessage("转盘最多放 12 个选项，先删掉一个吧", true);
    return;
  }

  options.push(value);
  saveOptions();
  renderOptions();
  optionInput.value = "";
  setFormMessage(`“${value}”已经加入菜单`);
  optionInput.focus();
}

function removeOption(event) {
  const button = event.target.closest(".chip-delete");
  if (!button || isSpinning) return;

  if (options.length <= MIN_OPTIONS) {
    setFormMessage("至少保留两个选项，转盘才有悬念", true);
    return;
  }

  const index = Number(button.dataset.index);
  const [removed] = options.splice(index, 1);
  saveOptions();
  renderOptions();
  setFormMessage(`已从菜单划掉“${removed}”`);
}

function resetOptions() {
  if (isSpinning) return;
  options = [...DEFAULT_OPTIONS];
  currentRotation = 0;
  wheelFrame.style.transform = "rotate(0deg)";
  saveOptions();
  renderOptions();
  setFormMessage("默认菜单已经回来啦");
  wheelStatus.textContent = "转盘已经重新就位";
}

spinButton.addEventListener("click", spin);
spinButtonSecondary.addEventListener("click", spin);
addForm.addEventListener("submit", addOption);
optionList.addEventListener("click", removeOption);
resetButton.addEventListener("click", resetOptions);
dialogClose.addEventListener("click", closeDialog);
acceptButton.addEventListener("click", closeDialog);
againButton.addEventListener("click", () => {
  closeDialog();
  window.setTimeout(spin, 100);
});
resultDialog.addEventListener("click", (event) => {
  if (event.target === resultDialog) closeDialog();
});
window.addEventListener("beforeunload", () => {
  if (animationFrame) cancelAnimationFrame(animationFrame);
});

setToday();
renderOptions();
