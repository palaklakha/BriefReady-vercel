const $ = (id) => document.getElementById(id);

// One entry per section: [field, label, input type]
const SECTIONS = {
  confirmed: { title: "Confirmed Requirements", color: "#4f8f16",
    fields: [["title", "Requirement"], ["description", "Description", "textarea"], ["source", "Client's words", "textarea"]] },
  missing: { title: "Missing Information", color: "#d97a0b",
    fields: [["detail", "Missing detail"], ["why", "Why it matters", "textarea"], ["priority", "Priority", "select"]] },
  unclear: { title: "Unclear Information", color: "#b59a00",
    fields: [["statement", "Original statement", "textarea"], ["explanation", "Why it is unclear", "textarea"], ["interpretations", "Possible interpretations (one per line)", "list"]] },
  questions: { title: "Questions to Ask the Client", color: "#1f5b43",
    fields: [["question", "Question", "textarea"]] },
};
let brief = null;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const button = (textContent, onclick, className = "") => el("button", { type: "button", textContent, onclick, className });
const text = (tag, className, textContent) => el(tag, { className, textContent });
const REVIEW = "Needs review: this quote was not found word for word in the request.";

// What each card shows for one item: [heading, short preview]
const PREVIEW = {
  confirmed: (i) => [i.title, i.description],
  missing: (i) => [i.detail, i.why],
  unclear: (i) => [i.statement, i.explanation],
  questions: (i) => [i.question, ""],
};

function row(key, item, number) {
  const [heading, preview] = PREVIEW[key](item);
  const badge = key === "missing" ? text("span", `badge ${item.priority}`, item.priority)
    : key === "questions" ? text("span", "badge", number)
    : text("span", "badge", key === "unclear" || item.verified === false ? "! Review" : "✓ Stated");
  return el("li", {}, badge,
    el("div", { className: "summary" }, text("strong", "", heading || "Untitled"), text("p", "", preview)),
    button("View details", () => openModal(key, item), "link"));
}

function render() {
  $("sections").replaceChildren(...Object.entries(SECTIONS).map(([key, s]) => {
    const list = el("ul", { tabIndex: 0, ariaLabel: s.title }, ...brief[key].map((item, i) => row(key, item, i + 1)));
    if (!brief[key].length) list.append(text("li", "empty", "Nothing here yet. Use Add item to write one."));
    const card = el("article", { className: `card ${key}` },
      el("header", {}, el("h3", {}, s.title, text("span", "count", brief[key].length)),
        button("Add item", () => openModal(key, null)), button("Copy", () => copyText(sectionText(key)))),
      list);
    card.style.setProperty("--accent", s.color);
    return card;
  }));
}

// item === null means a new item. Nothing is stored until Save.
function openModal(key, item, editing = !item) {
  const s = SECTIONS[key];
  const modal = $("modal");
  const inputs = {};
  const body = s.fields.map(([name, label, type]) => {
    const value = item ? item[name] : type === "list" ? [] : type === "select" ? "Medium" : "";
    const shown = type === "list" ? value.join("\n") : value;
    if (!editing) return el("div", {}, text("h4", "", label.replace(" (one per line)", "")), text("p", "", shown || "Not provided"));
    const input = type === "select"
      ? el("select", {}, ...["High", "Medium", "Low"].map((p) => text("option", "", p)))
      : el("textarea", { rows: type === "list" ? 4 : 2 });
    input.value = shown;
    inputs[name] = input;
    return el("label", {}, label, input);
  });

  const save = () => {
    const next = { ...item };
    for (const [name, , type] of s.fields) {
      const value = inputs[name].value;
      next[name] = type === "list" ? value.split("\n").filter((v) => v.trim()) : value.trim();
    }
    if (!next[s.fields[0][0]]) return inputs[s.fields[0][0]].focus();
    // An edited quote can no longer carry the automatic check
    if (item && ["source", "statement"].some((n) => n in next && next[n] !== item[n])) delete next.verified;
    if (!item) brief[key].push(next);
    else {
      Object.assign(item, next);
      if (!("verified" in next)) delete item.verified;
    }
    render();
    modal.close();
  };

  const actions = editing
    ? [button("Save", save, "primary"), button("Cancel", () => (item ? openModal(key, item, false) : modal.close()))]
    : [button("Edit item", () => openModal(key, item, true), "primary"), button("Remove item", () => {
        if (!confirm("Remove this item?")) return;
        brief[key].splice(brief[key].indexOf(item), 1);
        render();
        modal.close();
      })];

  modal.replaceChildren(el("div", { className: "sheet" },
    el("header", {}, el("h3", { id: "modal-title", textContent: item ? s.title : `New: ${s.title}` }), button("✕ Close", () => modal.close())),
    ...body,
    ...(item?.verified === false ? [text("p", "flag", REVIEW)] : []),
    el("footer", {}, ...actions)));
  if (!modal.open) modal.showModal();
}

// Close on a backdrop click, but not while text being typed could be lost
$("modal").addEventListener("click", (e) => {
  if (e.target === $("modal") && !$("modal").querySelector("textarea")) $("modal").close();
});

function sectionText(key) {
  const s = SECTIONS[key];
  const lines = brief[key].map((item) => {
    const parts = s.fields.map(([n, label, type], i) => {
      const value = type === "list" ? item[n].filter((v) => v.trim()).join("; ") : item[n];
      return i ? `  ${label.replace(" (one per line)", "")}: ${value}` : `- ${value}`;
    });
    if (item.verified === false) parts.push("  Needs review: quote not found in the request");
    return parts.join("\n");
  });
  return `${s.title.toUpperCase()}\n${lines.join("\n") || "- None"}`;
}

function fullText() {
  return ["PROJECT BRIEF", ...Object.keys(SECTIONS).map(sectionText)].join("\n\n");
}

let toastTimer;
function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 2000);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Copied");
  } catch {
    toast("Copy failed. Open the app on localhost or HTTPS.");
  }
}

function showError(message) {
  $("error").textContent = message;
  $("error").hidden = !message;
}

let controller = null;
async function generate() {
  const text = $("input").value.trim();
  if (!text) return showError("Paste the client's request first.");
  if (brief && !confirm("Replace the current brief and your edits?")) return;
  showError("");
  $("generate").disabled = true;
  $("loading").hidden = false;
  controller = new AbortController();
  try {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.confirmed) throw new Error(data.error || "The server sent an unexpected reply.");
    brief = data;
    $("modal").close();
    render();
    $("brief").hidden = false;
    $("brief").scrollIntoView();
  } catch (err) {
    if (err.name !== "AbortError") showError(err instanceof TypeError ? "Network problem. Is the Flask server running?" : err.message);
  } finally {
    $("generate").disabled = false;
    $("loading").hidden = true;
  }
}

$("generate").onclick = generate;
$("clear").onclick = () => { $("input").value = ""; showError(""); $("input").focus(); };
$("copy-all").onclick = () => copyText(fullText());
$("copy-questions").onclick = () => copyText(sectionText("questions"));
$("restart").onclick = () => {
  if (!confirm("Clear the request and the brief?")) return;
  controller?.abort();
  brief = null;
  $("input").value = "";
  $("brief").hidden = true;
  showError("");
  scrollTo(0, 0);
};
document.querySelectorAll("[data-example]").forEach((b) => (b.onclick = () => { $("input").value = b.dataset.example; }));

// Fade the request box in as it scrolls into view
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("seen"); observer.unobserve(e.target); }
  }), { threshold: 0.08 });
  document.querySelectorAll(".composer").forEach((n) => { n.classList.add("reveal"); observer.observe(n); });
}
