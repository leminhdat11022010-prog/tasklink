(() => {
 const cfg=window.TASKLINK_CONFIG||{};
 const ready=cfg.SUPABASE_URL.startsWith("https://") && cfg.SUPABASE_ANON_KEY.length>20 && !cfg.SUPABASE_URL.includes("PASTE_");
 const $=id=>document.getElementById(id);
 const labels={youtube:"YouTube",telegram:"Telegram",tiktok:"TikTok",other:"Khác"};
 let sb=null, session=null, rows=[];
 const toast=m=>{const t=$("toast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)};
 const safeUrl=u=>{try{const x=new URL(u);return ["https:","http:"].includes(x.protocol)?x.href:null}catch{return null}};
 const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function render(){
   const q=$("search").value.toLowerCase(), f=$("filter").value;
   const list=rows.filter(r=>(f==="all"||r.platform===f)&&(`${r.title} ${r.description||""}`).toLowerCase().includes(q));
   $("campaigns").innerHTML=list.length?list.map(r=>`<article class="campaign"><div class="campaign-top"><span class="platform">${labels[r.platform]||"Khác"}</span><span class="muted">↗ ${Number(r.clicks||0)}</span></div><h3>${esc(r.title)}</h3><p>${esc(r.description||"Không có mô tả.")}</p><div class="campaign-foot"><span>${new Date(r.created_at).toLocaleDateString("vi-VN")}</span><a class="btn btn-light" href="${esc(r.target_url)}" target="_blank" rel="noopener noreferrer" data-id="${r.id}">Mở liên kết ↗</a></div></article>`).join(""):'<div class="empty">Chưa có chiến dịch phù hợp.</div>';
   $("campaigns").querySelectorAll("a[data-id]").forEach(a=>a.addEventListener("click",()=>track(a.dataset.id)));
   $("statCampaigns").textContent=rows.filter(r=>r.owner_id===session?.user?.id).length;
   $("statClicks").textContent=rows.reduce((n,r)=>n+Number(r.clicks||0),0);
   const mine=rows.filter(r=>r.owner_id===session?.user?.id);
   $("myCampaigns").innerHTML=mine.length?`<table class="admin-table"><thead><tr><th>TÊN</th><th>NỀN TẢNG</th><th>LƯỢT MỞ</th><th>THAO TÁC</th></tr></thead><tbody>${mine.map(r=>`<tr><td>${esc(r.title)}</td><td>${labels[r.platform]}</td><td>${r.clicks||0}</td><td><button class="table-action" data-del="${r.id}">Xóa</button></td></tr>`).join("")}</tbody></table>`:'<div class="empty">Bạn chưa tạo chiến dịch nào.</div>';
   $("myCampaigns").querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>removeCampaign(b.dataset.del));
 }
 async function load(){if(!sb){$("campaigns").innerHTML='<div class="empty">Website chưa kết nối cơ sở dữ liệu. Chủ website cần hoàn tất cấu hình theo README.</div>';return}
   const {data,error}=await sb.from("campaigns").select("*").eq("is_active",true).order("created_at",{ascending:false});
   if(error){$("campaigns").innerHTML='<div class="empty">Không tải được dữ liệu. Kiểm tra cấu hình Supabase và SQL trong README.</div>';console.error(error);return} rows=data||[];render();
 }
 async function track(id){if(!sb)return;const {error}=await sb.rpc("increment_campaign_click",{campaign_id:id});if(error)console.warn(error)}
 async function refreshAuth(){const {data}=await sb.auth.getSession();session=data.session;const on=!!session;$("admin").classList.toggle("hidden",!on);$("authBtn").textContent=on?"Đang đăng nhập":"Đăng nhập quản trị";$("userEmail").textContent=session?.user?.email||"";if(on){const {data:d,error}=await sb.from("campaigns").select("*").order("created_at",{ascending:false});if(!error)rows=d||[]}render()}
 async function removeCampaign(id){if(!confirm("Xóa chiến dịch này?"))return;const {error}=await sb.from("campaigns").delete().eq("id",id);if(error){toast("Không xóa được: "+error.message);return}toast("Đã xóa chiến dịch");await load();await refreshAuth()}
 $("search").oninput=render;$("filter").onchange=render;
 $("authBtn").onclick=()=>{if(session){$("admin").scrollIntoView({behavior:"smooth"});return}$("authDialog").showModal()};
 $("closeAuth").onclick=()=>$("authDialog").close();
 $("authForm").onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target);$("authMessage").textContent="";const {error}=await sb.auth.signInWithPassword({email:fd.get("email"),password:fd.get("password")});if(error){$("authMessage").textContent=error.message;return}$("authDialog").close();e.target.reset();await refreshAuth();toast("Đăng nhập thành công")};
 $("logoutBtn").onclick=async()=>{await sb.auth.signOut();session=null;rows=rows.filter(r=>true);await refreshAuth();await load();toast("Đã đăng xuất")};
 $("campaignForm").onsubmit=async e=>{e.preventDefault();if(!session){toast("Hãy đăng nhập trước");return}const fd=new FormData(e.target),url=safeUrl(fd.get("target_url"));if(!url){toast("Đường dẫn không hợp lệ");return}
 const payload={title:fd.get("title").trim(),platform:fd.get("platform"),target_url:url,description:fd.get("description").trim(),owner_id:session.user.id};
 const {error}=await sb.from("campaigns").insert(payload);if(error){toast("Lỗi: "+error.message);return}e.target.reset();toast("Đã tạo chiến dịch");await load();await refreshAuth();
 };
 if(ready&&window.supabase){sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);$("connection").textContent="Đã cấu hình";$("connection").style.color="var(--green)";sb.auth.onAuthStateChange(()=>setTimeout(refreshAuth,0));refreshAuth().then(load)}
 else{$("connection").textContent="Chưa cấu hình";load()}
})();