(function () {
  const target = document.getElementById("article-detail");
  const id = new URLSearchParams(location.search).get("id");
  const escapeHTML = window.REC.escapeHTML;
  if (!id) {
    target.innerHTML = `<div class="empty-state">게시물 주소가 올바르지 않습니다. <a href="news.html">목록으로 돌아가기</a></div>`;
    return;
  }
  async function load() {
    if (!window.REC.isConfigured()) {
      target.innerHTML = `<div class="empty-state">게시물 정보를 확인할 수 없습니다. <a href="news.html">목록으로 돌아가기</a></div>`;
      return;
    }
    const { data, error } = await window.REC.supabase.from("posts").select("id,category,title,summary,body,created_at,published_at").eq("id", id).eq("is_published", true).maybeSingle();
    if (error || !data) {
      target.innerHTML = `<div class="empty-state">게시물을 찾을 수 없습니다. <a href="news.html">목록으로 돌아가기</a></div>`;
      return;
    }
    document.title = `${data.title} | 용산철도고 철도전자통신과`;
    target.innerHTML = `
      <span class="pill">${data.category === "notice" ? "공지사항" : "학과 뉴스"}</span>
      <h2 style="margin:18px 0 10px;color:var(--navy);font-size:clamp(25px,4vw,36px);line-height:1.4;letter-spacing:-.055em">${escapeHTML(data.title)}</h2>
      <div style="padding-bottom:20px;border-bottom:1px solid var(--line);color:#8791a0;font-size:11px">등록일　${window.REC.formatDate(data.published_at || data.created_at)}</div>
      ${data.summary ? `<p style="margin:27px 0;padding:18px 20px;background:#f4f6f9;color:#536177;font-size:14px;line-height:1.8">${escapeHTML(data.summary)}</p>` : ""}
      <div style="min-height:180px;padding:25px 0 45px;color:#455166;font-size:14px;line-height:2.05;white-space:pre-wrap">${escapeHTML(data.body || "").replace(/\n/g,"<br>")}</div>
      <div style="padding-top:20px;border-top:1px solid var(--line)"><a class="btn btn-outline" href="news.html">← 목록으로 돌아가기</a></div>`;
  }
  load().catch((error) => { console.error(error); target.innerHTML = `<div class="empty-state">게시물을 불러오는 중 오류가 발생했습니다.</div>`; });
})();
