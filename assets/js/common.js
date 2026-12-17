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
          <span class="brand-logo"><img src="assets/images/yongsan-rail-high-school-logo.webp" alt="용산철도고등학교"></span>
          <span class="brand-text"><strong>철도전자통신과</strong><span>Railroad Electronic Communication</span></span>
        </a>
        <button class="menu-toggle" type="button" aria-label="메뉴 열기" aria-expanded="false">☰</button>
        <nav class="primary-nav" aria-label="주요 메뉴">
          ${navItems.map(([label, href]) => `<a href="${href}" class="${current === href ? "active" : ""}">${label}</a>`).join("")}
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

  if (footer) {
    footer.className = "site-footer";
    footer.innerHTML = `
      <div class="container">
        <div class="footer-top">
          <div class="footer-brand">
            <div class="footer-logo"><img src="assets/images/yongsan-rail-high-school-logo.webp" alt="용산철도고등학교"></div>
            <div><strong>용산철도고등학교 철도전자통신과</strong><span>RAILROAD ELECTRONIC COMMUNICATION</span></div>
          </div>
          <div class="footer-links">
            <a href="about.html">학과 소개</a><a href="news.html">학과 소식</a><a href="resources.html">자료실</a>
            <a href="https://yongsan-th.sen.hs.kr/index.do" target="_blank" rel="noopener">학교 홈페이지 ↗</a><a href="admin.html">관리자</a>
          </div>
        </div>
        <div class="footer-bottom"><span>본 홈페이지는 용산철도고등학교 철도전자통신과의 학과 안내를 위한 웹사이트입니다.</span><span>© ${new Date().getFullYear()} Railroad Electronic Communication. All rights reserved.</span></div>
      </div>`;
  }
})();
