import React, { useEffect, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import { db } from "../../utils/firebaseconfig";
import { Link } from "react-router-dom";
import { collection, query, where, getDocs , doc,
  updateDoc,  orderBy, limit,
  increment} from "firebase/firestore";
/* ─────────────────────────────────────────────
   STYLES
───────────────────────────────────────────── */

/* ─────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────── */
const FALLBACK_IMG = "https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=900&auto=format&fit=crop&q=70";
const CATEGORY_MAP = {
  local: "محلية",
  politics: "سياسة",
  economy: "اقتصاد",
  world: "أخبار عالمية",
  reports: "تقارير",
  sports: "رياضة",
};
const TAGS = ['سياسة','اقتصاد','لبنان','أخبار عالمية','تقارير'];
function formatDate(ts) {
  try {
    const d = ts?.toDate ? ts.toDate() : new Date(ts);

    return d.toLocaleString("ar-LB", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return "غير محدد";
  }
}

/* ─────────────────────────────────────────────
   SUB-COMPONENTS
───────────────────────────────────────────── */
function SkeletonArticle() {
  return (
    <div>
      <div className="sk sk-hero" />
      <div className="sk sk-line sk-short" style={{ marginBottom: 16, height: 18 }} />
      <div className="sk sk-line sk-lg" style={{ marginBottom: 10, height: 32 }} />
      <div className="sk sk-line sk-lg" style={{ marginBottom: 28, height: 32, width:'80%' }} />
      {[1,2,3,4,5].map(i=>(
        <div key={i} className="sk sk-line" style={{ width: i%2===0?'70%':'100%', marginBottom: 12 }} />
      ))}
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="sk-card">
      <div className="sk sk-card-img" />
      <div className="sk-card-body">
        <div className="sk sk-line" />
        <div className="sk sk-line sk-short" />
        <div className="sk sk-line" style={{ height: 11, width:'45%' }} />
      </div>
    </div>
  );
}


function RelatedCard({ article }) {
  const [imgErr, setImgErr] = useState(false);

  return (
    <Link
      to={`/news/${article.slug}`}
      className="rel-card"
      style={{ textDecoration: "none", color: "inherit" }}
    >
      <div className="rel-card-img-wrap">
        <img
          className="rel-card-img"
          src={imgErr || !article.imageUrl ? FALLBACK_IMG : article.imageUrl}
          alt={article.title}
          loading="lazy"
          onError={() => setImgErr(true)}
        />
        <span className="rel-card-cat">{CATEGORY_MAP[article.category] || article.category}</span>
      </div>

      <div className="rel-card-body">
        <h3 className="rel-card-title">{article.title}</h3>
        <p className="rel-card-desc">{article.description}</p>

        <div className="rel-card-footer">
          <span className="rel-card-date">
            🕐 {formatDate(article.createdAt)}
          </span>

          <span className="read-more-btn">
            <span>إقرأ المزيد</span>
          </span>
        </div>
      </div>
    </Link>
  );
}

/* ─────────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────────── */
export default function NewsDetails() {
  const { slug } = useParams();

  const [allArticles, setAllArticles] = useState([]);
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  /* Scroll effects */
  useEffect(() => {
    const onScroll = () => {
      const scrollY = window.scrollY;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      setScrolled(scrollY > 40);
      setShowTop(scrollY > 400);
      setProgress(docH > 0 ? Math.min(100, (scrollY / docH) * 100) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Keyboard escape */
  useEffect(() => {
    const fn = e => { if (e.key === 'Escape') { setSearchOpen(false); setMenuOpen(false); }};
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, []);

  /* Fetch */
useEffect(() => {
  async function fetchArticle() {
    setLoading(true);
    setNotFound(false);

    try {
      // جلب الخبر الحالي حسب الـ slug
      const articleQuery = query(
        collection(db, "news"),
        where("slug", "==", slug)
      );

      const articleSnap = await getDocs(articleQuery);

      if (!articleSnap.empty) {
        const found = {
          id: articleSnap.docs[0].id,
          ...articleSnap.docs[0].data()
        };

        const viewedKey = `viewed_${found.id}`;
        const alreadyViewed = localStorage.getItem(viewedKey);

        if (!alreadyViewed) {
          await updateDoc(
            doc(db, "news", found.id),
            {
              views: increment(1)
            }
          );

          localStorage.setItem(viewedKey, "true");
          found.views = (found.views || 0) + 1;
        }

        setArticle(found);
      } else {
        setNotFound(true);
      }

      // جلب آخر الأخبار للـ sidebar
      const latestQuery = query(
        collection(db, "news"),
        orderBy("createdAt", "desc"),
        limit(20)
      );

      const latestSnap = await getDocs(latestQuery);

      setAllArticles(
        latestSnap.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
      );

    } catch (e) {
      console.error(e);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }

  fetchArticle();
  window.scrollTo(0, 0);
}, [slug]);
  const related = article
    ? allArticles.filter(a => a.category === article.category && a.slug !== article.slug).slice(0, 3)
    : [];

  const trending = [...allArticles]
  .sort((a, b) => (b.views || 0) - (a.views || 0))
  .slice(0, 7);

  const filteredSearch = searchQuery.trim()
    ? allArticles.filter(a => a.title?.includes(searchQuery) || a.description?.includes(searchQuery))
    : [];

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, []);

  /* ── RENDER ── */
  return (
    <>
     

      {/* Scroll progress */}
      <div className="scroll-progress-bar">
        <div className="scroll-progress-fill" style={{ width: `${progress}%` }} />
      </div>


      {/* Search overlay */}
      {searchOpen && (
        <div className="search-overlay" onClick={e=>{ if(e.target===e.currentTarget){setSearchOpen(false);setSearchQuery('');}}}>
          <div className="search-box">
            <div className="search-input-wrap">
              <span className="search-icon-inp">🔍</span>
              <input
                className="search-input"
                placeholder="ابحث عن خبر..."
                value={searchQuery}
                onChange={e=>setSearchQuery(e.target.value)}
                autoFocus
              />
              <button className="search-close-btn" onClick={()=>{setSearchOpen(false);setSearchQuery('');}}>✕</button>
            </div>
            {searchQuery.trim() && (
              <div className="search-results">
                {filteredSearch.length===0
                  ? <div className="search-no-result">لا توجد نتائج لـ "{searchQuery}"</div>
                  : filteredSearch.slice(0,6).map(a=>(
                    <div key={a.id} className="search-result-item">
                      <div className="search-result-title">{a.title}</div>
                      <div className="search-result-cat">{a.category}</div>
                    </div>
                  ))
                }
              </div>
            )}
          </div>
        </div>
      )}

      {/* Breadcrumb */}
      {!loading && article && (
        <div className="breadcrumb-wrap">
          <a href="/">الرئيسية</a>
          <span className="breadcrumb-sep">›</span>
          <Link
  to={`/category/${article.category}`}
  className="breadcrumb-cat"
>
  {CATEGORY_MAP[article.category] || article.category}
</Link>
          <span className="breadcrumb-sep">›</span>
          <span style={{ color:'var(--text2)' }}>{article.title?.slice(0,40)}{article.title?.length>40?'...':''}</span>
        </div>
      )}

      {/* Main content */}
      {loading ? (
        <div className="page-wrap">
          <div className="article-area"><SkeletonArticle /></div>
          <div className="sidebar">
            <div style={{ flex:1 }}>
              <div className="sk sk-line" style={{ height:40, marginBottom:12 }} />
              {[1,2,3,4,5].map(i=><div key={i} style={{ display:'flex', gap:10, marginBottom:12 }}>
                <div className="sk" style={{ width:26, height:20, flexShrink:0 }} />
                <div style={{ flex:1 }}>
                  <div className="sk sk-line" style={{ marginBottom:6 }} />
                  <div className="sk sk-line sk-short" style={{ height:10 }} />
                </div>
              </div>)}
            </div>
          </div>
        </div>
      ) : notFound ? (
        <div className="not-found">
          <div className="not-found-icon">📰</div>
          <h2>الخبر غير موجود</h2>
          <p>عذراً، لم نتمكن من العثور على الخبر الذي تبحث عنه. ربما تم نقله أو حذفه.</p>
          <button className="not-found-btn" onClick={()=>window.history.back()}>العودة للخلف</button>
        </div>
      ) : article ? (
        <div className="page-wrap">
          {/* Article */}
          <article className="article-area">
            {/* Hero */}
            <div className="article-hero">
              <img
                src={article.imageUrl || FALLBACK_IMG}
                alt={article.title}
                loading="eager"
                onError={e=>{ e.target.src=FALLBACK_IMG; }}
              />
              <div className="article-hero-overlay" />
            </div>

            {/* Meta row */}
          <div className="article-meta-row">
  <span className="article-cat-badge">{CATEGORY_MAP[article.category] || article.category}</span>

  <span className="meta-dot" />

  <span className="article-date">
    🕐 {formatDate(article.createdAt)}
  </span>

  <span className="meta-dot" />

  <span className="article-views">
    👁 {article.views || 0} مشاهدة
  </span>
</div>
            {/* Title */}
            <h1 className="article-title">{article.title}</h1>

            {/* Lead */}
            {article.description && (
              <p className="article-lead">{article.description}</p>
            )}

            {/* Share bar */}
            <div className="share-bar">
              <span className="share-label">شارك:</span>
              <button className="share-btn fb" onClick={()=>window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`)}>
                <span>f</span> فيسبوك
              </button>
              <button className="share-btn tw" onClick={()=>window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(article.title)}`)}>
                <span>𝕏</span> تويتر
              </button>
              <button className="share-btn wa" onClick={()=>window.open(`https://wa.me/?text=${encodeURIComponent(article.title+' '+window.location.href)}`)}>
                <span>💬</span> واتساب
              </button>
              <button className="share-btn cp" onClick={handleCopy}>
                {copied ? '✓ تم النسخ' : '🔗 نسخ الرابط'}
              </button>
            </div>

            {/* Content */}
            {article.content ? (
              <div
                className="article-content"
                dangerouslySetInnerHTML={{ __html: article.content }}
              />
            ) : (
              <div className="article-content">
                <p>{article.description}</p>
                <blockquote>
                  هذا الخبر مقتبس من مصادر موثوقة. يُرجى متابعة الموقع للحصول على آخر المستجدات.
                </blockquote>
              </div>
            )}

            {/* Tags */}
            <div className="article-tags">
              <span className="tag-label">الوسوم:</span>
              {TAGS.map(t=>(
                <span key={t} className="tag-chip">{t}</span>
              ))}
            </div>
          </article>

          {/* Sidebar */}
          <aside className="sidebar">
            {/* Trending */}
            <div className="sidebar-card">
              <div className="sidebar-card-header">🔥 الأكثر قراءة</div>
              <div className="trending-list">
                
{trending.map((a, i) => (
  <Link
    key={a.id}
    to={`/news/${a.slug}`}
    className="trending-item"
  >
    <span className="trending-num">
      {String(i + 1).padStart(2, "0")}
    </span>

    <div>
      <div className="trending-info-title">{a.title}</div>
      <div className="trending-info-cat">{a.category}</div>
    </div>
  </Link>
))}
                
              </div>
            </div>

            {/* Newsletter */}
            
          </aside>
        </div>
      ) : null}

      {/* Related news */}
      {!loading && related.length > 0 && (
        <div className="related-wrap">
          <div className="related-header">
            <div className="related-title">
              <span className="related-title-accent" />
              أخبار ذات صلة
            </div>
          </div>
          <div className="related-grid">
            {related.map(a=><RelatedCard key={a.id} article={a} />)}
          </div>

          {/* Loading skeleton for related */}
          {loading && (
            <div className="related-grid">
              {[1,2,3].map(i=><SkeletonCard key={i} />)}
            </div>
          )}
        </div>
      )}

      {/* Back to top */}
      <button
        className={`back-to-top${showTop?'':' hidden'}`}
        onClick={()=>window.scrollTo({ top:0, behavior:'smooth' })}
        title="العودة للأعلى"
      >
        ↑
      </button>
    </>
  );
}