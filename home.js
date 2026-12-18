(function () {
  const newsTarget = document.getElementById("home-news");
  const galleryTarget = document.getElementById("home-gallery");
  if (!newsTarget) return;
  const escapeHTML = window.REC.escapeHTML;

  function newsCard(post) {
    const date = new Date(post.published_at || post.created_at || Date.now());
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const category = post.category === "notice" ? "공지사항" : "학과 뉴스";
    const href = post.id ? `article.html?id=${encodeURIComponent(post.id)}` : "news.html";
    return `<a class="news-card" href="${href}"><div class="news-date"><strong>${day}</strong><span>${month}월</span></div><div class="news-copy"><span class="pill">${category}</span><h3>${escapeHTML(post.title)}</h3><p>${escapeHTML(post.summary || "자세한 내용은 게시물을 확인해 주세요.")}</p></div></a>`;
  }

  async function load() {
    if (!window.REC.isConfigured()) {
      newsTarget.innerHTML = `<div class="empty-state" style="grid-column:1/-1">아직 등록된 소식이 없습니다.<br><small>관리자 페이지와 Supabase를 연결한 뒤 게시물을 등록하면 이곳에 표시됩니다.</small></div>`;
      return;
    }
    try {
      const posts = await window.REC.getPosts(null, 4);
      newsTarget.innerHTML = posts.length ? posts.map(newsCard).join("") : `<div class="empty-state" style="grid-column:1/-1">등록된 학과 소식이 없습니다.</div>`;
      if (galleryTarget) {
        const items = await window.REC.getGallery(3);
        if (items.length) {
          galleryTarget.innerHTML = items.map((item, index) => `<a class="gallery-card" href="life.html" style="${item.image_url ? `background-image:linear-gradient(0deg,rgba(12,20,34,.85),rgba(12,20,34,.12)),url('${escapeHTML(item.image_url)}');background-size:cover;background-position:center` : ""}"><span>ACTIVITY 0${index + 1}</span><h3>${escapeHTML(item.title)}</h3></a>`).join("");
        }
      }
    } catch (error) {
      console.error(error);
      newsTarget.innerHTML = `<div class="empty-state" style="grid-column:1/-1">소식을 불러오지 못했습니다. 관리자에게 문의해 주세요.</div>`;
    }
  }
  load();
})();
