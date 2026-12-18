(function () {
  const client = window.REC.supabase;
  const $ = (id) => document.getElementById(id);
  const escapeHTML = window.REC.escapeHTML;
  let currentUser = null;
  let currentProfile = null;
  let postsCache = [];
  let galleryCache = [];
  let resourcesCache = [];
  let currentGalleryImage = "";
  let inquiriesCache = [];
  let selectedInquiryId = null;

  const roleNames = { super_admin: "최고 관리자", admin: "관리자", editor: "편집자", viewer: "열람자" };
  const isStaff = (role) => ["super_admin", "admin", "editor"].includes(role);
  const canDelete = () => ["super_admin", "admin"].includes(currentProfile?.role);

  function setMessage(id, message, success = false) {
    const el = $(id);
    if (!el) return;
    el.textContent = message;
    el.style.color = success ? "#39704b" : "#9a3c3c";
  }

  function dateLabel(value) { return window.REC.formatDate(value); }

  function showSignedOutMessage(message) {
    $("login-view").hidden = false;
    $("dashboard-view").hidden = true;
    setMessage("login-message", message);
    let signout = document.getElementById("viewer-signout");
    if (!signout) {
      signout = document.createElement("button");
      signout.id = "viewer-signout";
      signout.className = "btn btn-outline";
      signout.type = "button";
      signout.textContent = "로그아웃";
      signout.style.width = "100%";
      signout.style.marginTop = "10px";
      $("login-message").after(signout);
      signout.addEventListener("click", async () => { await client.auth.signOut(); location.reload(); });
    }
  }

  async function getProfile(user) {
    const { data, error } = await client.from("profiles").select("id,full_name,role,created_at").eq("id", user.id).single();
    if (error) throw error;
    return data;
  }

  async function enterDashboard(user) {
    currentUser = user;
    try {
      currentProfile = await getProfile(user);
    } catch (error) {
      console.error(error);
      showSignedOutMessage("계정 정보를 확인할 수 없습니다. Supabase SQL 설정과 profiles 테이블을 확인해 주세요.");
      return;
    }
    if (!isStaff(currentProfile.role)) {
      showSignedOutMessage("계정 등록은 완료되었지만 현재 권한은 '열람자'입니다. 최고 관리자에게 편집자 또는 관리자 권한을 요청해 주세요.");
      return;
    }
    $("login-view").hidden = true;
    $("dashboard-view").hidden = false;
    $("current-user").textContent = `${currentProfile.full_name || user.email} · ${roleNames[currentProfile.role] || currentProfile.role}`;
    $("role-notice").textContent = currentProfile.role === "editor"
      ? "편집자 권한으로 접속했습니다. 게시물과 자료를 등록·수정할 수 있으며 삭제 및 구성원 권한 관리는 제한됩니다."
      : "관리자 권한으로 접속했습니다. 공개 홈페이지에 표시되는 게시물과 자료를 관리할 수 있습니다.";
    $("members-tab").hidden = currentProfile.role !== "super_admin";
    await Promise.all([loadPosts(), loadGallery(), loadResources(), loadInquiries()]);
    if (currentProfile.role === "super_admin") await loadMembers();
  }

  function activatePanel(panelId) {
    document.querySelectorAll(".admin-tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.panel === panelId));
    document.querySelectorAll(".admin-section").forEach((panel) => panel.classList.toggle("active", panel.id === panelId));
  }

  async function loadPosts() {
    const { data, error } = await client.from("posts").select("*").order("created_at", { ascending: false });
    if (error) { $("posts-table").innerHTML = `<div class="empty-state">게시물 조회 실패: ${escapeHTML(error.message)}</div>`; return; }
    postsCache = data || [];
    $("posts-table").innerHTML = postsCache.length ? `<table class="admin-table"><thead><tr><th>분류</th><th>제목</th><th>상태</th><th>등록일</th><th>관리</th></tr></thead><tbody>${postsCache.map((post) => `<tr><td>${post.category === "notice" ? "공지" : "뉴스"}</td><td>${escapeHTML(post.title)}</td><td><span class="status-badge ${post.is_published ? "" : "off"}">${post.is_published ? "공개" : "비공개"}</span></td><td>${dateLabel(post.created_at)}</td><td><div class="table-actions"><button class="small-btn" data-edit-post="${post.id}">수정</button>${canDelete() ? `<button class="small-btn danger" data-delete-post="${post.id}">삭제</button>` : ""}</div></td></tr>`).join("")}</tbody></table>` : `<div class="empty-state">등록된 게시물이 없습니다.</div>`;
  }

  async function loadGallery() {
    const { data, error } = await client.from("gallery_items").select("*").order("created_at", { ascending: false });
    if (error) { $("gallery-table").innerHTML = `<div class="empty-state">사진 조회 실패: ${escapeHTML(error.message)}</div>`; return; }
    galleryCache = data || [];
    $("gallery-table").innerHTML = galleryCache.length ? `<table class="admin-table"><thead><tr><th>제목</th><th>상태</th><th>등록일</th><th>관리</th></tr></thead><tbody>${galleryCache.map((item) => `<tr><td>${escapeHTML(item.title)}</td><td><span class="status-badge ${item.is_published ? "" : "off"}">${item.is_published ? "공개" : "비공개"}</span></td><td>${dateLabel(item.created_at)}</td><td><div class="table-actions"><button class="small-btn" data-edit-gallery="${item.id}">수정</button>${canDelete() ? `<button class="small-btn danger" data-delete-gallery="${item.id}">삭제</button>` : ""}</div></td></tr>`).join("")}</tbody></table>` : `<div class="empty-state">등록된 사진이 없습니다.</div>`;
  }

  async function loadResources() {
    const { data, error } = await client.from("resources").select("*").order("created_at", { ascending: false });
    if (error) { $("resources-table").innerHTML = `<div class="empty-state">자료 조회 실패: ${escapeHTML(error.message)}</div>`; return; }
    resourcesCache = data || [];
    $("resources-table").innerHTML = resourcesCache.length ? `<table class="admin-table"><thead><tr><th>자료명</th><th>상태</th><th>등록일</th><th>관리</th></tr></thead><tbody>${resourcesCache.map((item) => `<tr><td>${escapeHTML(item.title)}</td><td><span class="status-badge ${item.is_published ? "" : "off"}">${item.is_published ? "공개" : "비공개"}</span></td><td>${dateLabel(item.created_at)}</td><td><div class="table-actions"><button class="small-btn" data-edit-resource="${item.id}">수정</button>${canDelete() ? `<button class="small-btn danger" data-delete-resource="${item.id}">삭제</button>` : ""}</div></td></tr>`).join("")}</tbody></table>` : `<div class="empty-state">등록된 자료가 없습니다.</div>`;
  }

  async function loadMembers() {
    const { data, error } = await client.from("profiles").select("id,full_name,role,created_at").order("created_at", { ascending: true });
    if (error) { $("members-table").innerHTML = `<div class="empty-state">구성원 조회 실패: ${escapeHTML(error.message)}</div>`; return; }
    $("members-table").innerHTML = data?.length ? `<table class="admin-table"><thead><tr><th>이름</th><th>가입일</th><th>권한</th><th>저장</th></tr></thead><tbody>${data.map((member) => `<tr><td>${escapeHTML(member.full_name || "이름 미등록")}${member.id === currentUser.id ? " (나)" : ""}</td><td>${dateLabel(member.created_at)}</td><td><select class="member-role" data-member-id="${member.id}" aria-label="${escapeHTML(member.full_name || "구성원")} 권한"><option value="viewer" ${member.role === "viewer" ? "selected" : ""}>열람자</option><option value="editor" ${member.role === "editor" ? "selected" : ""}>편집자</option><option value="admin" ${member.role === "admin" ? "selected" : ""}>관리자</option><option value="super_admin" ${member.role === "super_admin" ? "selected" : ""}>최고 관리자</option></select></td><td><button class="small-btn" data-save-role="${member.id}">권한 저장</button></td></tr>`).join("")}</tbody></table>` : `<div class="empty-state">가입한 계정이 없습니다.</div>`;
  }


  const inquiryStatusNames = { new: "신규", in_progress: "확인 중", answered: "답변 완료", closed: "종결" };
  async function loadInquiries() {
    const { data, error } = await client.from("contact_inquiries").select("*").order("created_at", { ascending: false });
    if (error) { $("inquiries-table").innerHTML = `<div class="empty-state">문의 조회 실패: ${escapeHTML(error.message)}</div>`; return; }
    inquiriesCache = data || [];
    $("inquiries-table").innerHTML = inquiriesCache.length ? `<table class="admin-table"><thead><tr><th>접수일</th><th>문의자</th><th>유형</th><th>제목</th><th>상태</th><th>확인</th></tr></thead><tbody>${inquiriesCache.map((item) => `<tr><td>${dateLabel(item.created_at)}</td><td>${escapeHTML(item.name)}</td><td>${escapeHTML(item.category)}</td><td>${escapeHTML(item.subject)}</td><td><span class="status-badge ${item.status === "new" ? "off" : ""}">${inquiryStatusNames[item.status] || item.status}</span></td><td><button class="small-btn" data-open-inquiry="${item.id}">상세</button></td></tr>`).join("")}</tbody></table>` : `<div class="empty-state">접수된 문의가 없습니다.</div>`;
  }
  function openInquiry(id) {
    const item = inquiriesCache.find((entry) => entry.id === id); if (!item) return;
    selectedInquiryId = id;
    $("inquiry-detail").hidden = false;
    $("inquiry-detail-title").textContent = item.subject;
    $("inquiry-detail-content").innerHTML = `<p><strong>문의자:</strong> ${escapeHTML(item.name)} / ${escapeHTML(item.phone)}</p><p><strong>이메일:</strong> ${escapeHTML(item.email || "미기재")}</p><p><strong>유형:</strong> ${escapeHTML(item.category)}</p><p style="white-space:pre-wrap;line-height:1.8">${escapeHTML(item.message)}</p>`;
    $("inquiry-status").value = item.status;
    $("inquiry-admin-note").value = item.admin_note || "";
    setMessage("inquiry-message", "");
    $("inquiry-detail").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  async function saveInquiryStatus() {
    if (!selectedInquiryId) return;
    const { error } = await client.from("contact_inquiries").update({ status: $("inquiry-status").value, admin_note: $("inquiry-admin-note").value.trim(), updated_at: new Date().toISOString() }).eq("id", selectedInquiryId);
    if (error) { setMessage("inquiry-message", `저장 실패: ${error.message}`); return; }
    setMessage("inquiry-message", "처리 상태를 저장했습니다.", true);
    await loadInquiries();
  }

  function resetPostForm() {
    $("post-form").reset(); $("post-id").value = ""; $("post-form-title").textContent = "새 게시물 등록"; $("post-published").checked = true; setMessage("post-message", "");
  }
  function resetGalleryForm() {
    $("gallery-form").reset(); $("gallery-id").value = ""; $("gallery-form-title").textContent = "사진 등록"; $("gallery-published").checked = true; currentGalleryImage = ""; setMessage("gallery-message", "");
  }
  function resetResourceForm() {
    $("resource-form").reset(); $("resource-id").value = ""; $("resource-form-title").textContent = "자료 등록"; $("resource-published").checked = true; setMessage("resource-message", "");
  }

  async function savePost(event) {
    event.preventDefault();
    const id = $("post-id").value;
    const payload = {
      category: $("post-category").value,
      title: $("post-title").value.trim(),
      summary: $("post-summary").value.trim(),
      body: $("post-body").value.trim(),
      thumbnail_url: $("post-thumbnail").value.trim() || null,
      is_published: $("post-published").checked,
      updated_by: currentUser.id,
      updated_at: new Date().toISOString()
    };
    if (!payload.title || !payload.body) { setMessage("post-message", "제목과 본문을 입력해 주세요."); return; }
    const result = id
      ? await client.from("posts").update(payload).eq("id", id)
      : await client.from("posts").insert({ ...payload, created_by: currentUser.id, published_at: payload.is_published ? new Date().toISOString() : null });
    if (result.error) { setMessage("post-message", `저장 실패: ${result.error.message}`); return; }
    setMessage("post-message", "저장했습니다.", true); resetPostForm(); await loadPosts();
  }

  async function saveGallery(event) {
    event.preventDefault();
    const id = $("gallery-id").value;
    let imageUrl = $("gallery-url").value.trim() || currentGalleryImage || null;
    if (imageUrl && !/^https?:\/\//i.test(imageUrl)) { setMessage("gallery-message", "이미지 URL은 http 또는 https 주소를 입력해 주세요."); return; }
    const file = $("gallery-file").files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { setMessage("gallery-message", "이미지 파일은 5MB 이하로 등록해 주세요."); return; }
      const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g, "-");
      const path = `gallery/${Date.now()}-${safeName}`;
      const { error: uploadError } = await client.storage.from("department-media").upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) { setMessage("gallery-message", `이미지 업로드 실패: ${uploadError.message}`); return; }
      imageUrl = client.storage.from("department-media").getPublicUrl(path).data.publicUrl;
    }
    if (!imageUrl) { setMessage("gallery-message", "이미지 파일 또는 이미지 URL을 등록해 주세요."); return; }
    const payload = {
      title: $("gallery-title").value.trim(),
      description: $("gallery-description").value.trim(),
      image_url: imageUrl,
      event_date: $("gallery-date").value || null,
      is_published: $("gallery-published").checked,
      created_by: currentUser.id
    };
    const result = id ? await client.from("gallery_items").update({ ...payload, created_by: undefined }).eq("id", id) : await client.from("gallery_items").insert(payload);
    if (result.error) { setMessage("gallery-message", `저장 실패: ${result.error.message}`); return; }
    setMessage("gallery-message", "저장했습니다.", true); resetGalleryForm(); await loadGallery();
  }

  async function saveResource(event) {
    event.preventDefault();
    const id = $("resource-id").value;
    const fileUrl = $("resource-url").value.trim();
    if (!/^https?:\/\//i.test(fileUrl)) { setMessage("resource-message", "자료 URL은 http 또는 https 주소를 입력해 주세요."); return; }
    const payload = {
      title: $("resource-title").value.trim(),
      category: $("resource-category").value.trim() || "자료",
      description: $("resource-description").value.trim(),
      file_url: fileUrl,
      is_published: $("resource-published").checked,
      created_by: currentUser.id
    };
    const result = id ? await client.from("resources").update({ ...payload, created_by: undefined }).eq("id", id) : await client.from("resources").insert(payload);
    if (result.error) { setMessage("resource-message", `저장 실패: ${result.error.message}`); return; }
    setMessage("resource-message", "저장했습니다.", true); resetResourceForm(); await loadResources();
  }

  async function deleteRecord(table, id, label, reload) {
    if (!canDelete()) return;
    if (!confirm(`이 ${label}을(를) 삭제할까요? 삭제 후 복구할 수 없습니다.`)) return;
    const { error } = await client.from(table).delete().eq("id", id);
    if (error) { alert(`삭제 실패: ${error.message}`); return; }
    await reload();
  }

  function editPost(id) {
    const item = postsCache.find((entry) => entry.id === id); if (!item) return;
    activatePanel("posts-panel"); $("post-id").value = item.id; $("post-category").value = item.category; $("post-title").value = item.title; $("post-summary").value = item.summary || ""; $("post-body").value = item.body || ""; $("post-thumbnail").value = item.thumbnail_url || ""; $("post-published").checked = item.is_published; $("post-form-title").textContent = "게시물 수정"; window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function editGallery(id) {
    const item = galleryCache.find((entry) => entry.id === id); if (!item) return;
    activatePanel("gallery-panel"); $("gallery-id").value = item.id; $("gallery-title").value = item.title; $("gallery-description").value = item.description || ""; $("gallery-date").value = item.event_date || ""; $("gallery-url").value = item.image_url || ""; currentGalleryImage = item.image_url || ""; $("gallery-published").checked = item.is_published; $("gallery-form-title").textContent = "사진 수정"; window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function editResource(id) {
    const item = resourcesCache.find((entry) => entry.id === id); if (!item) return;
    activatePanel("resources-panel"); $("resource-id").value = item.id; $("resource-title").value = item.title; $("resource-category").value = item.category || ""; $("resource-description").value = item.description || ""; $("resource-url").value = item.file_url; $("resource-published").checked = item.is_published; $("resource-form-title").textContent = "자료 수정"; window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (!client) {
    document.querySelectorAll("#login-form input, #login-form button, #signup-form input, #signup-form button").forEach((el) => { el.disabled = true; });
    $("login-message").textContent = "Supabase 연결 전에는 로그인을 사용할 수 없습니다. config.js와 Supabase SQL 설정을 먼저 완료해 주세요.";
    $("config-warning").hidden = false;
  } else {
    $("config-warning").hidden = true;
    $("login-form").addEventListener("submit", async (event) => {
      event.preventDefault(); setMessage("login-message", "로그인 중...");
      const { data, error } = await client.auth.signInWithPassword({ email: $("login-email").value.trim(), password: $("login-password").value });
      if (error) { setMessage("login-message", `로그인 실패: ${error.message}`); return; }
      await enterDashboard(data.user);
    });
    $("signup-form").addEventListener("submit", async (event) => {
      event.preventDefault(); setMessage("login-message", "계정을 등록하고 있습니다.");
      const { data, error } = await client.auth.signUp({
        email: $("signup-email").value.trim(),
        password: $("signup-password").value,
        options: { data: { full_name: $("signup-name").value.trim() } }
      });
      if (error) { setMessage("login-message", `가입 실패: ${error.message}`); return; }
      const message = data.session
        ? "계정이 등록되었습니다. 기본 권한은 열람자이며 최고 관리자가 권한을 지정해야 합니다."
        : "가입 확인 메일을 전송했습니다. 이메일 인증을 마친 뒤 로그인해 주세요. 가입 계정의 기본 권한은 열람자입니다.";
      setMessage("login-message", message, true);
    });
    $("logout-button").addEventListener("click", async () => { await client.auth.signOut(); location.reload(); });
    document.querySelectorAll(".admin-tab").forEach((tab) => tab.addEventListener("click", () => activatePanel(tab.dataset.panel)));
    $("post-form").addEventListener("submit", savePost);
    $("gallery-form").addEventListener("submit", saveGallery);
    $("resource-form").addEventListener("submit", saveResource);
    $("post-reset").addEventListener("click", resetPostForm);
    $("gallery-reset").addEventListener("click", resetGalleryForm);
    $("resource-reset").addEventListener("click", resetResourceForm);
    $("save-inquiry-status")?.addEventListener("click", saveInquiryStatus);

    document.addEventListener("click", async (event) => {
      const target = event.target;
      if (target.dataset.openInquiry) openInquiry(target.dataset.openInquiry);
      if (target.dataset.editPost) editPost(target.dataset.editPost);
      if (target.dataset.editGallery) editGallery(target.dataset.editGallery);
      if (target.dataset.editResource) editResource(target.dataset.editResource);
      if (target.dataset.deletePost) await deleteRecord("posts", target.dataset.deletePost, "게시물", loadPosts);
      if (target.dataset.deleteGallery) await deleteRecord("gallery_items", target.dataset.deleteGallery, "사진", loadGallery);
      if (target.dataset.deleteResource) await deleteRecord("resources", target.dataset.deleteResource, "자료", loadResources);
      if (target.dataset.saveRole && currentProfile?.role === "super_admin") {
        const memberId = target.dataset.saveRole;
        const select = document.querySelector(`.member-role[data-member-id="${memberId}"]`);
        if (!select) return;
        if (memberId === currentUser.id && select.value !== "super_admin") { alert("현재 로그인한 최고 관리자 본인의 권한은 이 화면에서 낮출 수 없습니다."); select.value = "super_admin"; return; }
        const { error } = await client.from("profiles").update({ role: select.value }).eq("id", memberId);
        if (error) { alert(`권한 변경 실패: ${error.message}`); return; }
        await loadMembers(); alert("구성원 권한을 변경했습니다.");
      }
    });
    client.auth.getSession().then(({ data }) => { if (data.session?.user) enterDashboard(data.session.user); });
  }
})();
