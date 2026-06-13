

const STATS = [
  { num: "١٢+", label: "سنة خبرة" },
  { num: "٥٠٠ك", label: "قارئ يومي" },
  { num: "٢٤/٧", label: "تغطية مستمرة" },
  { num: "٣٠+", label: "صحفي متخصص" },
];

const TEAM = [
  { name: "كريم الحسن", role: "رئيس التحرير", initial: "ك" },
  { name: "سارة نصر", role: "محررة السياسة", initial: "س" },
  { name: "طارق عيد", role: "مراسل دولي", initial: "ط" },
];

const VALUES = [
  { icon: "🎯", title: "الدقة والمصداقية", desc: "نتحقق من كل خبر قبل نشره من مصادر متعددة موثوقة." },
  { icon: "⚡", title: "السرعة في النقل", desc: "نوصل الخبر إليك في اللحظة التي يحدث فيها دون تأخير." },
  { icon: "🔍", title: "الشفافية", desc: "نلتزم بالإفصاح عن مصادرنا وتصحيح الأخطاء علناً." },
  { icon: "🤝", title: "الاستقلالية", desc: "لا نخضع لأي ضغط سياسي أو تجاري يؤثر على مسيرتنا." },
];

export default function AboutPage() {
  return (
    <div className="ap-wrapper">
      {/* Hero */}
      <div className="ap-hero">
        <div className="ap-badge">🗞 Lebanon News</div>
        <h1>نحن <span>صوت لبنان</span> الإخباري</h1>
        <p>
          منصة إخبارية رائدة تغطي آخر الأخبار المحلية والعالمية بسرعة ومصداقية،
          ملتزمون بالحقيقة وخدمة المواطن اللبناني.
        </p>
      </div>

      <div className="ap-content">
        {/* Stats */}
        <div className="ap-stats">
          {STATS.map((s) => (
            <div className="ap-stat-card" key={s.label}>
              <span className="ap-stat-num">{s.num}</span>
              <span className="ap-stat-label">{s.label}</span>
            </div>
          ))}
        </div>

        {/* Mission */}
        <div className="ap-section">
          <div className="ap-section-title">رسالتنا</div>
          <p className="ap-text">
            تأسست Lebanon News عام 2012 بهدف تقديم صحافة موثوقة وشفافة للمواطن اللبناني.
            نؤمن بأن الإعلام الحر ركيزة أساسية للمجتمع الديمقراطي، ونسعى دائماً إلى
            تقديم الخبر بدقة وموضوعية بعيداً عن التحيز والمصالح الخاصة.
          </p>
        </div>

        {/* Team */}
        <div className="ap-section">
          <div className="ap-section-title">فريق التحرير</div>
          <div className="ap-team">
            {TEAM.map((m) => (
              <div className="ap-team-card" key={m.name}>
                <div className="ap-avatar">{m.initial}</div>
                <div className="ap-team-name">{m.name}</div>
                <div className="ap-team-role">{m.role}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Values */}
        <div className="ap-section">
          <div className="ap-section-title">قيمنا</div>
          <div className="ap-values">
            {VALUES.map((v) => (
              <div className="ap-val-item" key={v.title}>
                <div className="ap-val-icon">{v.icon}</div>
                <div>
                  <div className="ap-val-title">{v.title}</div>
                  <div className="ap-val-desc">{v.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="ap-cta">
          <h3>تواصل معنا</h3>
          <p>هل لديك خبر أو استفسار؟ فريقنا دائماً على أتم الاستعداد.</p>
          <a href="/contact" className="ap-cta-btn">راسلنا الآن</a>
        </div>
      </div>
    </div>
  );
}