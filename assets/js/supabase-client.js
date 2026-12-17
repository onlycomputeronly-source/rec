(function () {
  const config = window.REC_CONFIG || {};
  const ready = Boolean(config.supabaseUrl && config.supabaseAnonKey && window.supabase?.createClient);
  const client = ready
    ? window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      })
    : null;

  window.REC = {
    supabase: client,
    isConfigured: () => Boolean(client),
    escapeHTML(value) {
      return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
      }[char]));
    },
    formatDate(value) {
      if (!value) return "날짜 미정";
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return "날짜 미정";
      return new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
    },
    async getPosts(category = null, limit = 50) {
      if (!client) return [];
      let query = client.from("posts").select("id,category,title,summary,body,thumbnail_url,created_at,published_at").eq("is_published", true).order("published_at", { ascending: false, nullsFirst: false }).limit(limit);
      if (category) query = query.eq("category", category);
      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
    async getGallery(limit = 12) {
      if (!client) return [];
      const { data, error } = await client.from("gallery_items").select("id,title,description,image_url,event_date,created_at").eq("is_published", true).order("event_date", { ascending: false, nullsFirst: false }).limit(limit);
      if (error) throw error;
      return data || [];
    },
    async getResources(limit = 50) {
      if (!client) return [];
      const { data, error } = await client.from("resources").select("id,title,description,file_url,category,created_at").eq("is_published", true).order("created_at", { ascending: false }).limit(limit);
      if (error) throw error;
      return data || [];
    }
  };
})();
