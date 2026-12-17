(function () {
  const escapeHTML = window.REC.escapeHTML;
  const newsList = document.getElementById("news-list");
  const galleryList = document.getElementById("gallery-list");
  const resourceList = document.getElementById("resource-list");
  let allPosts = [];
  let selectedCategory = "all";

  function renderNews() {
    if (!newsList) return;
    const search = (document.getElementById("news-search")?.value || "").trim().toLowerCase();
    const filtered = allPosts.filter((post) => {
      const categoryMatch = selectedCategory === "all" || post.category === selectedCategory;
      const searchMatch = !search || `${post.title} ${post.summary || ""} ${post.body || ""}`.toLowerCase().includes(search);
      return categoryMatch && searchMatch;
    });
    if (!filtered.length) {
      newsList.innerHTML = `<div class="empty-state">조건에 맞는 게시물이 없습니다.</div>`;
      return;
    }
    newsList.innerHTML = filtered.map((post) => `<a class="post-row" href="article.html?id=${encodeURIComponent(post.id)}"><span class="post-type">${post.category === "notice" ? "공지사항" : "학과 뉴스"}</span><div><h3>${escapeHTML(post.title)}</h3><p>${escapeHTML(post.summary || "")}</p></div><time>${window.REC.formatDate(post.published_at || post.created_at)}</time></a>`).join("");
  }

  async function loadNews() {
    if (!newsList) return;
    if (!window.REC.isConfigured()) {
      newsList.innerHTML = `<div class="empty-state">아직 등록된 게시물이 없습니다.<br><small>Supabase를 연결하고 관리자 페이지에서 게시물을 등록해 주세요.</small></div>`;
      return;
    }
    try { allPosts = await window.REC.getPosts(null, 100); renderNews(); }
    catch (error) { console.error(error); newsList.innerHTML = `<div class="empty-state">게시물을 불러오지 못했습니다.</div>`; }
  }

  async function loadGallery() {
    if (!galleryList) return;
    if (!window.REC.isConfigured()) {
      galleryList.innerHTML = `<div class="empty-state" style="grid-column:1/-1">아직 등록된 활동 사진이 없습니다.<br><small>관리자 페이지에서 사진을 등록하면 이곳에 표시됩니다.</small></div>`;
      return;
    }
    try {
      const items = await window.REC.getGallery(100);
      galleryList.innerHTML = items.length ? items.map((item) => `<article class="gallery-item"><div class="gallery-image">${item.image_url ? `<img src="${escapeHTML(item.image_url)}" alt="${escapeHTML(item.title)}" loading="lazy">` : "▧"}</div><div class="gallery-item-copy"><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.description || "")} · ${window.REC.formatDate(item.event_date || item.created_at)}</p></div></article>`).join("") : `<div class="empty-state" style="grid-column:1/-1">등록된 활동 사진이 없습니다.</div>`;
    } catch (error) { console.error(error); galleryList.innerHTML = `<div class="empty-state" style="grid-column:1/-1">사진을 불러오지 못했습니다.</div>`; }
  }

  async function loadResources() {
    if (!resourceList) return;
    if (!window.REC.isConfigured()) {
      resourceList.innerHTML = `<div class="empty-state">아직 등록된 자료가 없습니다.<br><small>관리자 페이지에서 자료를 등록하면 이곳에 표시됩니다.</small></div>`;
      return;
    }
    try {
      const items = await window.REC.getResources(100);
      resourceList.innerHTML = items.length ? items.map((item) => { const parsed = (() => { try { return new URL(item.file_url); } catch (_) { return null; } })(); const url = parsed && ["http:", "https:"].includes(parsed.protocol) ? parsed.href : "#"; return `<div class="resource-row"><div><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.description || item.category || "자료")}</p></div><a class="btn btn-outline" href="${escapeHTML(url)}" ${url === "#" ? "aria-disabled=\"true\"" : "target=\"_blank\" rel=\"noopener\""}>자료 열기 ↗</a></div>`; }).join("") : `<div class="empty-state">등록된 자료가 없습니다.</div>`;
    } catch (error) { console.error(error); resourceList.innerHTML = `<div class="empty-state">자료를 불러오지 못했습니다.</div>`; }
  }

  document.getElementById("news-tabs")?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-category]");
    if (!button) return;
    selectedCategory = button.dataset.category;
    document.querySelectorAll("#news-tabs .tab-button").forEach((item) => item.classList.toggle("active", item === button));
    renderNews();
  });
  document.getElementById("news-search")?.addEventListener("input", renderNews);
  loadNews(); loadGallery(); loadResources();
})();
