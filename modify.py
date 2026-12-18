from pathlib import Path
p=Path('/mnt/data/rail_site_work')
# common.js add CTA + modal markup and submission handler
f=p/'assets/js/common.js'; s=f.read_text()
s=s.replace('<nav class="primary-nav" aria-label="주요 메뉴">\n          ${navItems.map(([label, href]) => `<a href="${href}" class="${current === href ? "active" : ""}">${label}</a>`).join("")}\n        </nav>', '''<nav class="primary-nav" aria-label="주요 메뉴">
          ${navItems.map(([label, href]) => `<a href="${href}" class="${current === href ? "active" : ""}">${label}</a>`).join("")}
          <button class="contact-nav-btn" type="button" data-open-contact>문의·상담하기</button>
        </nav>''')
# insert modal before footer block
needle='  if (footer) {'
modal='''  // Contact / consultation dialog: saves to Supabase and optionally triggers email Edge Function.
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
        const { data, error } = await client.from("contact_inquiries").insert({
          name: values.name.trim(), phone: values.phone.trim(), email: values.email.trim() || null,
          category: values.category, subject: values.subject.trim(), message: values.message.trim(), status: "new"
        }).select("id").single();
        if (error) throw error;
        let emailNotice = "";
        try {
          const { error: mailError } = await client.functions.invoke("notify-contact", { body: { inquiry_id: data.id } });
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

'''
s=s.replace(needle,modal+needle)
f.write_text(s)
# CSS append, preserving design system
f=p/'assets/css/style.css'; s=f.read_text()+'''\n\n/* 문의·상담하기: 기존 네이비/화이트 디자인 유지 */
.contact-nav-btn { min-height: 38px; padding: 0 15px; border: 1px solid rgba(255,255,255,.55); border-radius: 4px; color: #fff; background: transparent; font-size: 12px; font-weight: 700; cursor: pointer; white-space: nowrap; }
.contact-nav-btn:hover { color: var(--navy); background: #fff; }
.contact-dialog { width: min(620px, calc(100% - 28px)); max-height: min(88vh, 900px); padding: 0; border: 0; border-radius: 10px; color: var(--ink); background: #fff; box-shadow: 0 24px 80px rgba(8,15,30,.28); }
.contact-dialog::backdrop { background: rgba(12,20,34,.62); backdrop-filter: blur(3px); }
.contact-dialog-head { display:flex; justify-content:space-between; gap:20px; padding:26px 30px 20px; color:#fff; background:var(--navy); }
.contact-kicker { color:#b8c7dc; font-size:9px; letter-spacing:.12em; }
.contact-dialog-head h2 { margin:7px 0 5px; font-size:25px; letter-spacing:-.05em; }
.contact-dialog-head p { margin:0; color:#c5cedb; font-size:12px; }
.contact-close { width:34px; height:34px; flex:0 0 auto; border:1px solid rgba(255,255,255,.35); border-radius:4px; color:#fff; background:transparent; font-size:24px; cursor:pointer; }
.contact-form { display:grid; gap:14px; padding:24px 30px 28px; overflow:auto; }
.contact-form label { display:grid; gap:6px; color:#536177; font-size:11px; font-weight:750; }
.contact-form input:not([type=checkbox]), .contact-form select, .contact-form textarea { width:100%; min-height:42px; padding:10px 12px; border:1px solid #dce2ea; border-radius:4px; outline:none; color:var(--ink); background:#fff; font:inherit; font-size:12px; }
.contact-form textarea { resize:vertical; line-height:1.7; }
.contact-form input:focus, .contact-form select:focus, .contact-form textarea:focus { border-color:#7c8ca5; box-shadow:0 0 0 3px rgba(124,140,165,.1); }
.contact-form-grid { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
.optional-label { display:inline; color:#98a1af; font-weight:400; }
.contact-consent { display:flex !important; grid-template-columns:none !important; align-items:flex-start; gap:9px !important; color:#727e90 !important; font-weight:500 !important; line-height:1.6; }
.contact-consent input { margin:2px 0 0; }
.contact-form-message { min-height:18px; margin:0; color:#9a3c3c; font-size:11px; line-height:1.6; }
.contact-form-message.success { color:#39704b; }
.contact-submit { width:100%; }
.contact-submit:disabled { opacity:.65; cursor:wait; }
@media (max-width:800px) { .contact-nav-btn { margin:10px 0 0; width:100%; } }
@media (max-width:560px) { .contact-dialog-head { padding:22px 20px 17px; } .contact-form { padding:20px; } .contact-form-grid { grid-template-columns:1fr; gap:14px; } }
'''; f.write_text(s)
# admin html: add inquiry tab and panel before members panel
f=p/'admin.html'; s=f.read_text()
s=s.replace('''     <button class="admin-tab" data-panel="resources-panel">
      자료실
     </button>''','''     <button class="admin-tab" data-panel="resources-panel">
      자료실
     </button>
     <button class="admin-tab" data-panel="inquiries-panel">
      문의·상담
     </button>''')
