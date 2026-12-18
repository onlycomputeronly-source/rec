import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
  try {
    const auth = req.headers.get("Authorization") || "";
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { inquiry_id } = await req.json();
    if (typeof inquiry_id !== "string") throw new Error("잘못된 문의 식별자입니다.");
    const { data: inquiry, error } = await supabase.from("contact_inquiries").select("id,name,phone,email,category,subject,message,created_at,notification_sent_at").eq("id", inquiry_id).single();
    if (error || !inquiry) throw new Error("문의 내용을 확인할 수 없습니다.");
    if (inquiry.notification_sent_at) return new Response(JSON.stringify({ ok: true, already_sent: true }), { headers: { ...cors, "Content-Type": "application/json" } });
    const apiKey = Deno.env.get("RESEND_API_KEY");
    const to = Deno.env.get("CONTACT_NOTIFY_EMAIL");
    const from = Deno.env.get("CONTACT_FROM_EMAIL");
    if (!apiKey || !to || !from) throw new Error("이메일 알림 환경변수가 설정되지 않았습니다.");
    const safe = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "\"":"&quot;", "'":"&#39;" }[c]!));
    const html = `<h2>철도전자통신과 홈페이지 문의 접수</h2><p><b>문의자:</b> ${safe(inquiry.name)}</p><p><b>연락처:</b> ${safe(inquiry.phone)}</p><p><b>이메일:</b> ${safe(inquiry.email || "미기재")}</p><p><b>유형:</b> ${safe(inquiry.category)}</p><p><b>제목:</b> ${safe(inquiry.subject)}</p><hr><p style="white-space:pre-wrap">${safe(inquiry.message)}</p>`;
    const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [to], subject: `[학과 홈페이지 문의] ${inquiry.subject}`, html }) });
    if (!response.ok) throw new Error(`이메일 전송 실패: ${await response.text()}`);
    await supabase.from("contact_inquiries").update({ notification_sent_at: new Date().toISOString() }).eq("id", inquiry_id);
    return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e) { return new Response(JSON.stringify({ error: e.message }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } }); }
});
