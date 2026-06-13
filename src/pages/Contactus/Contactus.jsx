import React, { useState } from "react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../utils/firebaseconfig";

const SOCIAL_LINKS = [
  { icon: "𝕏", label: "تويتر", href: "#" },
  { icon: "f", label: "فيسبوك", href: "#" },
  { icon: "in", label: "لينكدإن", href: "#" },
  { icon: "▶", label: "يوتيوب", href: "#" },
];

const CONTACT_INFO = [
  {
    icon: "📍",
    title: "العنوان",
    lines: ["بيروت، لبنان", "منطقة الحمرا، شارع الحمراء"],
  },
  {
    icon: "📞",
    title: "الهاتف",
    lines: ["+961 1 234 567", "+961 70 987 654"],
  },
  {
    icon: "✉️",
    title: "البريد الإلكتروني",
    lines: ["info@mnleb.com", "news@mnleb.com"],
  },
  {
    icon: "🕐",
    title: "ساعات العمل",
    lines: ["الاثنين – الجمعة: 9ص – 6م", "السبت: 10ص – 3م"],
  },
];

export default function ContactUs() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = "الاسم مطلوب";
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "بريد إلكتروني غير صحيح";
    if (!form.subject.trim()) e.subject = "الموضوع مطلوب";
    if (!form.message.trim() || form.message.length < 10) e.message = "الرسالة قصيرة جداً";
    return e;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
    if (errors[name]) setErrors(er => ({ ...er, [name]: null }));
  }
async function handleSubmit(e) {
  e.preventDefault();

  const errs = validate();
  if (Object.keys(errs).length) {
    setErrors(errs);
    return;
  }

  setLoading(true);

  try {
    await addDoc(collection(db, "contactMessages"), {
      name: form.name,
      email: form.email,
      subject: form.subject,
      message: form.message,
      createdAt: serverTimestamp(),
      status: "new"
    });

    setSent(true);
  } catch (err) {
    console.error(err);
    alert("صار خطأ بالإرسال");
  } finally {
    setLoading(false);
  }
}
  return (
    <div className="contact-page">
      {/* PAGE HEADER */}
      <div className="contact-hero">
        <div className="contact-hero-inner">
          <span className="contact-hero-badge">تواصل معنا</span>
          <h1 className="contact-hero-title">نحن هنا للاستماع إليك</h1>
          <p className="contact-hero-sub">
            هل لديك خبر أو تحقيق؟ استفسار أو شكوى؟ فريقنا يرد خلال 24 ساعة.
          </p>
        </div>
        <div className="contact-hero-deco" aria-hidden="true">
          <span className="deco-circle deco-1" />
          <span className="deco-circle deco-2" />
          <span className="deco-circle deco-3" />
        </div>
      </div>

      {/* MAIN GRID */}
      <div className="contact-main">

        {/* INFO COLUMN */}
        <div className="contact-info-col">
          <h2 className="contact-info-heading">معلومات التواصل</h2>

          <div className="contact-info-cards">
            {CONTACT_INFO.map((item) => (
              <div className="contact-info-card" key={item.title}>
                <span className="contact-info-icon">{item.icon}</span>
                <div>
                  <div className="contact-info-label">{item.title}</div>
                  {item.lines.map(l => <div className="contact-info-val" key={l}>{l}</div>)}
                </div>
              </div>
            ))}
          </div>

          <div className="contact-social">
            <div className="contact-social-label">تابعنا على</div>
            <div className="contact-social-row">
              {SOCIAL_LINKS.map(s => (
                <a key={s.label} href={s.href} className="contact-social-btn" aria-label={s.label}>
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          <div className="contact-map-placeholder">
            <span className="contact-map-pin">📍</span>
            <span className="contact-map-text">بيروت، لبنان</span>
          </div>
        </div>

        {/* FORM COLUMN */}
        <div className="contact-form-col">
          {sent ? (
            <div className="contact-success">
              <div className="contact-success-icon">✅</div>
              <h3>تم الإرسال بنجاح!</h3>
              <p>شكراً لتواصلك معنا. سيرد فريقنا خلال 24 ساعة.</p>
              <button className="contact-reset-btn" onClick={() => { setSent(false); setForm({ name: "", email: "", subject: "", message: "" }); }}>
                إرسال رسالة أخرى
              </button>
            </div>
          ) : (
            <form className="contact-form" onSubmit={handleSubmit} noValidate>
              <h2 className="contact-form-title">أرسل رسالة</h2>

              <div className="form-row">
                <div className={`form-group ${errors.name ? "has-error" : ""}`}>
                  <label htmlFor="name">الاسم الكامل</label>
                  <input
                    id="name" name="name" type="text"
                    placeholder="مثال: أحمد الخوري"
                    value={form.name} onChange={handleChange}
                  />
                  {errors.name && <span className="form-error">{errors.name}</span>}
                </div>
                <div className={`form-group ${errors.email ? "has-error" : ""}`}>
                  <label htmlFor="email">البريد الإلكتروني</label>
                  <input
                    id="email" name="email" type="email"
                    placeholder="example@email.com"
                    value={form.email} onChange={handleChange}
                  />
                  {errors.email && <span className="form-error">{errors.email}</span>}
                </div>
              </div>

              <div className={`form-group ${errors.subject ? "has-error" : ""}`}>
                <label htmlFor="subject">الموضوع</label>
                <input
                  id="subject" name="subject" type="text"
                  placeholder="ما موضوع رسالتك؟"
                  value={form.subject} onChange={handleChange}
                />
                {errors.subject && <span className="form-error">{errors.subject}</span>}
              </div>

              <div className={`form-group ${errors.message ? "has-error" : ""}`}>
                <label htmlFor="message">الرسالة</label>
                <textarea
                  id="message" name="message" rows="6"
                  placeholder="اكتب رسالتك هنا..."
                  value={form.message} onChange={handleChange}
                />
                {errors.message && <span className="form-error">{errors.message}</span>}
              </div>

              <button className={`contact-submit-btn ${loading ? "loading" : ""}`} type="submit" disabled={loading}>
                {loading ? (
                  <span className="btn-spinner" />
                ) : (
                  <span>إرسال الرسالة ←</span>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}