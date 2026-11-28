const JOURNAL_MONTHS = [
  "jan", "fev", "mar", "abr", "mai", "jun",
  "jul", "ago", "set", "out", "nov", "dez",
];

const JOURNAL_STORAGE_KEY = "bt_journal_post";

const JOURNAL_BACK_BUTTON = `
  <button type="button" class="journal-back" data-action="back" title="voltar (Esc)">
    <svg class="journal-back-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"
      fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="m15 18-6-6 6-6" />
    </svg>
    <span>journal</span>
  </button>`;

function journalEscape(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}

function journalFormatDate(dateStr, withYear = true) {
  const [year, month, day] = String(dateStr).split("-");
  const label = `${day} ${JOURNAL_MONTHS[parseInt(month, 10) - 1] || ""}`;
  return withYear ? `${label} ${year}` : label;
}

function journalStorage(action, value) {
  try {
    if (action === "get") return localStorage.getItem(JOURNAL_STORAGE_KEY);
    if (action === "set") localStorage.setItem(JOURNAL_STORAGE_KEY, value);
    if (action === "remove") localStorage.removeItem(JOURNAL_STORAGE_KEY);
  } catch (e) {}
  return null;
}

function journalTags(tags) {
  if (!Array.isArray(tags) || tags.length === 0) return "";
  return `<span class="journal-tags">${tags
    .map((t) => `<span class="journal-tag">${journalEscape(t)}</span>`)
    .join("")}</span>`;
}

let journalMarkedReady = false;
function journalSetupMarked() {
  if (journalMarkedReady || typeof marked === "undefined") return;

  marked.use({
    renderer: {
      code(arg) {
        const text = (typeof arg === "object" ? arg.text : arg) || "";
        const rawLang = (typeof arg === "object" ? arg.lang : "") || "";
        const lang = rawLang.split(/\s+/)[0];

        if (typeof hljs === "undefined") {
          return `<pre><code>${journalEscape(text)}</code></pre>`;
        }

        const validLang = lang && hljs.getLanguage(lang) ? lang : "plaintext";
        const highlighted = hljs.highlight(text, { language: validLang }).value;
        return `<pre><code class="hljs language-${validLang}">${highlighted}</code></pre>`;
      },
    },
  });

  journalMarkedReady = true;
}

async function renderJournal(container) {
  const page = container.closest(".page-content");
  if (page) page.classList.add("journal-page");

  let renderToken = 0;
  let listScroll = 0;
  let lastOpenedId = null;

  const setStatus = (msg) => {
    container.innerHTML = `<p class="journal-status">${msg}</p>`;
  };

  setStatus("carregando...");

  let posts;
  try {
    const res = await fetch("journal/index.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    posts = await res.json();
  } catch (e) {
    setStatus("erro ao carregar o journal.");
    return;
  }

  if (!Array.isArray(posts) || posts.length === 0) {
    setStatus("nenhuma entrada ainda.");
    return;
  }

  posts.sort((a, b) => String(b.date).localeCompare(String(a.date)));

  function renderList() {
    renderToken++;
    journalStorage("remove");
    if (page) page.classList.remove("is-reading");

    container.innerHTML = `
      <ul class="journal-view journal-list">
        ${posts
          .map(
            (post) => `
          <li>
            <button type="button" class="journal-entry" data-open="${journalEscape(post.id)}">
              <time class="journal-date" datetime="${journalEscape(post.date)}">${journalFormatDate(post.date)}</time>
              <span class="journal-entry-text">
                <span class="journal-title">${journalEscape(post.title)}</span>
                ${post.subtitle ? `<span class="journal-subtitle">${journalEscape(post.subtitle)}</span>` : ""}
                ${journalTags(post.tags)}
              </span>
            </button>
          </li>`,
          )
          .join("")}
      </ul>
    `;
  }

  async function renderPost(post) {
    const token = ++renderToken;
    journalStorage("set", post.id);
    lastOpenedId = post.id;
    if (page) page.classList.add("is-reading");
    setStatus("carregando...");
    window.scrollTo(0, 0);

    let markdown;
    try {
      const res = await fetch(`journal/posts/${encodeURIComponent(post.id)}.md`, {
        cache: "no-cache",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      markdown = await res.text();
    } catch (e) {
      if (token !== renderToken) return;
      container.innerHTML = `
        <div class="journal-view">
          ${JOURNAL_BACK_BUTTON}
          <p class="journal-status">erro ao carregar a nota.</p>
        </div>`;
      return;
    }

    if (token !== renderToken || !container.isConnected) return;

    journalSetupMarked();
    const html =
      typeof marked !== "undefined"
        ? marked.parse(markdown)
        : `<p>${journalEscape(markdown)}</p>`;

    const plainText = new DOMParser().parseFromString(html, "text/html").body.textContent;
    const chars = plainText.replace(/\s+/g, " ").trim().length;

    const edited = post.editado && post.editado !== post.date;

    container.innerHTML = `
      <article class="journal-view journal-post">
        ${JOURNAL_BACK_BUTTON}

        <div class="journal-post-header">
          <div class="journal-post-meta">
            <time datetime="${journalEscape(post.date)}">${journalFormatDate(post.date)}</time>
            <span class="journal-dot" aria-hidden="true">·</span>
            <span>${chars.toLocaleString("pt-BR")} ${chars === 1 ? "caractere" : "caracteres"}</span>
            ${
              edited
                ? `<span class="journal-dot" aria-hidden="true">·</span>
                   <span class="journal-edited">editado em ${journalFormatDate(post.editado)}</span>`
                : ""
            }
          </div>
          <h2 class="journal-post-title">${journalEscape(post.title)}</h2>
          ${post.subtitle ? `<p class="journal-post-subtitle">${journalEscape(post.subtitle)}</p>` : ""}
          ${journalTags(post.tags)}
        </div>

        <div class="journal-content markdown-body">${html}</div>
      </article>
    `;

    container.querySelectorAll(".journal-content a[href^='http']").forEach((a) => {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    });
    container.querySelectorAll(".journal-content img").forEach((img) => {
      img.loading = "lazy";
    });
  }

  function backToList() {
    renderList();
    window.scrollTo(0, listScroll);
    if (lastOpenedId) {
      const entry = [...container.querySelectorAll(".journal-entry")].find(
        (el) => el.dataset.open === lastOpenedId,
      );
      if (entry) entry.focus({ preventScroll: true });
    }
  }

  function onKeydown(e) {
    if (!container.isConnected) {
      document.removeEventListener("keydown", onKeydown);
      return;
    }
    if (e.key === "Escape" && page && page.classList.contains("is-reading")) {
      backToList();
    }
  }
  document.addEventListener("keydown", onKeydown);

  container.addEventListener("click", (e) => {
    if (e.target.closest("[data-action='back']")) {
      backToList();
      return;
    }

    const opener = e.target.closest("[data-open]");
    if (!opener) return;

    const post = posts.find((p) => p.id === opener.dataset.open);
    if (!post) return;

    if (opener.classList.contains("journal-entry")) listScroll = window.scrollY;
    renderPost(post);
  });

  const savedPost = posts.find((p) => p.id === journalStorage("get"));
  if (savedPost) renderPost(savedPost);
  else renderList();
}
