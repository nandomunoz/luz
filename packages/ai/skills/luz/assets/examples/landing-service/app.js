// The script of the sample page: the state in one object, the page drawn from it, an answer for every action.
const state = { text: "", style: "title" };
const source = document.getElementById("source");
const style = document.getElementById("style");
const result = document.getElementById("result");
const status = document.getElementById("status");
const copy = document.getElementById("copy");
const NAMES = { title: "Title Case", upper: "UPPER CASE", lower: "lower case", slug: "slug-case" };

const convert = ({ text, style: kind }) => {
  if (kind === "upper") return text.toUpperCase();
  if (kind === "lower") return text.toLowerCase();
  if (kind === "slug") return text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return text.toLowerCase().replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase());
};

function draw() {
  const out = convert(state);
  result.textContent = out;
  // The status says what was made when the result changes
  status.textContent = state.text.trim() ? `${state.text.length} characters, ${NAMES[state.style]}.` : "Type or paste a text to change its case.";
  copy.disabled = out.length === 0;
}

function read() {
  state.text = source.value;
  state.style = style.value;
  draw();
}

copy.addEventListener("click", async () => {
  const text = result.textContent;
  try {
    await navigator.clipboard.writeText(text);
    copy.textContent = "Copied";
    status.textContent = "Copied to the clipboard.";
  } catch {
    // The clipboard was refused: select the result so the person can copy it with the keyboard
    const range = document.createRange();
    range.selectNodeContents(result);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = "Selected: press Ctrl+C, or Cmd+C on a Mac, to copy.";
  }
  setTimeout(() => (copy.textContent = "Copy"), 1500);
});

source.addEventListener("input", read);
style.addEventListener("change", read);
read();