needle='    <section class="admin-section admin-panel" id="members-panel">'
panel='''    <section class="admin-section admin-panel" id="inquiries-panel">
     <h2>문의·상담 접수 내역</h2>
     <p class="page-lead" style="margin-bottom:20px">방문자가 홈페이지에서 남긴 문의를 확인하고 처리 상태를 관리합니다.</p>
     <div class="admin-table-wrap" id="inquiries-table"><div class="empty-state">문의 내역을 불러오는 중입니다.</div></div>
     <div class="admin-subcard" id="inquiry-detail" hidden style="margin-top:22px">
      <h3 id="inquiry-detail-title">문의 상세</h3>
      <div id="inquiry-detail-content"></div>
      <div class="form-row" style="margin-top:16px">
       <div class="form-field"><label for="inquiry-status">처리 상태</label><select id="inquiry-status"><option value="new">신규</option><option value="in_progress">확인 중</option><option value="answered">답변 완료</option><option value="closed">종결</option></select></div>
       <div class="form-field"><label for="inquiry-admin-note">관리 메모</label><input id="inquiry-admin-note" maxlength="1000" placeholder="내부 확인 메모"></div>
      </div>
      <button class="btn btn-dark" id="save-inquiry-status" type="button">처리 상태 저장</button>
      <p class="form-message" id="inquiry-message"></p>
     </div>
    </section>
'''
s=s.replace(needle,panel+needle)
f.write_text(s)
# admin JS add inquiries management
f=p/'assets/js/admin.js'; s=f.read_text()
s=s.replace('  let currentGalleryImage = "";','  let currentGalleryImage = "";\n  let inquiriesCache = [];\n  let selectedInquiryId = null;')
s=s.replace('await Promise.all([loadPosts(), loadGallery(), loadResources()]);','await Promise.all([loadPosts(), loadGallery(), loadResources(), loadInquiries()]);')
insert='''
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
'''
s=s.replace('  function resetPostForm() {',insert+'\n  function resetPostForm() {')
s=s.replace('    $("resource-reset").addEventListener("click", resetResourceForm);','    $("resource-reset").addEventListener("click", resetResourceForm);\n    $("save-inquiry-status")?.addEventListener("click", saveInquiryStatus);')
s=s.replace('      if (target.dataset.editPost) editPost(target.dataset.editPost);','      if (target.dataset.openInquiry) openInquiry(target.dataset.openInquiry);\n      if (target.dataset.editPost) editPost(target.dataset.editPost);')
f.write_text(s)
# SQL append
f=p/'supabase/schema.sql'; s=f.read_text()+'''

-- 8) Public contact / consultation inquiries -------------------------------
create table if not exists public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  phone text not null check (char_length(phone) between 1 and 30),
  email text,
  category text not null check (char_length(category) between 1 and 60),
  subject text not null check (char_length(subject) between 1 and 120),
  message text not null check (char_length(message) between 1 and 4000),
  status text not null default 'new' check (status in ('new','in_progress','answered','closed')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.contact_inquiries enable row level security;
drop policy if exists "contact_inquiries_public_insert" on public.contact_inquiries;
create policy "contact_inquiries_public_insert" on public.contact_inquiries
  for insert to anon, authenticated with check (status = 'new' and admin_note is null);
drop policy if exists "contact_inquiries_staff_read" on public.contact_inquiries;
create policy "contact_inquiries_staff_read" on public.contact_inquiries
  for select to authenticated using (public.is_editor());
drop policy if exists "contact_inquiries_admin_update" on public.contact_inquiries;
create policy "contact_inquiries_admin_update" on public.contact_inquiries
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "contact_inquiries_admin_delete" on public.contact_inquiries;
create policy "contact_inquiries_admin_delete" on public.contact_inquiries
  for delete to authenticated using (public.is_admin());
grant insert on public.contact_inquiries to anon, authenticated;
grant select, update, delete on public.contact_inquiries to authenticated;
'''; f.write_text(s)
# Edge Function to send notification using Resend
fn=p/'supabase/functions/notify-contact'; fn.mkdir(parents=True,exist_ok=True)
(fn/'index.ts').write_text('''import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
  try {
    const auth = req.headers.get("Authorization") || "";
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
    const { inquiry_id } = await req.json();
    if (typeof inquiry_id !== "string") throw new Error("잘못된 문의 식별자입니다.");
    const { data: inquiry, error } = await supabase.from("contact_inquiries").select("id,name,phone,email,category,subject,message,created_at").eq("id", inquiry_id).single();
    if (error || !inquiry) throw new Error("문의 내용을 확인할 수 없습니다.");
    const apiKey = Deno.env.get("RESEND_API_KEY");
    const to = Deno.env.get("CONTACT_NOTIFY_EMAIL");
    const from = Deno.env.get("CONTACT_FROM_EMAIL");
    if (!apiKey || !to || !from) throw new Error("이메일 알림 환경변수가 설정되지 않았습니다.");
    const safe = (v: string) => v.replace(/[&<>\"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "\\\"":"&quot;", "'":"&#39;" }[c]!));
    const html = `<h2>철도전자통신과 홈페이지 문의 접수</h2><p><b>문의자:</b> ${safe(inquiry.name)}</p><p><b>연락처:</b> ${safe(inquiry.phone)}</p><p><b>이메일:</b> ${safe(inquiry.email || "미기재")}</p><p><b>유형:</b> ${safe(inquiry.category)}</p><p><b>제목:</b> ${safe(inquiry.subject)}</p><hr><p style="white-space:pre-wrap">${safe(inquiry.message)}</p>`;
    const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [to], subject: `[학과 홈페이지 문의] ${inquiry.subject}`, html }) });
    if (!response.ok) throw new Error(`이메일 전송 실패: ${await response.text()}`);
    return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e) { return new Response(JSON.stringify({ error: e.message }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } }); }
});
''')
# README add setup
f=p/'README.md'; s=f.read_text()+'''\n\n## 7. 문의·상담하기 설정\n\n문의 창은 공통 상단 메뉴에 표시되며, 접수 내용은 Supabase `contact_inquiries` 테이블에 저장됩니다. 관리자 페이지의 **문의·상담** 메뉴에서 내용을 확인하고 처리 상태를 변경할 수 있습니다.\n\n1. Supabase SQL Editor에서 `supabase/schema.sql`의 8번 문의 테이블 SQL을 실행합니다(기존 전체 스키마를 이미 적용했다면 8번 블록만 실행).\n2. 이메일 알림은 Supabase Edge Function `notify-contact`와 Resend를 사용합니다. Supabase CLI로 함수를 배포한 뒤 다음 secrets를 설정하세요.\n   - `RESEND_API_KEY`: Resend API 키\n   - `CONTACT_NOTIFY_EMAIL`: 문의 알림을 받을 담당자 이메일\n   - `CONTACT_FROM_EMAIL`: Resend에서 인증한 발신 이메일(예: `학과 문의 <notice@your-domain.kr>`)\n3. Edge Function을 `notify-contact` 이름으로 배포합니다. `SUPABASE_URL`과 `SUPABASE_ANON_KEY`는 Supabase 함수 환경에서 제공되는 값을 사용합니다.\n\n이메일 설정이 아직 없더라도 문의 데이터는 먼저 저장됩니다. 이 경우 방문자에게 이메일 알림 미설정 안내가 표시되며, 관리자는 관리자 페이지에서 문의를 확인할 수 있습니다. 실제 운영 전에는 개인정보 수집·이용 안내와 보관·파기 기간을 학교 담당자와 검토해 주세요.\n'''; f.write_text(s)
