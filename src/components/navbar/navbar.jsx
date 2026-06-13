import React, { useState, useEffect } from "react";
import { NavLink, Link } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, db } from "../../utils/firebaseconfig";
import { doc, getDoc, collection, query, where, orderBy, limit, getDocs } from "firebase/firestore";
import { useNavigate } from "react-router-dom";


/* ─────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────── */
const CATEGORY_ICONS = {
  'الرئيسية':    '🏠',
  'المحلية':     '📍',
  'العالمية':    '🌍',
  'الإقتصاد':    '📈',
  'الرياضة':     '⚽',
  'التكنولوجيا': '💻',
  'الصحة':       '❤️',
  'تواصل معنا':  '✉️',
  'لوحة التحكم': '⚙️',
};

const BASE_LINKS = [
  { name: 'الرئيسية',    to: '/' },
  { name: 'المحلية',     to: '/local' },
  { name: 'السياسة',     to: '/politics' },
  { name: 'العالمية',    to: '/world' },
  { name: 'الإقتصاد',    to: '/economy' },
  { name: 'الرياضة',     to: '/sports' },
  { name: 'التكنولوجيا', to: '/technology' },
  { name: 'الصحة',       to: '/health' },
  { name: 'تواصل معنا',  to: '/contact' },
  { name: 'عن الموقع',     to: '/about' },
  { name: 'سياسة الخصوصية', to: '/privacy' }
];

/* ─────────────────────────────────────────────
   COMPONENT
───────────────────────────────────────────── */
function NavbarPremium() {
  const [mobileOpen,    setMobileOpen]    = useState(false);
  const [scrolled,      setScrolled]      = useState(false);
  const [currentUser,   setCurrentUser]   = useState(null);
  const [isAdmin,       setIsAdmin]       = useState(false);
 const [breakingItems, setBreakingItems] = useState([]);
const navigate = useNavigate();
  

  /* scroll effect */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* fetch breaking news from Firebase */
  useEffect(() => {
  const fetchBreaking = async () => {
    try {
      const q = query(
        collection(db, "news"),
        orderBy("createdAt", "desc"),
        limit(4)
      );

      const snap = await getDocs(q);

      const items = snap.docs.map((d) => ({
  id: d.id,
  slug: d.data().slug,
  title: d.data().title || d.data().text || ""
}));
      setBreakingItems([...items, ...items]);;
    } catch (err) {
      console.error("Breaking news fetch error:", err);
      setBreakingItems([]);
    }
  };

  fetchBreaking();
}, []);

  /* auth listener */
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const snap = await getDoc(doc(db, 'users', user.uid));
        setIsAdmin(snap.exists() && snap.data().role === 'admin');
      } else {
        setIsAdmin(false);
      }
    });
    return () => unsub();
  }, []);

  /* lock body scroll when drawer open */
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  /* close on Escape */
  useEffect(() => {
    if (!mobileOpen) return;
    const fn = (e) => { if (e.key === 'Escape') setMobileOpen(false); };
    document.addEventListener('keydown', fn);
    return () => document.removeEventListener('keydown', fn);
  }, [mobileOpen]);

  /* close when viewport goes desktop */
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 861px)');
    const fn  = (e) => { if (e.matches) setMobileOpen(false); };
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);

  const closeMenu = () => setMobileOpen(false);
  const logout    = async () => { await signOut(auth); closeMenu(); };

  const links = isAdmin
    ? [...BASE_LINKS, { name: 'لوحة التحكم', to: '/dashboard', admin: true }]
    : BASE_LINKS;

  /* duplicate items so ticker loops seamlessly */
 const tickerItems =
  breakingItems.length > 0
    ? [...breakingItems, ...breakingItems]
    : [];

  /* ── RENDER ── */
  return (
    <>
      {/* BREAKING BAR — only render when we have data */}
    {breakingItems.length > 0 && (
  <div className="np-breaking">
    <div className="np-breaking-label">⚡ عاجل</div>

    <div className="np-ticker-wrap">
      <div className="np-ticker-inner">
        {breakingItems.map((item, i) => (
          <span
            key={i}
            onClick={() => navigate(`/news/${item.slug}`)}
            style={{ cursor: "pointer" }}
          >
            {item.title}
          </span>
        ))}
      </div>
    </div>
  </div>
)}

      {/* NAVBAR */}
      <nav className={`np-nav${scrolled ? ' scrolled' : ''}`} dir="rtl">
        <div className="np-inner">

          {/* Logo */}
          <Link to="/" className="np-logo">
            <div className="np-logo-icon">Mn<br />Leb</div>
            <div className="np-logo-text">من<span>لبنان</span></div>
          </Link>

          {/* Desktop links */}
          <div className="np-links">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) => isActive ? 'active' : ''}
              >
                {link.name}
                {link.admin && <span className="np-admin-badge">ADMIN</span>}
              </NavLink>
            ))}
          </div>

          {/* Admin tag */}
          {isAdmin && (
            <div className="np-admin-section">
              <span>🔧 Admin Panel</span>
            </div>
          )}

          {/* Desktop actions */}
          <div className="np-actions">
            {currentUser ? (
              <div className="np-user-box">
                <span>👤 {currentUser.displayName || 'مستخدم'}</span>
                <button onClick={logout}>خروج</button>
              </div>
            ) : (
              <Link to="/authentication" className="np-auth-btn desktop-only">
                الحساب
              </Link>
            )}

            {/* Hamburger */}
            <button
              className={`np-hamburger${mobileOpen ? ' open' : ''}`}
              onClick={() => setMobileOpen((p) => !p)}
              aria-label={mobileOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              aria-expanded={mobileOpen}
            >
              <span /><span /><span />
            </button>
          </div>
        </div>
      </nav>

      {/* MOBILE OVERLAY */}
      {mobileOpen && (
        <div className="np-mobile-overlay" onClick={closeMenu} aria-hidden="true" />
      )}

      {/* MOBILE DRAWER */}
      <div className={`np-mobile-drawer${mobileOpen ? ' open' : ''}`} dir="rtl">
        <div className="np-drawer-header">
          <Link to="/" className="np-logo" onClick={closeMenu}>
            <div className="np-logo-icon" style={{ width: 34, height: 34, fontSize: 11 }}>Mn<br />Leb</div>
            <div className="np-logo-text" style={{ fontSize: 18 }}>من<span>لبنان</span></div>
          </Link>
          <button className="np-drawer-close" onClick={closeMenu} aria-label="إغلاق">✕</button>
        </div>

        <div className="np-drawer-links">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              onClick={closeMenu}
              className={({ isActive }) => isActive ? 'active' : ''}
            >
              <span>{CATEGORY_ICONS[link.name] || '📰'}</span>
              {link.name}
              {link.admin && <span className="np-admin-badge">ADMIN</span>}
            </NavLink>
          ))}
        </div>

        <div className="np-drawer-footer">
          {currentUser ? (
            <div className="np-drawer-user">
              <span>👋 {currentUser.displayName || 'مستخدم'}</span>
              <button className="np-drawer-logout" onClick={logout}>
                تسجيل الخروج
              </button>
            </div>
          ) : (
            <Link to="/authentication" className="np-drawer-auth-btn" onClick={closeMenu}>
              تسجيل الدخول / إنشاء حساب
            </Link>
          )}
        </div>
      </div>
    </>
  );
}

export default NavbarPremium;