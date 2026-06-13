import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  LayoutDashboard, Newspaper, PlusCircle, BarChart3, Settings,
  Globe, Tag, Bell, Menu, RefreshCw, Search, Edit2, Trash2,
  Link2, Image as ImageIcon, Upload, X, Send, RotateCcw,
  CheckCircle, XCircle, Info, AlertTriangle, TrendingUp, Eye
} from "lucide-react";
import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc, orderBy, query, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from "firebase/storage";
import { db, storage } from "../../utils/firebaseconfig";


/* ══════════════════════════════════════
   CONSTANTS
══════════════════════════════════════ */
const CATEGORIES = [
  { value: "local",      label: "محلي" },
  { value: "world",      label: "عالمي" },
  { value: "politics",   label: "سياسة" },
  { value: "economy",    label: "اقتصاد" },
  { value: "sports",     label: "رياضة" },
  { value: "technology", label: "تكنولوجيا" },
  { value: "art",        label: "فن" },
  { value: "misc",       label: "منوعات" },
];

const CAT_LABEL = Object.fromEntries(CATEGORIES.map(c => [c.value, c.label]));

const CAT_BADGE = {
  local: "db-badge-info", world: "db-badge-accent", politics: "db-badge-danger",
  economy: "db-badge-success", sports: "db-badge-gray", technology: "db-badge-info",
  art: "db-badge-purple", misc: "db-badge-gray",
};

const NAV_ITEMS = [
  { section: "الرئيسي", items: [
    { id: "dashboard", label: "لوحة التحكم",    icon: <LayoutDashboard size={17} /> },
    { id: "add",       label: "إضافة خبر",       icon: <PlusCircle size={17} /> },
    { id: "news",      label: "الأخبار",          icon: <Newspaper size={17} />, showBadge: true },
  ]},
  { section: "الإدارة", items: [
    { id: "categories", label: "التصنيفات",  icon: <Tag size={17} /> },
    { id: "stats",      label: "الإحصائيات", icon: <BarChart3 size={17} /> },
    { id: "site",       label: "الموقع",      icon: <Globe size={17} /> },
    { id: "settings",   label: "الإعدادات",  icon: <Settings size={17} /> },
    {id:"message" , label :"الرسائل" , icon:<Bell size={17}/> }
  ]},
];

const TAB_LABELS = {
  dashboard: "الرئيسية", add: "إضافة خبر", news: "الأخبار",
  categories: "التصنيفات", stats: "الإحصائيات", site: "الموقع", settings: "الإعدادات",
};

const TITLE_MAX = 120;
const PAGE_SIZE = 10;

function generateSlug(title) {
  return title.trim().toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9\u0600-\u06FF-]/g, "")
    .substring(0, 80) + "-" + Date.now().toString(36);
}

function formatDate(ts) {
  if (!ts) return "—";
  const d = ts.seconds ? new Date(ts.seconds * 1000) : new Date(ts);
  return d.toLocaleDateString("ar-LB", { year: "numeric", month: "short", day: "numeric" });
}

/* ══════════════════════════════════════
   TOAST SYSTEM
══════════════════════════════════════ */
let _toastId = 0;
let _addToast = null;

function useToast() {
  return useCallback((msg, type = "success", sub = "") => {
    _addToast?.({ msg, type, sub, id: ++_toastId });
  }, []);
}

