import React, { useState } from "react";
import { 
  auth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInAnonymously 
} from "../firebase";
import { LogIn, UserPlus, Sparkles, Shield, AlertCircle } from "lucide-react";

interface AuthModalProps {
  onSuccess: () => void;
  onSelectGuestMode?: () => void;
}

export default function AuthModal({ onSuccess, onSelectGuestMode }: AuthModalProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Vui lòng nhập đầy đủ email và mật khẩu.");
      return;
    }
    setError(null);
    setLoading(true);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
      onSuccess();
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/invalid-email") {
        setError("Email không đúng định dạng.");
      } else if (err.code === "auth/user-not-found" || err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
        setError("Email hoặc mật khẩu không khớp.");
      } else if (err.code === "auth/email-already-in-use") {
        setError("Email này đã được đăng ký tài khoản khác.");
      } else if (err.code === "auth/weak-password") {
        setError("Mật khẩu phải dài ít nhất 6 ký tự.");
      } else {
        setError("Đã xảy ra lỗi: " + (err.message || "Không rõ nguyên nhân"));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAnonymous = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInAnonymously(auth);
      onSuccess();
    } catch (err: any) {
      console.warn("Firebase Anonymous Sign-In failed or is disabled. Falling back to local Guest Mode.", err);
      if (onSelectGuestMode) {
        onSelectGuestMode();
      } else {
        setError("Không thể đăng nhập ẩn danh: " + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="auth-modal" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-100 transition-all duration-300 transform scale-100">
        
        {/* Header decoration */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-8 text-white relative">
          <div className="absolute top-4 right-4 bg-white/20 backdrop-blur-md rounded-full px-3 py-1 text-xs flex items-center gap-1">
            <Shield className="w-3.5 h-3.5" />
            <span>Xác thực an toàn</span>
          </div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-white/15 rounded-lg">
              <Sparkles className="w-6 h-6 text-yellow-300" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Smart Note AI</h1>
          </div>
          <p className="text-blue-100 text-sm">
            Ghi chú thông minh, ghi âm cuộc họp và tự động tóm tắt bằng Trí tuệ Nhân tạo.
          </p>
        </div>

        {/* Content body */}
        <div className="p-6">
          <div className="flex border-b border-slate-100 mb-6">
            <button
              id="tab-login"
              type="button"
              className={`flex-1 pb-3 text-sm font-semibold border-b-2 transition-all ${
                isLogin
                  ? "border-blue-600 text-blue-600 font-bold"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
              onClick={() => {
                setIsLogin(true);
                setError(null);
              }}
            >
              Đăng nhập
            </button>
            <button
              id="tab-register"
              type="button"
              className={`flex-1 pb-3 text-sm font-semibold border-b-2 transition-all ${
                !isLogin
                  ? "border-blue-600 text-blue-600 font-bold"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
              onClick={() => {
                setIsLogin(false);
                setError(null);
              }}
            >
              Đăng ký tài khoản
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div id="auth-error" className="flex gap-2 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100 items-start">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                Địa chỉ Email
              </label>
              <input
                id="auth-email-input"
                type="email"
                required
                placeholder="example@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-sm text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                Mật khẩu
              </label>
              <input
                id="auth-password-input"
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-sm text-slate-800"
              />
            </div>

            <button
              id="auth-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : isLogin ? (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Đăng nhập ngay</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Tạo tài khoản mới</span>
                </>
              )}
            </button>
          </form>

          <div className="relative my-6 text-center">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-100"></span>
            </div>
            <span className="relative bg-white px-3 text-xs text-slate-400 font-medium">Hoặc</span>
          </div>

          <button
            id="auth-anon-btn"
            type="button"
            onClick={handleAnonymous}
            disabled={loading}
            className="w-full py-2.5 px-4 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-all"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Trải nghiệm ngay không cần tài khoản</span>
              </>
            )}
          </button>

          <p className="text-center text-[11px] text-slate-400 mt-5 leading-relaxed">
            Bằng việc nhấn vào nút Đăng nhập hoặc Trải nghiệm ngay, bạn sẽ tự động đồng ý lưu trữ dữ liệu an toàn trên Firestore Cloud Database.
          </p>
        </div>
      </div>
    </div>
  );
}
