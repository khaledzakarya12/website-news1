import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

const scrollPositions = {};

export default function ScrollManager() {
  const location = useLocation();
  const prevPath = useRef(location.pathname);

  /* ───── عند تغيير الصفحة ───── */
  useEffect(() => {
    const currentPath = location.pathname;
    const prev = prevPath.current;

    // خزّن مكان الصفحة السابقة
    scrollPositions[prev] = window.scrollY;

    // إذا الصفحة موجودة مخزنة → رجّعها
    if (scrollPositions[currentPath] !== undefined) {
      window.scrollTo({
        top: scrollPositions[currentPath],
        behavior: "auto",
      });
    } else {
      // صفحة جديدة → للأعلى
      window.scrollTo({
        top: 0,
        behavior: "auto",
      });
    }

    prevPath.current = currentPath;
  }, [location.pathname]);

  return null;
}