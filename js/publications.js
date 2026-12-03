(() => {
  const section = document.getElementById("journal-articles");
  if (!section) return;

  const tools = section.querySelector(".publication-tools");
  const years = section.querySelector(".publication-years");
  const count = section.querySelector(".publication-count");
  const clear = section.querySelector(".publication-clear");
  const list = section.querySelector("#journal-article-list");
  if (!tools || !years || !count || !clear || !list) return;

  // Filters are view state, never saved content. Older exported pages may
  // contain generated buttons or hidden articles, so start from a clean view.
  tools.hidden = true;
  years.replaceChildren();
  count.textContent = "";
  clear.hidden = true;
  list.querySelectorAll(".pub").forEach((article) => { article.hidden = false; });

  // The local editor replaces main.innerHTML when restoring/importing drafts.
  // Keep its entire preview unfiltered, including after leaving edit mode.
  const isEditorPreview = ["localhost", "127.0.0.1"].includes(window.location.hostname) &&
    new URLSearchParams(window.location.search).get("edit") === "1";
  if (isEditorPreview) return;

  const articles = [...list.querySelectorAll(".pub")].map((element) => ({
    element,
    year: element.querySelector(".pub-year")?.textContent.trim() || "",
  }));
  if (!articles.length) return;

  const availableYears = [...new Set(articles.map((article) => article.year))]
    .filter(Boolean)
    .sort((a, b) => Number(b) - Number(a));
  const buttons = new Map();

  const applyYear = (year) => {
    let visible = 0;
    articles.forEach((article) => {
      const matches = year === "all" || article.year === year;
      article.element.hidden = !matches;
      if (matches) visible += 1;
    });
    buttons.forEach((button, value) => {
      button.setAttribute("aria-pressed", String(value === year));
    });
    count.textContent = year === "all"
      ? `${articles.length} journal articles · all years`
      : `${visible} of ${articles.length} journal articles · ${year}`;
    clear.hidden = year === "all";
  };

  ["all", ...availableYears].forEach((year) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "year-filter";
    button.textContent = year === "all" ? "All years" : year;
    button.setAttribute("aria-pressed", String(year === "all"));
    button.setAttribute("aria-controls", list.id);
    button.addEventListener("click", () => applyYear(year));
    buttons.set(year, button);
    years.appendChild(button);
  });

  clear.addEventListener("click", () => {
    applyYear("all");
    // Move focus to a persistent control after the clear button is hidden.
    buttons.get("all").focus();
  });

  const revealTarget = (hash, scroll = false) => {
    let id;
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      return;
    }
    if (!id) return;
    const target = document.getElementById(id);
    const article = articles.find(({ element }) => element === target || element.contains(target));
    if (!article?.element.hidden) return;

    applyYear("all");
    // Hash navigation may have run while its destination was hidden.
    if (scroll) requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
  };

  window.addEventListener("hashchange", () => revealTarget(window.location.hash, true));
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href]");
    if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
    const destination = new URL(link.href, window.location.href);
    if (destination.origin === window.location.origin &&
        destination.pathname === window.location.pathname &&
        destination.search === window.location.search) {
      // Also handles clicking a link whose hash is already in the address bar.
      revealTarget(destination.hash);
    }
  });

  applyYear("all");
  tools.hidden = false;
})();
