import { useState, useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { MainContext } from "../../utils/context";
import RegisterForm from "../../components/registerandlogin/Register";
import LoginForm from "../../components/registerandlogin/Login";
import { TailSpin } from "react-loader-spinner";
import { motion } from "framer-motion";
import { signInWithGoogle } from "../../utils/firebasefunction";
function Authentication() {
  const [registerMode, setRegisterMode] = useState(true);
  const [pageLoading, setPageLoading] = useState(true);


// داخل الـ component:
async function handleGoogle() {
  const res = await signInWithGoogle();
  if (res.success) navigate("/");
}
  const { user, loading } = useContext(MainContext);
  const navigate = useNavigate();

  // Loader أول الصفحة
  useEffect(() => {
    const timer = setTimeout(() => {
      setPageLoading(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  // Redirect إذا المستخدم مسجل دخول
  useEffect(() => {
    if (!loading && user) {
      navigate("/", { replace: true });
    }
  }, [loading, user, navigate]);

  // Loader
  if (loading || pageLoading) {
    return (
      <div className="auth-loader">
        <TailSpin height="55" width="40" color="#ff0000" />
      </div>
    );
  }

  return (
    <>
      {/* Welcome Card */}
    

      <div className="auth-container" dir="rtl">
        {/* Auth Card */}
        <motion.div
          className="auth-card"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <div className="auth-header">
            <h2>{registerMode ? "إنشاء حساب" : "تسجيل الدخول"}</h2>
            <p>
              {registerMode
                ? "انضم إلينا اليوم! أنشئ حسابك للبدء."
                : "مرحباً بعودتك! الرجاء إدخال بياناتك."}
            </p>
          </div>

          {registerMode ? <RegisterForm /> : <LoginForm />}

          <p className="auth-switch">
            {registerMode ? (
              <>
                لديك حساب بالفعل؟{" "}
                <span onClick={() => setRegisterMode(false)}>
                  تسجيل الدخول
                </span>
              </>
            ) : (
              <>
                ليس لديك حساب؟{" "}
                <span onClick={() => setRegisterMode(true)}>
                  إنشاء حساب
                </span>
              </>
            )}
            
            <button className="google-btn" onClick={handleGoogle}>
  <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" />
  المتابعة باستخدام غوغل
</button>
          </p>
        </motion.div>
      </div>
    </>
  );
}

export default Authentication;