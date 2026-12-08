let allPublications = [];
let allPreprints = [];
let currentPublicationView = "published";
let showingAllNews = false;

document.addEventListener("DOMContentLoaded", () => {
  initializeTheme();

  const publicationViewButtons = document.querySelectorAll("[data-publication-view]");
  publicationViewButtons.forEach((button) => {
    button.addEventListener("click", () => {
      setPublicationView(button.getAttribute("data-publication-view"));
    });
  });

  const toggleNewsButton = document.getElementById("toggle-news");
  if (toggleNewsButton) {
    toggleNewsButton.addEventListener("click", toggleNews);
  }

  renderNews(false);
  loadPublications();
  document.addEventListener("click", revealLinkedPublication);
});

function initializeTheme() {
  const root = document.documentElement;
  const mediaQuery = window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;
  const savedTheme = getSavedTheme();
  const rootTheme = root.getAttribute("data-theme");
  const initialTheme = rootTheme === "dark" || rootTheme === "light"
    ? rootTheme
    : savedTheme === "dark" || savedTheme === "light"
      ? savedTheme
      : mediaQuery && mediaQuery.matches ? "dark" : "light";

  setTheme(initialTheme);

  const themeToggle = document.getElementById("theme-toggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const nextTheme = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      setTheme(nextTheme);
      try {
        localStorage.setItem("theme", nextTheme);
      } catch {
        return;
      }
    });
  }

  if (!mediaQuery) return;
  const followSystemTheme = (event) => {
    const savedTheme = getSavedTheme();
    if (savedTheme === "dark" || savedTheme === "light") return;
    setTheme(event.matches ? "dark" : "light");
  };
  if (typeof mediaQuery.addEventListener === "function") {
    mediaQuery.addEventListener("change", followSystemTheme);
  } else if (typeof mediaQuery.addListener === "function") {
    mediaQuery.addListener(followSystemTheme);
  }
}

function getSavedTheme() {
  try {
    return localStorage.getItem("theme");
  } catch {
    return null;
  }
}

function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  updateThemeToggle(theme);
}

function updateThemeToggle(theme) {
  const themeToggle = document.getElementById("theme-toggle");
  if (!themeToggle) return;

  const nextTheme = theme === "dark" ? "light" : "dark";
  const action = `Switch to ${nextTheme} mode`;
  themeToggle.setAttribute("aria-label", action);
  themeToggle.setAttribute("aria-checked", String(theme === "dark"));
  themeToggle.title = action;
}

function loadPublications() {
  const source = document.getElementById("publications-data");
  const data = source ? JSON.parse(source.textContent) : { publications: [], preprints: [] };
  allPublications = (data.publications || []).sort(comparePublications);
  allPreprints = (data.preprints || []).sort(comparePublications);
  setPublicationView("published");
}

function toggleNews() {
  showingAllNews = !showingAllNews;
  renderNews(showingAllNews);
}

function renderNews(showAll) {
  const container = document.getElementById("news-container");
  const button = document.getElementById("toggle-news");
  if (!container) return;

  const items = [...container.querySelectorAll(".news-list li")];
  items.forEach((item, index) => {
    item.hidden = !showAll && index >= 7;
  });

  container.classList.toggle("is-expanded", showAll);
  if (button) {
    button.textContent = showAll ? "Show Recent" : "Show All";
  }
}

function comparePublications(a, b) {
  const yearDiff = Number(b.year || 0) - Number(a.year || 0);
  if (yearDiff !== 0) return yearDiff;
  return Number(b.order || 0) - Number(a.order || 0);
}