function ToastContainer() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    _addToast = (t) => {
      setToasts(p => [...p, t]);
      setTimeout(() => setToasts(p => p.filter(x => x.id !== t.id)), 3500);
    };
    return () => { _addToast = null; };
  }, []);

  const icons = {
    success: <CheckCircle size={16} />,
    danger:  <XCircle size={16} />,
    info:    <Info size={16} />,
  };

  return (
    <div className="db-toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`db-toast db-toast-${t.type}`}>
          <div className="db-toast-icon">{icons[t.type] || icons.info}</div>
          <div className="db-toast-msg">
            {t.msg}
            {t.sub && <div className="db-toast-sub">{t.sub}</div>}
          </div>
          <button className="db-toast-x" onClick={() => setToasts(p => p.filter(x => x.id !== t.id))}>
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ══════════════════════════════════════
   SKELETON ROW
══════════════════════════════════════ */
function SkeletonRow() {
  return (
    <tr>
      <td><div className="db-skeleton db-skeleton-thumb" /></td>
      <td>
        <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
          <div className="db-skeleton db-skeleton-lg" />
          <div className="db-skeleton db-skeleton-sm" />
        </div>
      </td>
      <td><div className="db-skeleton db-skeleton-badge" /></td>
      <td><div className="db-skeleton db-skeleton-sm" /></td>
      <td>
        <div style={{ display:"flex", gap:6 }}>
          {[0,1,2].map(i => <div key={i} className="db-skeleton" style={{ width:34, height:34, borderRadius:10 }} />)}
        </div>
      </td>
    </tr>
  );
}

/* ══════════════════════════════════════
   SIDEBAR
══════════════════════════════════════ */
function Sidebar({ activeTab, onTabChange, newsCount, mobileOpen, onCloseMobile }) {
  return (
    <>
      {mobileOpen && <div className="db-sidebar-overlay" onClick={onCloseMobile} />}
      <aside className={`db-sidebar${mobileOpen ? " open" : ""}`}>
        <div className="db-sidebar-logo">
          <div className="db-sidebar-logo-icon">م</div>
          <div className="db-sidebar-logo-text">
            <strong>Mn Lebnen</strong>
            <span>لوحة الإدارة</span>
          </div>
        </div>

        <nav className="db-sidebar-nav">
          {NAV_ITEMS.map(group => (
            <div key={group.section}>
              <div className="db-nav-section-label">{group.section}</div>
              {group.items.map(item => (
                <button
                  key={item.id}
                  className={`db-nav-item${activeTab === item.id ? " active" : ""}`}
                  onClick={() => { onTabChange(item.id); onCloseMobile?.(); }}
                >
                  {item.icon}
                  {item.label}
                  {item.showBadge && newsCount > 0 && (
                    <span className="db-nav-badge">{newsCount}</span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="db-sidebar-footer">
          <div className="db-sidebar-user">
            <div className="db-sidebar-avatar">م</div>
            <div className="db-sidebar-user-info">
              <strong>المدير</strong>
              <span>admin@mnlebnen.com</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

/* ══════════════════════════════════════
   TOPBAR
══════════════════════════════════════ */
function TopBar({ activeTab, onMobileMenu, onRefresh }) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="db-topbar">
      <div className="db-topbar-right">
        <button className="db-mobile-menu-btn" onClick={onMobileMenu} aria-label="القائمة">
          <Menu size={18} />
        </button>
        <div className="db-breadcrumb">
          <span>لوحة التحكم</span>
          <span className="sep">/</span>
          <span className="current">{TAB_LABELS[activeTab] || activeTab}</span>
        </div>
      </div>

      <div className="db-topbar-left">
        <div className="db-status-pill">
          <div className="db-status-dot" />
          متصل
        </div>
        <div className="db-topbar-clock">
          {time.toLocaleTimeString("ar-LB", { hour:"2-digit", minute:"2-digit", second:"2-digit" })}
        </div>
        {onRefresh && (
          <button className="db-topbar-btn" onClick={onRefresh} title="تحديث">
            <RefreshCw size={16} />
          </button>
        )}
        <button className="db-topbar-btn" aria-label="الإشعارات">
          <Bell size={16} />
          <span className="db-notif-dot" />
        </button>
      </div>
    </header>
  );
}

/* ══════════════════════════════════════
   NEWS FORM
══════════════════════════════════════ */
const EMPTY_FORM = { title: "", content: "", category: "local" };

function NewsForm({ onPublished }) {
  const toast = useToast();
  const textareaRef = useRef(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = textareaRef.current.scrollHeight + "px";
    }
  }, [form.content]);

  const handleFile = (file) => {
    if (!file || !file.type.startsWith("image/")) { toast("يرجى اختيار صورة صالحة", "danger"); return; }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const reset = () => { setForm(EMPTY_FORM); setImageFile(null); setImagePreview(null); setProgress(0); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim())   { toast("يرجى إدخال عنوان الخبر", "danger"); return; }
    if (!form.content.trim()) { toast("يرجى إدخال نص الخبر", "danger"); return; }
    if (!imageFile)           { toast("يرجى رفع صورة للخبر", "danger"); return; }

    setUploading(true);
    try {
      const slug = generateSlug(form.title);
      const imagePath = `news/${slug}-${Date.now()}`;
      const uploadTask = uploadBytesResumable(ref(storage, imagePath), imageFile);

      await new Promise((res, rej) =>
        uploadTask.on("state_changed",
          snap => setProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100)),
          rej, res
        )
      );

      const imageUrl = await getDownloadURL(uploadTask.snapshot.ref);
      const shortLink = `/n/${Date.now().toString(36)}`;
await addDoc(collection(db, "news"), {
  title: form.title.trim(),
  content: form.content.trim(),
  imageUrl,
  imagePath,
  category: form.category,
  slug,
  shortLink,
  views: 0,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});
      await navigator.clipboard.writeText(`${window.location.origin}${shortLink}`).catch(() => {});
      toast("تم نشر الخبر بنجاح 🎉", "success", "تم نسخ رابط الخبر تلقائياً");
      reset();
      onPublished?.();
    } catch (err) {
      toast("حدث خطأ أثناء النشر", "danger", err.message);
    } finally {
      setUploading(false);
    }
  };

  const titleLen  = form.title.length;
  const charClass = titleLen > TITLE_MAX ? "over" : titleLen > TITLE_MAX * 0.85 ? "warn" : "";

  return (
    <form className="db-form" onSubmit={handleSubmit}>
      <div className="db-form-row">
        <div className="db-form-group">
          <label className="db-form-label">
            عنوان الخبر
            <span className={`db-char-count ${charClass}`}>{titleLen}/{TITLE_MAX}</span>
          </label>
          <input
            className="db-input"
            placeholder="أدخل عنوان الخبر..."
            value={form.title}
            maxLength={TITLE_MAX + 20}
            onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
          />
        </div>
        <div className="db-form-group">
          <label className="db-form-label">تصنيف الخبر</label>
          <select
            className="db-select"
            value={form.category}
            onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
          >
            {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>
      </div>

      <div className="db-form-group full">
        <label className="db-form-label">نص الخبر الكامل</label>
        <textarea
          ref={textareaRef}
          className="db-textarea"
          placeholder="اكتب تفاصيل الخبر هنا..."
          value={form.content}
          onChange={e => setForm(p => ({ ...p, content: e.target.value }))}
        />
      </div>

      <div className="db-form-group full">
        <label className="db-form-label">صورة الخبر</label>
        {imagePreview ? (
          <div className="db-img-preview">
            <img src={imagePreview} alt="معاينة" />
            <div className="db-img-preview-actions">
              <button type="button" className="db-btn db-btn-sm db-btn-danger"
                onClick={() => { setImageFile(null); setImagePreview(null); }}>
                <X size={13} /> إزالة
              </button>
            </div>
          </div>
        ) : (
          <div
            className={`db-upload-zone${dragOver ? " drag-over" : ""}`}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
          >
            <input type="file" accept="image/*" onChange={e => handleFile(e.target.files[0])} />
            <div className="db-upload-icon"><ImageIcon size={22} /></div>
            <div className="db-upload-text">
              <h4>اسحب الصورة هنا أو <span>اضغط للاختيار</span></h4>
              <p>PNG, JPG, WebP — حتى 10MB</p>
            </div>
          </div>
        )}
        {uploading && (
          <div className="db-progress-wrap">
            <div className="db-progress-label"><span>جاري الرفع...</span><span>{progress}%</span></div>
            <div className="db-progress-bg"><div className="db-progress-fill" style={{ width:`${progress}%` }} /></div>
          </div>
        )}
      </div>

      <div className="db-form-actions">
        <button type="button" className="db-btn db-btn-ghost" onClick={reset}>
          <RotateCcw size={15} /> مسح
        </button>
        <button type="submit" className={`db-btn db-btn-primary${uploading ? " db-btn-loading" : ""}`} disabled={uploading}>
          {!uploading && <Send size={15} />}
          <span>{uploading ? "جاري النشر..." : "نشر الخبر"}</span>
        </button>
      </div>
    </form>
  );
}

/* ══════════════════════════════════════
   EDIT MODAL
══════════════════════════════════════ */
function EditModal({ news, onClose, onUpdated }) {
  const toast = useToast();
  const textareaRef = useRef(null);
  const [form, setForm] = useState({
    title: news.title || "", content: news.content || "", category: news.category || "local",
  });
  const [newImage, setNewImage] = useState(null);
  const [newPreview, setNewPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = textareaRef.current.scrollHeight + "px";
    }
  }, [form.content]);

  const handleSave = async () => {
    if (!form.title.trim())   { toast("يرجى إدخال العنوان", "danger"); return; }
    if (!form.content.trim()) { toast("يرجى إدخال النص", "danger"); return; }
    setSaving(true);
    try {
      let { imageUrl, imagePath } = news;
      if (newImage) {
        if (news.imagePath) { try { await deleteObject(ref(storage, news.imagePath)); } catch (_) {} }
        const newPath = `news/${news.slug || "item"}-${Date.now()}`;
        const task = uploadBytesResumable(ref(storage, newPath), newImage);
        await new Promise((res, rej) =>
          task.on("state_changed",
            snap => setProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100)),
            rej, res
          )
        );
        imageUrl = await getDownloadURL(task.snapshot.ref);
        imagePath = newPath;
      }
      await updateDoc(doc(db, "news", news.id), {
        title: form.title.trim(), content: form.content.trim(),
        category: form.category, imageUrl, imagePath,
        updatedAt: serverTimestamp(),
      });
      toast("تم تحديث الخبر بنجاح ✅", "success");
      onUpdated?.();
      onClose();
    } catch (err) {
      toast("حدث خطأ أثناء التحديث", "danger", err.message);
    } finally { setSaving(false); }
  };

  return (
    <div className="db-modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="db-modal" role="dialog" aria-modal="true">
        <div className="db-modal-header">
          <div className="db-modal-title"><Edit2 size={18} /> تعديل الخبر</div>
          <button className="db-modal-close" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="db-modal-body">
          <div className="db-form">
            <div className="db-form-row">
              <div className="db-form-group">
                <label className="db-form-label">العنوان</label>
                <input className="db-input" value={form.title}
                  onChange={e => setForm(p => ({ ...p, title: e.target.value }))} maxLength={140} />
              </div>
              <div className="db-form-group">
                <label className="db-form-label">التصنيف</label>
                <select className="db-select" value={form.category}
                  onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
                  {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
            </div>
            <div className="db-form-group full">
              <label className="db-form-label">النص الكامل</label>
              <textarea ref={textareaRef} className="db-textarea" value={form.content}
                onChange={e => setForm(p => ({ ...p, content: e.target.value }))} />
            </div>
            <div className="db-form-group full">
              <label className="db-form-label">الصورة</label>
              <div style={{ display:"flex", gap:16, alignItems:"flex-start", flexWrap:"wrap" }}>
                {news.imageUrl && !newPreview && (
                  <div style={{ position:"relative", flexShrink:0 }}>
                    <img src={news.imageUrl} alt="" style={{ width:140, height:100, objectFit:"cover", borderRadius:"var(--r-md)", border:"1px solid var(--border)" }} />
                    <span style={{ position:"absolute", top:6, right:6, background:"rgba(0,0,0,0.6)", padding:"2px 6px", borderRadius:4, fontSize:11, color:"#fff" }}>الحالية</span>
                  </div>
                )}
                {newPreview && (
                  <div style={{ position:"relative", flexShrink:0 }}>
                    <img src={newPreview} alt="" style={{ width:140, height:100, objectFit:"cover", borderRadius:"var(--r-md)", border:"2px solid var(--accent)" }} />
                    <button type="button" onClick={() => { setNewImage(null); setNewPreview(null); }}
                      style={{ position:"absolute", top:4, left:4, background:"rgba(239,68,68,0.9)", border:"none", borderRadius:"50%", width:22, height:22, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", color:"#fff" }}>
                      <X size={12} />
                    </button>
                  </div>
                )}
                <label style={{ flex:1, minWidth:160, height:100, border:"2px dashed var(--border-strong)", borderRadius:"var(--r-md)", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:8, cursor:"pointer", background:"var(--bg-surface)", fontSize:13, color:"var(--text-secondary)" }}>
                  <input type="file" accept="image/*" style={{ display:"none" }}
                    onChange={e => { const f = e.target.files[0]; if(f){ setNewImage(f); setNewPreview(URL.createObjectURL(f)); } }} />
                  <Upload size={20} /><span>تغيير الصورة</span>
                </label>
              </div>
              {saving && newImage && (
                <div className="db-progress-wrap" style={{ marginTop:10 }}>
                  <div className="db-progress-label"><span>رفع الصورة...</span><span>{progress}%</span></div>
                  <div className="db-progress-bg"><div className="db-progress-fill" style={{ width:`${progress}%` }} /></div>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="db-modal-footer">
          <button className="db-btn db-btn-ghost" onClick={onClose} disabled={saving}>إلغاء</button>
          <button className={`db-btn db-btn-primary${saving ? " db-btn-loading" : ""}`} onClick={handleSave} disabled={saving}>
            {!saving && <Edit2 size={15} />}
            <span>{saving ? "جاري الحفظ..." : "حفظ التعديلات"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════
   DELETE MODAL
══════════════════════════════════════ */
function DeleteModal({ news, onClose, onDeleted }) {
  const toast = useToast();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      if (news.imagePath) { try { await deleteObject(ref(storage, news.imagePath)); } catch (_) {} }
      await deleteDoc(doc(db, "news", news.id));
      toast("تم حذف الخبر بنجاح 🗑️", "success");
      onDeleted?.();
      onClose();
    } catch (err) {
      toast("حدث خطأ أثناء الحذف", "danger", err.message);
      setDeleting(false);
    }
  };

  return (
    <div className="db-modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="db-modal db-modal-sm" role="dialog" aria-modal="true">
        <div className="db-modal-header">
          <div className="db-modal-title" style={{ color:"var(--danger)" }}>
            <AlertTriangle size={18} /> تأكيد الحذف
          </div>
          <button className="db-modal-close" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="db-modal-body">
          <div className="db-delete-icon"><Trash2 size={24} /></div>
          <div className="db-delete-title">حذف الخبر نهائياً</div>
          <div className="db-delete-text">هذا الإجراء لا يمكن التراجع عنه. سيتم حذف الخبر والصورة المرتبطة به نهائياً.</div>
          <div className="db-delete-news-preview">
            {news.imageUrl && <img src={news.imageUrl} alt="" />}
            <div>
              <strong>{news.title}</strong>
              <span>{formatDate(news.createdAt)}</span>
            </div>
          </div>
        </div>
        <div className="db-modal-footer">
          <button className="db-btn db-btn-ghost" onClick={onClose} disabled={deleting}>إلغاء</button>
          <button
            className={`db-btn db-btn-danger${deleting ? " db-btn-loading" : ""}`}
            onClick={handleDelete} disabled={deleting}
            style={{ minWidth:130, justifyContent:"center" }}>
            {!deleting && <Trash2 size={15} />}
            <span>{deleting ? "جاري الحذف..." : "نعم، احذف"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════
   NEWS TABLE
══════════════════════════════════════ */
function NewsTable({ newsList, loading, onRefresh }) {
  const toast = useToast();
  const [search, setSearch]       = useState("");
  const [filterCat, setFilterCat] = useState("all");
  const [page, setPage]           = useState(1);
  const [editTarget, setEditTarget]     = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() =>
    newsList.filter(n =>
      (!search || n.title?.toLowerCase().includes(search.toLowerCase())) &&
      (filterCat === "all" || n.category === filterCat)
    ),
    [newsList, search, filterCat]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const copyLink = async (n) => {
 const link = `${window.location.origin}/news/${n.slug}`;

  await navigator.clipboard.writeText(link);

  toast("تم نسخ رابط الخبر", "success");
};

  const goPage = p => setPage(Math.max(1, Math.min(totalPages, p)));

  return (
    <>
      <div className="db-table-toolbar">
        <div className="db-search-box">
          <Search size={15} />
          <input className="db-search-input" placeholder="ابحث عن خبر..."
            value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="db-filter-select" value={filterCat}
          onChange={e => { setFilterCat(e.target.value); setPage(1); }}>
          <option value="all">كل التصنيفات</option>
          {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
        <div className="db-table-count">{filtered.length} خبر</div>
      </div>

      <div className="db-table-wrapper">
        <table className="db-table">
          <thead>
            <tr>
              <th>الصورة</th>
              <th>العنوان</th>
              <th>التصنيف</th>
              <th>تاريخ النشر</th>
              <th>الإجراءات</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
            ) : paginated.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <div className="db-empty">
                    <ImageIcon size={40} />
                    <h3>لا توجد أخبار</h3>
                    <p>{search || filterCat !== "all" ? "لم نجد نتائج مطابقة" : "لم يتم نشر أي خبر بعد"}</p>
                  </div>
                </td>
              </tr>
            ) : paginated.map(n => (
              <tr key={n.id}>
                <td>
                  {n.imageUrl
                    ? <img className="db-thumb" src={n.imageUrl} alt={n.title} />
                    : <div className="db-thumb-placeholder"><ImageIcon size={16} /></div>}
                </td>
                <td>
                  <div className="db-news-title-cell">
                    <div className="db-news-title" title={n.title}>{n.title}</div>
                    <div className="db-news-slug">{n.slug}</div>
                  </div>
                </td>
                <td>
                  <span className={`db-badge ${CAT_BADGE[n.category] || "db-badge-gray"}`}>
                    {CAT_LABEL[n.category] || n.category}
                  </span>
                </td>
                <td style={{ color:"var(--text-secondary)", fontSize:13, whiteSpace:"nowrap" }}>
                  {formatDate(n.createdAt)}
                </td>
                <td>
                  <div className="db-row-actions">
                    <button className="db-btn db-btn-ghost db-btn-icon" title="تعديل" onClick={() => setEditTarget(n)}><Edit2 size={15} /></button>
                    <button className="db-btn db-btn-danger db-btn-icon" title="حذف" onClick={() => setDeleteTarget(n)}><Trash2 size={15} /></button>
                    <button className="db-btn db-btn-ghost db-btn-icon" title="نسخ الرابط" onClick={() => copyLink(n)}><Link2 size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!loading && filtered.length > PAGE_SIZE && (
        <div className="db-pagination">
          <div className="db-pagination-info">
            عرض {(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE, filtered.length)} من {filtered.length}
          </div>
          <div className="db-pagination-controls">
            <button className="db-page-btn" onClick={() => goPage(1)} disabled={page===1}>«</button>
            <button className="db-page-btn" onClick={() => goPage(page-1)} disabled={page===1}>&lsaquo;</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const n = Math.min(Math.max(page-2,1)+i, totalPages);
              return <button key={n} className={`db-page-btn${n===page?" active":""}`} onClick={() => goPage(n)}>{n}</button>;
            })}
            <button className="db-page-btn" onClick={() => goPage(page+1)} disabled={page===totalPages}>&rsaquo;</button>
            <button className="db-page-btn" onClick={() => goPage(totalPages)} disabled={page===totalPages}>»</button>
          </div>
        </div>
      )}

      {editTarget   && <EditModal   news={editTarget}   onClose={() => setEditTarget(null)}   onUpdated={onRefresh} />}
      {deleteTarget && <DeleteModal news={deleteTarget} onClose={() => setDeleteTarget(null)} onDeleted={onRefresh} />}
    </>
  );
}

/* ══════════════════════════════════════
   STAT CARD
══════════════════════════════════════ */
function StatCard({ icon, value, label, color }) {
  return (
    <div className="db-stat-card">
      <div className="db-stat-icon" style={{ background:`${color}22`, color }}>{icon}</div>
      <div className="db-stat-info">
        <h3>{value}</h3>
        <p>{label}</p>
      </div>
    </div>
  );
}

/*messagecontact*/
 function MessagesDashboard() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchMessages() {
      try {
        const q = query(
          collection(db, "contactMessages"),
          orderBy("createdAt", "desc")
        );

        const snap = await getDocs(q);

        const data = snap.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        setMessages(data);
      } catch (err) {
        console.error("Error loading messages:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchMessages();
  }, []);

  return (
    <div className="dashboard">
      <h2>📩 آخر الرسائل</h2>

      {loading ? (
        <p>جارٍ التحميل...</p>
      ) : messages.length === 0 ? (
        <p>لا توجد رسائل</p>
      ) : (
        <div className="messages-grid">
          {messages.map(msg => (
            <div key={msg.id} className="message-card">
              <h3>{msg.subject}</h3>

              <p><strong>الاسم:</strong> {msg.name}</p>
              <p><strong>الإيميل:</strong> {msg.email}</p>

              <p className="msg-text">{msg.message}</p>

              <small>
                🕐 {msg.createdAt?.toDate?.().toLocaleString()}
              </small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
/* ══════════════════════════════════════
   DASHBOARD PAGE CONTENT
══════════════════════════════════════ */
function DashboardContent({ activeTab, newsList, loading, onRefresh }) {
  if (activeTab === "add") return (
    <>
      <div className="db-page-header">
        <h1>إضافة خبر جديد</h1>
        <p>انشر خبراً جديداً على الموقع</p>
      </div>
      <div className="db-section-card">
        <div className="db-section-header"><h2><PlusCircle size={17} /> بيانات الخبر</h2></div>
        <div className="db-section-body"><NewsForm onPublished={onRefresh} /></div>
      </div>
    </>
  );

  if (activeTab === "news") return (
    <>
      <div className="db-page-header">
        <h1>الأخبار المنشورة</h1>
        <p>إدارة وتعديل الأخبار</p>
      </div>
      <div className="db-section-card">
        <div className="db-section-header">
          <h2><Newspaper size={17} /> جميع الأخبار</h2>
          <span className="db-badge db-badge-accent">{newsList.length}</span>
        </div>
        <NewsTable newsList={newsList} loading={loading} onRefresh={onRefresh} />
      </div>
    </>
  );

  if (activeTab === "dashboard") {
    const today = new Date(); today.setHours(0,0,0,0);
    const todayCount = newsList.filter(n => n.createdAt?.seconds && new Date(n.createdAt.seconds*1000) >= today).length;
    const activeCats = Object.keys(newsList.reduce((a,n) => { a[n.category]=1; return a; }, {})).length;
    const topCat = Object.entries(newsList.reduce((a,n) => { a[n.category]=(a[n.category]||0)+1; return a; }, {}))
      .sort((a,b) => b[1]-a[1])[0];

    return (
      <>
        <div className="db-page-header">
          <h1>لوحة التحكم</h1>
          <p>إدارة محتوى موقع Mn Lebnen الإخباري</p>
        </div>
        <div className="db-stats-row">
          <StatCard icon={<Newspaper size={22}/>}    value={newsList.length}    label="إجمالي الأخبار"   color="var(--accent)" />
          <StatCard icon={<PlusCircle size={22}/>}   value={todayCount}         label="أخبار اليوم"       color="var(--success)" />
          <StatCard icon={<BarChart3 size={22}/>}    value={activeCats}         label="التصنيفات النشطة" color="var(--info)" />
          <StatCard icon={<TrendingUp size={22}/>}   value={topCat ? CAT_LABEL[topCat[0]] || topCat[0] : "—"} label="أكثر تصنيف" color="#a855f7" />
        </div>
        <div className="db-section-card">
          <div className="db-section-header"><h2><PlusCircle size={17} /> إضافة خبر جديد</h2></div>
          <div className="db-section-body"><NewsForm onPublished={onRefresh} /></div>
        </div>
        <div className="db-section-card">
          <div className="db-section-header">
            <h2><Newspaper size={17} /> آخر الأخبار المنشورة</h2>
            <span className="db-badge db-badge-accent">{newsList.length}</span>
          </div>
          <NewsTable newsList={newsList} loading={loading} onRefresh={onRefresh} />
        </div>
      </>
    );
  }

  return (
    <div className="db-empty" style={{ marginTop:60 }}>
      <Eye size={48} />
      <h3>قريباً</h3>
      <p>هذا القسم قيد التطوير</p>
    </div>
  );
}




/* ══════════════════════════════════════
   ROOT DASHBOARD COMPONENT
══════════════════════════════════════ */
function Dashboard() {
  const [activeTab, setActiveTab]   = useState("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [newsList, setNewsList]     = useState([]);
  const [loading, setLoading]       = useState(true);

  const fetchNews = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, "news"), orderBy("createdAt", "desc")));
      setNewsList(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error("fetchNews:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchNews(); }, [fetchNews]);

  return (
    <div className="db-root">
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        newsCount={newsList.length}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="db-main">
        <TopBar
          activeTab={activeTab}
          onMobileMenu={() => setMobileOpen(p => !p)}
          onRefresh={fetchNews}
        />
        <main className="db-content">
          <DashboardContent
            activeTab={activeTab}
            newsList={newsList}
            loading={loading}
            onRefresh={fetchNews}
          />
        </main>
      <MessagesDashboard/>

      </div>
      <ToastContainer />
    </div>
  );
}

export default Dashboard;