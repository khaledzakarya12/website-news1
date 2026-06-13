import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { collection, query, orderBy, limit, getDocs } from "firebase/firestore";
import { db } from "../../utils/firebaseconfig";
import { Link } from "react-router-dom";

const CATEGORY_ICONS = {
  سياسة: '🏛️',
  رياضة: '⚽',
  اقتصاد: '📈',
  تكنولوجيا: '💻',
  عالمي: '🌍',
  محلي: '📍',
  فن: '🎭',
};

const CATEGORY_MAP = {
  politics: "سياسة",
  sports: "رياضة",
  economy: "اقتصاد",
  technology: "تكنولوجيا",
  world: "عالمي",
  local: "محلي",
  art: "فن",
};

const getCategoryName = (cat) =>
  CATEGORY_MAP[cat] || cat;

const CATEGORIES = [
  { key: "politics", name: "سياسة", path: "/politics" },
  { key: "sports", name: "رياضة", path: "/sports" },
  { key: "economy", name: "اقتصاد", path: "/economy" },
  { key: "technology", name: "تكنولوجيا", path: "/technology" },
  { key: "world", name: "عالمي", path: "/world" },
  { key: "local", name: "محلي", path: "/local" },
  { key: "art", name: "فن", path: "/art" },
  { key: "health", name: "الصحة", path: "/health" },
];

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&auto=format&fit=crop&q=60";

