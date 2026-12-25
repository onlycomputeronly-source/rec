(function () {
  const header = document.getElementById("site-header");
  const footer = document.getElementById("site-footer");
  const navItems = [
    ["학과 소개", "about.html"],
    ["교육 과정", "education.html"],
    ["학과 생활", "life.html"],
    ["진로·취업", "career.html"],
    ["학과 소식", "news.html"],
    ["자료실", "resources.html"]
  ];
  const current = location.pathname.split("/").pop() || "index.html";

  if (header) {
    header.className = "site-header";
    header.innerHTML = `
      <div class="container header-inner">
        <a class="brand" href="index.html" aria-label="용산철도고 철도전자통신과 메인">
          <span class="brand-logo"><img src="assets/images/yongsan-rail-high-school-logo-light.webp" alt="용산철도고등학교"></span>
          <span class="brand-text"><strong>철도전자통신과</strong><span>Railroad Electronic Communication</span></span>
        </a>
        <button class="menu-toggle" type="button" aria-label="메뉴 열기" aria-expanded="false">☰</button>
        <nav class="primary-nav" aria-label="주요 메뉴">
          ${navItems.map(([label, href]) => `<a href="${href}" class="${current === href ? "active" : ""}">${label}</a>`).join("")}
          <button class="contact-nav-btn" type="button" data-open-contact>문의·상담하기</button>
        </nav>
      </div>`;
    const toggle = header.querySelector(".menu-toggle");
    const nav = header.querySelector(".primary-nav");
    toggle?.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.textContent = isOpen ? "×" : "☰";
    });
  }

  // Contact / consultation dialog: saves to Supabase and optionally triggers email Edge Function.
  if (!document.getElementById("contact-dialog")) {
    const dialog = document.createElement("dialog");
    dialog.id = "contact-dialog";
    dialog.className = "contact-dialog";
    dialog.innerHTML = `
      <div class="contact-dialog-head"><div><span class="contact-kicker">RAILROAD ELECTRONIC COMMUNICATION</span><h2>문의·상담하기</h2><p>학과에 궁금한 점을 남겨주시면 확인 후 안내해 드리겠습니다.</p></div><button type="button" class="contact-close" data-close-contact aria-label="닫기">×</button></div>
      <form id="contact-form" class="contact-form">
        <div class="contact-form-grid">
          <label>이름<input name="name" maxlength="60" required autocomplete="name" placeholder="이름을 입력하세요"></label>
          <label>연락처<input name="phone" maxlength="30" required autocomplete="tel" placeholder="연락 가능한 전화번호"></label>
        </div>
        <label>이메일 <span class="optional-label">선택</span><input name="email" type="email" maxlength="160" autocomplete="email" placeholder="답변을 받을 이메일 주소"></label>
        <label>문의 유형<select name="category" required><option value="">문의 유형을 선택하세요</option><option>학과 교육 과정</option><option>입학 및 진학</option><option>학과 생활</option><option>취업 및 진로</option><option>기타 문의</option></select></label>
        <label>문의 제목<input name="subject" maxlength="120" required placeholder="문의 제목을 입력하세요"></label>
        <label>문의 내용<textarea name="message" rows="5" maxlength="4000" required placeholder="문의하실 내용을 자세히 작성해 주세요."></textarea></label>
        <label class="contact-consent"><input type="checkbox" name="consent" required><span>문의 접수 및 답변을 위한 개인정보 수집·이용에 동의합니다. (수집 항목: 이름, 연락처, 이메일 / 목적: 문의 확인 및 답변)</span></label>
        <p class="contact-form-message" id="contact-form-message" aria-live="polite"></p>
        <button class="btn btn-dark contact-submit" type="submit">문의 접수하기</button>
      </form>`;
    document.body.appendChild(dialog);
    document.addEventListener("click", (event) => {
      if (event.target.closest("[data-open-contact]")) dialog.showModal();
      if (event.target.closest("[data-close-contact]")) dialog.close();
    });
    dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
    dialog.querySelector("#contact-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const msg = dialog.querySelector("#contact-form-message");
      const button = form.querySelector("button[type=submit]");
      const values = Object.fromEntries(new FormData(form).entries());
      if (!values.consent) return;
      const client = window.REC?.supabase;
      if (!client) { msg.textContent = "문의 접수 시스템이 아직 연결되지 않았습니다. 잠시 후 다시 시도해 주세요."; return; }
      button.disabled = true; button.textContent = "접수 중..."; msg.textContent = "문의 내용을 저장하고 있습니다.";
      try {
        const inquiryId = crypto.randomUUID();
        const { error } = await client.from("contact_inquiries").insert({
          id: inquiryId, name: values.name.trim(), phone: values.phone.trim(), email: values.email.trim() || null,
          category: values.category, subject: values.subject.trim(), message: values.message.trim(), status: "new"
        });
        if (error) throw error;
        let emailNotice = "";
        try {
          const { error: mailError } = await client.functions.invoke("notify-contact", { body: { inquiry_id: inquiryId } });
          if (mailError) emailNotice = " 이메일 알림은 전송되지 않았지만 문의 내용은 정상 접수되었습니다.";
        } catch (_) { emailNotice = " 이메일 알림 설정은 아직 완료되지 않았지만 문의 내용은 정상 접수되었습니다."; }
        msg.textContent = "문의가 접수되었습니다." + emailNotice;
        msg.classList.add("success");
        form.reset();
        setTimeout(() => { if (dialog.open) dialog.close(); msg.textContent = ""; msg.classList.remove("success"); }, 3200);
      } catch (error) { msg.textContent = `접수에 실패했습니다: ${error.message || "잠시 후 다시 시도해 주세요."}`; }
      finally { button.disabled = false; button.textContent = "문의 접수하기"; }
    });
  }

  if (footer) {
    footer.className = "site-footer";
    footer.innerHTML = `
      <div class="container">
        <div class="footer-top">
          <div class="footer-brand">
            <div class="footer-logo"><img src="assets/images/yongsan-rail-high-school-logo-light.webp" alt="용산철도고등학교"></div>
            <div><strong>용산철도고등학교 철도전자통신과</strong></div>
          </div>
          <div class="footer-links">
            <a href="about.html">학과 소개</a><a href="news.html">학과 소식</a><a href="resources.html">자료실</a>
            <a href="https://yongsan-th.sen.hs.kr/index.do" target="_blank" rel="noopener">학교 홈페이지 ↗</a><a href="admin.html">관리자</a>
          </div>
        </div>
        <div class="footer-bottom"><span>본 홈페이지는 용산철도고등학교 철도전자통신과의 학과 안내를 위한 웹사이트입니다.</span><span>© ${new Date().getFullYear()} 용산철도고등학교 철도전자통신과</span></div>
      </div>`;
  }
})();
