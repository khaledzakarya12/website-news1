import React, { useEffect, useState } from "react";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { Link } from "react-router-dom";
import { db } from "../../utils/firebaseconfig";


/* ─── Constants ─── */
const CATEGORY_NAME = "سياسة"; // اسم العرض
const CATEGORY_VALUE = "politics"; // القيمة الموجودة في Firebase
const CATEGORY_ICON = "";
const FALLBACK_IMAGE = "https://placehold.co/640x360/1e1e1e/d60000?text=أخبار+محلية&font=cairo";


function formatDate(ts) {
  if (!ts) return "";
  const d = ts?.toDate ? ts.toDate() : new Date(ts);
  return new Intl.DateTimeFormat("ar-LB", {
    year: "numeric", month: "short", day: "numeric",
  }).format(d);
}



/* ══════════════════════════════════════
   CATEGORY HEADER
══════════════════════════════════════ */
function CategoryHeader({ count }) {
  return (
    <div className="cat-header">
      <div className="cat-header-inner">
        <div className="cat-breadcrumb">
          <Link to="/">الرئيسية</Link>
          <span className="cat-breadcrumb-sep">›</span>
          <span className="cat-breadcrumb-current">أخبار {CATEGORY_NAME}</span>
        </div>
        <div className="cat-title-row">
          <div className="cat-icon-box">{CATEGORY_ICON}</div>
          <div>
            <h1 className="cat-title">
              أخبار {CATEGORY_NAME}
              <span className="cat-count-badge">{count}</span>
            </h1>
            <p className="cat-subtitle">آخر الأخبار والتقارير السياسية اللبنانية</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════
   NEWS CARD
══════════════════════════════════════ */
function NewsCard({ article }) {
  const [imgErr, setImgErr] = useState(false);
  return (
    <div className="news-card">
      <div className="news-card-img-wrap">
        <img
          className="news-card-img"
          src={imgErr || !article.imageUrl ? FALLBACK_IMAGE : article.imageUrl}
          alt={article.title}
          loading="lazy"
          onError={() => setImgErr(true)}
        />
        <span className="news-card-badge">{CATEGORY_ICON} {CATEGORY_NAME}</span>
      </div>
      <div className="news-card-body">
        <div className="news-card-meta">
          <span>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2"/>
              <line x1="16" y1="2" x2="16" y2="6"/>
              <line x1="8"  y1="2" x2="8"  y2="6"/>
              <line x1="3"  y1="10" x2="21" y2="10"/>
            </svg>
            {formatDate(article.createdAt)}
          </span>
        </div>
        <h2 className="news-card-title">{article.title}</h2>
        <p className="news-card-desc">{article.description}</p>
        <div className="news-card-footer">
          <Link to={`/news/${article.slug}`} className="read-more-btn">
            إقرأ المزيد
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════
   SKELETON
══════════════════════════════════════ */
function SkeletonCard() {
  return (
    <div className="skeleton-card">
      <div className="skeleton skeleton-img"/>
      <div className="skeleton-body">
        <div className="skeleton skeleton-line" style={{ width: "40%" }}/>
        <div className="skeleton skeleton-line" style={{ width: "90%" }}/>
        <div className="skeleton skeleton-line" style={{ width: "75%" }}/>
        <div className="skeleton skeleton-line" style={{ width: "55%", marginTop: 6 }}/>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════
   EMPTY STATE
══════════════════════════════════════ */
function EmptyState() {
  return (
    <div className="empty-state">
      <div className="empty-icon">🗞️</div>
      <div className="empty-title">لا توجد مقالات في قسم "{CATEGORY_NAME}"</div>
      <p className="empty-subtitle">لم يتم العثور على أخبار في هذه الفئة حتى الآن.</p>
      <Link to="/" className="back-home-btn">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <polyline points="9 18 15 12 9 6"/>
        </svg>
        العودة للرئيسية
      </Link>
    </div>
  );
}

/* ══════════════════════════════════════
   SIDEBAR
══════════════════════════════════════ */
function Sidebar({ trending }) {
  const [imgErrors, setImgErrors] = useState({});
  return (
    <aside className="sidebar">
      <div className="sidebar-widget">
        <div className="widget-header">
          <span className="widget-header-icon">🔥</span>
          <span className="widget-title">الأكثر تداولاً</span>
        </div>
        <div className="trending-list">
          {trending.length === 0
            ? [1,2,3].map((k) => (
                <div key={k} style={{ padding:"14px 16px", display:"flex", gap:12 }}>
                  <div className="skeleton" style={{ width:24, height:24, borderRadius:4 }}/>
                  <div className="skeleton" style={{ width:68, height:52, borderRadius:6, flexShrink:0 }}/>
                  <div style={{ flex:1, display:"flex", flexDirection:"column", gap:6 }}>
                    <div className="skeleton skeleton-line" style={{ width:"90%" }}/>
                    <div className="skeleton skeleton-line" style={{ width:"60%" }}/>
                  </div>
                </div>
              ))
            : trending.slice(0, 5).map((art, i) => (
                <Link to={`/news/${art.slug}`} key={art.id} className="trending-item">
                  <div className={`trending-number ${i === 0 ? "trending-num-1" : ""}`}>{i + 1}</div>
                  <img
                    className="trending-img"
                   src={imgErrors[art.id] || !art.imageUrl ? FALLBACK_IMAGE : art.imageUrl}
                    alt={art.title}
                    loading="lazy"
                    onError={() => setImgErrors((p) => ({ ...p, [art.id]: true }))}
                  />
                  <div className="trending-content">
                    <div className="trending-title">{art.title}</div>
                    <div className="trending-date">{formatDate(art.createdAt)}</div>
                  </div>
                </Link>
              ))
          }
        </div>
      </div>

      <div className="sidebar-widget">
        <div className="widget-header">
          <span className="widget-header-icon">🗂️</span>
          <span className="widget-title">الأقسام</span>
        </div>
        <div className="cat-pills">
          
        </div>
      </div>
    </aside>
  );
}

export default function MahaliyaPage() {
  const [allNews,  setAllNews]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
const [visibleCount, setVisibleCount] = useState(5);
  useEffect(() => {
    async function fetchNews() {
      setLoading(true);
      try {
        const q    = query(collection(db, "news"), orderBy("createdAt", "desc"));
        const snap = await getDocs(q);
        setAllNews(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error("Firebase error:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchNews();
  }, []);

  const filtered = allNews.filter((a) => a.category === CATEGORY_VALUE);

  return (
    <>
      
      
      <CategoryHeader count={filtered.length} />

      <div className="page-body">
        <main>
          <div className="news-grid">
            {loading
              ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
              : filtered.length === 0
                ? <EmptyState />
                : filtered.slice(0, visibleCount).map((art) => (
  <NewsCard key={art.id} article={art} />
))
            }
          </div>
          {!loading && filtered.length > visibleCount && (
  <div
    style={{
      display: "flex",
      justifyContent: "center",
      marginTop: "30px",
      marginBottom: "20px",
    }}
  >
    <button
      onClick={() => setVisibleCount(prev => prev + 5)}
      style={{
        background: "var(--red)",
        color: "#fff",
        border: "none",
        padding: "12px 24px",
        borderRadius: "10px",
        cursor: "pointer",
        fontFamily: "Cairo, sans-serif",
        fontWeight: "700",
        fontSize: "14px",
      }}
    >
      عرض المزيد
    </button>
  </div>
)}
        </main>
        <Sidebar trending={allNews} />
      </div>

      
    </>
  );
}