function formatDate(ts) {
  try {
    const d = ts?.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('ar-LB', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  } catch {
    return 'غير محدد';
  }
}

function SkeletonCard() {
  return (
    <div className="skeleton-card">
      <div className="skeleton skeleton-img" />
      <div className="skeleton-body">
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line short" />
        <div className="skeleton skeleton-line shorter" style={{ marginTop: 8 }} />
      </div>
    </div>
  );
}

function NewsCard({ article, onNavigate }) {
  const [imgErr, setImgErr] = useState(false);

  return (
    <div
      className="news-card"
      onClick={() => article.slug && onNavigate(`/news/${article.slug}`)}
    >
      <div className="news-card-img-wrap">
        <img
          className="news-card-img"
          src={imgErr || !article.imageUrl ? FALLBACK_IMG : article.imageUrl}
          alt={article.title}
          loading="lazy"
          onError={() => setImgErr(true)}
        />
        <span className="news-card-cat">
          {getCategoryName(article.category)}
        </span>
      </div>

      <div className="news-card-body">
        <h3 className="news-card-title">{article.title}</h3>
        <p className="news-card-desc">{article.description}</p>

        <div className="news-card-footer">
          <span className="news-card-date">
            <span>🕐</span>
            {formatDate(article.createdAt)}
          </span>

          <button
            className="read-more-btn"
            onClick={(e) => {
              e.stopPropagation();
              article.slug && onNavigate(`/news/${article.slug}`);
            }}
          >
            <span>إقرأ المزيد</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function HeroSideCard({ article, onNavigate }) {
  const [imgErr, setImgErr] = useState(false);

  return (
    <div
      className="hero-side-card"
      onClick={() => article.slug && onNavigate(`/news/${article.slug}`)}
    >
      <img
        className="hero-side-img"
        src={imgErr || !article.imageUrl ? FALLBACK_IMG : article.imageUrl}
        alt={article.title}
        loading="lazy"
        onError={() => setImgErr(true)}
      />

      <div className="hero-side-body">
        <div className="hero-side-cat">
          {getCategoryName(article.category)}
        </div>
        <div className="hero-side-title">{article.title}</div>
        <div className="hero-side-date">
          {formatDate(article.createdAt)}
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────────── */

export default function Home() {
  const navigate = useNavigate();

  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [trending, setTrending] = useState([]);

  const [visibleCount, setVisibleCount] = useState(5);

  /* trending */
  useEffect(() => {
    async function fetchTrending() {
      try {
        const q = query(
          collection(db, "news"),
          orderBy("views", "desc"),
          limit(3)
        );

        const snap = await getDocs(q);

        const data = snap.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        setTrending(data);
      } catch (e) {
        console.error(e);
      }
    }

    fetchTrending();
  }, []);

  /* news */
  useEffect(() => {
    async function fetchNews() {
      try {
        const q = query(
          collection(db, 'news'),
          orderBy('createdAt', 'desc')
        );

        const snap = await getDocs(q);

        const data = snap.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        setArticles(data);
      } catch (e) {
        console.error('Firestore error:', e);
      } finally {
        setLoading(false);
      }
    }

    fetchNews();
  }, []);

  const latestArticles = articles.slice(0, 5);
  const heroArticle = latestArticles[0];
  const heroSide = latestArticles.slice(1, 5);

  const byCategory = {};

  CATEGORIES.forEach(cat => {
    byCategory[cat.key] = articles
      .filter(article => article.category === cat.key)
      .slice(0, 3);
  });

  return (
    <>
      {/* HERO */}
      <div className="hero">
        {loading ? (
          <>
            <div className="skeleton" style={{ borderRadius: 16, height: 500 }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[1, 2, 3, 4].map(i => <SkeletonCard key={i} />)}
            </div>
          </>
        ) : heroArticle ? (
          <>
            <div
              className="hero-main"
              onClick={() => heroArticle.slug && navigate(`/news/${heroArticle.slug}`)}
            >
              <img
                className="hero-img"
                src={heroArticle.imageUrl || FALLBACK_IMG}
                alt={heroArticle.title}
                loading="eager"
                onError={e => { e.target.src = FALLBACK_IMG; }}
              />
              <div className="hero-overlay" />
              <div className="hero-content">
                <span className="hero-cat">
                  {getCategoryName(heroArticle.category)}
                </span>

                <h1 className="hero-title">
                  {heroArticle.title}
                </h1>

                <p className="hero-desc">
                  {heroArticle.description}
                </p>

                <div className="hero-meta">
                  <span>🕐 {formatDate(heroArticle.createdAt)}</span>
                  <span className="hero-meta-dot" />
                  <span>أحدث الأخبار</span>
                </div>
              </div>
            </div>

            <div className="hero-sidebar">
              {heroSide.map(a => (
                <HeroSideCard
                  key={a.id}
                  article={a}
                  onNavigate={navigate}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="empty-state" style={{ gridColumn: '1/-1' }}>
            <div className="empty-state-icon">📰</div>
            <p>لا توجد أخبار متاحة حالياً</p>
          </div>
        )}
      </div>

      {/* CATEGORIES */}
      <div className="categories-area">
        {loading ? (
          CATEGORIES.slice(0, 2).map(cat => (
            <div key={cat.key}>
              <div className="cat-section-header" style={{ marginBottom: 20 }}>
                <div className="skeleton" style={{ height: 28, width: 150 }} />
              </div>

              <div className="cat-grid">
                {[1, 2, 3].map(i => <SkeletonCard key={i} />)}
              </div>
            </div>
          ))
        ) : (
          CATEGORIES.map(cat => {
            const catArticles = byCategory[cat.key];

            if (!catArticles || catArticles.length === 0) return null;

            return (
              <div key={cat.key}>
                <div className="cat-section-header">
                  <div className="cat-label">
                    <span className="cat-icon">
                      {CATEGORY_ICONS[cat.name] || "📰"}
                    </span>
                    {cat.name}
                  </div>

                  {/* ✅ FIX: Link بدل a */}
                  <Link to={cat.path} className="section-more">
                    عرض الكل →
                  </Link>

                </div>

                <div className="cat-grid">
                  {catArticles.map(a => (
                    <NewsCard
                      key={a.id}
                      article={a}
                      onNavigate={navigate}
                    />
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* TRENDING */}
      <aside className="trending-sidebar">
        <div className="trending-header">
          <span>🔥</span>
          الأكثر قراءة
        </div>

        <div className="trending-list">
          {trending.map((a, i) => (
            <div
              key={a.id}
              className="trending-item"
              onClick={() => navigate(`/news/${a.slug}`)}
            >
              <span className="trending-num">
                {String(i + 1).padStart(2, '0')}
              </span>

              <div className="trending-info">
                <div className="trending-title">{a.title}</div>
                <div className="trending-cat">
                  {getCategoryName(a.category)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* LATEST */}
      {!loading && articles.length > 0 && (
        <div className="section-wrap">
          <div className="section-header">
            <div className="section-title">
              <span className="section-title-bar" />
              آخر الأخبار
            </div>

            <a href="#" className="section-more">
              عرض الكل →
            </a>
          </div>

          <div className="news-grid">
            {articles.slice(0, visibleCount).map(a => (
              <NewsCard
                key={a.id}
                article={a}
                onNavigate={navigate}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}