function setPublicationView(view) {
  currentPublicationView = view;
  renderPublications(view);
  document.querySelectorAll("[data-publication-view]").forEach((button) => {
    const isActive = button.getAttribute("data-publication-view") === view;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
  const title = document.getElementById("publication-title");
  if (title) {
    title.textContent = "Publications";
  }
}

function revealLinkedPublication(event) {
  const link = event.target.closest("a[href^='#pub-']");
  if (!link) return;

  const targetId = link.getAttribute("href").slice(1);
  if (document.getElementById(targetId)) return;

  const publication = allPublications.find((item) => `pub-${item.id}` === targetId);
  const preprint = allPreprints.find((item) => `pub-${item.id}` === targetId);
  if (!publication && !preprint) return;

  let view = "published";
  if (preprint) {
    const label = preprint.label || "";
    view = label.startsWith("C")
      ? "arxiv"
      : label.startsWith("T") ? "technical-reports" : "full";
  }

  event.preventDefault();
  setPublicationView(view);
  const target = document.getElementById(targetId);
  if (target) {
    history.pushState(null, "", `#${targetId}`);
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function renderPublications(view) {
  const fullContainer = document.getElementById("publications-container");
  const groupsWrapper = document.getElementById("full-publication-groups");
  if (!fullContainer || !groupsWrapper) return;

  const groupNames = ["published", "arxiv", "technical-reports"];
  fullContainer.hidden = view !== "full";
  groupsWrapper.hidden = view === "full";

  groupNames.forEach((groupName) => {
    const group = document.getElementById(groupName);
    const container = document.getElementById(`${groupName}-container`);
    const isActive = view === groupName;
    if (group) group.hidden = !isActive;
    if (container && !isActive) container.replaceChildren();
  });

  if (view === "full") {
    renderPublicationList(
      "publications-container",
      [...allPublications, ...allPreprints].sort(comparePublications),
      true
    );
    return;
  }

  fullContainer.replaceChildren();
  const publications = view === "published"
    ? allPublications
    : view === "arxiv"
      ? allPreprints.filter((preprint) => (preprint.label || "").startsWith("C"))
      : allPreprints.filter((preprint) => (preprint.label || "").startsWith("T"));
  renderPublicationList(`${view}-container`, publications, true);
}

function renderPublicationList(containerId, publications, showIndex = false) {
  const container = document.getElementById(containerId);
  if (!container) return;

  let lastYear = "";

  container.replaceChildren(...publications.map((publication) => {
    const shouldShowYear = publication.year !== lastYear;
    lastYear = publication.year;
    return createPublicationElement(publication, shouldShowYear, showIndex);
  }));
}

function createPublicationElement(publication, shouldShowYear, showIndex = false) {
  const item = document.createElement("article");
  item.className = "publication-item";
  item.classList.toggle("has-index", showIndex);
  if (publication.id) {
    item.id = `pub-${publication.id}`;
  }

  const year = document.createElement("div");
  year.className = "pub-year";
  year.textContent = shouldShowYear ? publication.year || "" : "";

  const content = document.createElement("div");
  content.className = "pub-content";

  const titleLine = document.createElement("div");
  titleLine.className = "pub-title-line";

  const title = document.createElement("div");
  title.className = "pub-title";
  title.textContent = publication.title;
  titleLine.appendChild(title);

  const titleLinks = createTitleLinks(publication.links || {});
  if (titleLinks) {
    titleLine.appendChild(titleLinks);
  }

  content.appendChild(titleLine);

  const authors = document.createElement("div");
  authors.className = "pub-authors";
  authors.innerHTML = (publication.authors || [])
    .map((author) => author.includes("Jiawei Zhou") ? `<span class="highlight-name">${escapeHTML(author)}</span>` : escapeHTML(author))
    .join(", ");
  content.appendChild(authors);

  const venue = document.createElement("div");
  venue.className = "pub-venue";
  venue.textContent = publication.venue || "";
  content.appendChild(venue);

  if (publication.description) {
    const description = document.createElement("div");
    description.className = "pub-description";
    description.textContent = publication.description;
    content.appendChild(description);
  }

  item.appendChild(year);
  if (showIndex) {
    const index = document.createElement("div");
    index.className = "pub-index";
    index.textContent = publication.label ? `[${publication.label}]` : "";
    item.appendChild(index);
  }
  item.appendChild(content);
  return item;
}

function createTitleLinks(links) {
  const entries = [
    ["paper", links.paper],
    ["blog", links.blog],
    ["repo", links.repo]
  ].filter(([, href]) => href);

  if (entries.length === 0) return null;

  const wrap = document.createElement("div");
  wrap.className = "pub-title-links";

  entries.forEach(([label, href]) => {
    const link = document.createElement("a");
    link.href = href;
    link.className = "pub-icon-link";
    link.title = label === "repo" ? "Repository" : label === "blog" ? "Blog Preview" : "Paper";
    link.setAttribute("aria-label", link.title);
    link.innerHTML = label === "repo" ? githubIcon() : label === "blog" ? blogIcon() : paperIcon();
    wrap.appendChild(link);
  });

  return wrap;
}

function blogIcon() {
  return "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.9 9h-3.1a15.3 15.3 0 0 0-1.2-5.1A8.03 8.03 0 0 1 18.9 11ZM12 4.1c.9 1.2 1.7 3.7 1.9 6.9h-3.8c.2-3.2 1-5.7 1.9-6.9ZM4.1 13h3.1c.1 1.9.5 3.7 1.2 5.1A8.03 8.03 0 0 1 4.1 13Zm3.1-2H4.1a8.03 8.03 0 0 1 4.3-5.1A15.3 15.3 0 0 0 7.2 11Zm4.8 8.9c-.9-1.2-1.7-3.7-1.9-6.9h3.8c-.2 3.2-1 5.7-1.9 6.9Zm2.6-1.8c.7-1.4 1.1-3.2 1.2-5.1h3.1a8.03 8.03 0 0 1-4.3 5.1Z\"/></svg>";
}

function paperIcon() {
  return "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M6 2h8l5 5v15H6V2Zm7 1.8V8h4.2L13 3.8ZM8 11v1.5h8V11H8Zm0 4v1.5h8V15H8Zm0 4v1.5h5V19H8Z\"/></svg>";
}

function githubIcon() {
  return "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.37 6.84 9.73.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.19-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.36 1.12 2.93.86.09-.67.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.35 9.35 0 0 1 12 6.99c.85 0 1.71.12 2.51.34 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.8-4.57 5.06.36.32.68.95.68 1.91 0 1.38-.01 2.49-.01 2.83 0 .27.18.59.69.49A10.15 10.15 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z\"/></svg>";
}

function escapeHTML(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
