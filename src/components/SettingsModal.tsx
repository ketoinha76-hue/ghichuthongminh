import React, { useState, useEffect } from "react";
import { X, Key, Eye, EyeOff, Save, Check, Settings, Globe, Sparkles, Cpu, AlertCircle } from "lucide-react";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveSettings: (apiKey: string, defaultLang: string) => void;
}

export default function SettingsModal({ isOpen, onClose, onSaveSettings }: SettingsModalProps) {
  const [apiKey, setApiKey] = useState("");
  const [defaultLang, setDefaultLang] = useState("vi-VN");
  const [showKey, setShowKey] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [testStatus, setTestStatus] = useState<"idle" | "testing" | "success" | "error">("idle");
  const [testMessage, setTestMessage] = useState("");

  useEffect(() => {
    if (isOpen) {
      const savedKey = localStorage.getItem("gemini_api_key") || "";
      const savedLang = localStorage.getItem("speech_default_lang") || "vi-VN";
      setApiKey(savedKey);
      setDefaultLang(savedLang);
      setIsSaved(false);
      setTestStatus("idle");
      setTestMessage("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem("gemini_api_key", apiKey.trim());
    localStorage.setItem("speech_default_lang", defaultLang);
    onSaveSettings(apiKey.trim(), defaultLang);
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 1200);
  };

  const handleTestKey = async () => {
    if (!apiKey.trim()) {
      setTestStatus("error");
      setTestMessage("Vui lòng nhập API Key trước khi kiểm tra.");
      return;
    }

    setTestStatus("testing");
    setTestMessage("Đang kiểm tra kết nối tới Gemini API...");

    try {
      // We send a tiny request to check if the custom key works
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          transcript: "Xin chào",
          customApiKey: apiKey.trim(),
        }),
      });

      if (response.ok) {
        setTestStatus("success");
        setTestMessage("Kết nối thành công! API Key hoạt động chính xác.");
      } else {
        const data = await response.json().catch(() => ({}));
        setTestStatus("error");
        setTestMessage(data.error || "Không thể xác thực API Key này. Vui lòng kiểm tra lại.");
      }
    } catch (err: any) {
      setTestStatus("error");
      setTestMessage(err.message || "Không thể kết nối đến máy chủ.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4 transition-all animate-fadeIn">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden text-slate-100 flex flex-col relative">
        {/* Glow Effects */}
        <div className="absolute -top-16 -right-16 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -z-10"></div>
        <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-rose-500/10 rounded-full blur-3xl -z-10"></div>

        {/* Header */}
        <div className="border-b border-slate-800 px-6 py-4.5 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl">
              <Settings className="w-5 h-5 animate-spin-slow" />
            </div>
            <div>
              <h2 className="font-bold text-base tracking-tight text-white">Cài đặt ứng dụng</h2>
              <p className="text-xs text-slate-400">Tùy biến tài nguyên AI & ngôn ngữ đàm thoại</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-slate-100 border border-transparent hover:border-slate-700 transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSave} className="p-6 flex flex-col gap-5">
          {/* Section 1: API GEMINI KEY */}
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-300 uppercase tracking-wider">
              <Key className="w-4 h-4 text-indigo-400" />
              <span>Gemini API Key của bạn</span>
            </label>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Bạn có thể nhập API Key cá nhân để không bị giới hạn lưu lượng phân tích cuộc họp. 
              Nếu để trống, ứng dụng sẽ tự động sử dụng máy chủ chung được cấu hình sẵn.
            </p>
            
            <div className="relative mt-1">
              <input
                type={showKey ? "text" : "password"}
                placeholder={apiKey ? "••••••••••••••••••••••••••••••••" : "Nhập AI Studio API Key (AIzaSy...)"}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full bg-slate-950/60 border border-slate-800 hover:border-slate-700 focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/30 rounded-xl py-2.5 pl-3.5 pr-12 text-sm text-indigo-200 placeholder-slate-600 focus:outline-none transition-all font-mono"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-300 transition-all cursor-pointer"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* API Key Status Indicator */}
            <div className="flex items-center justify-between mt-1 px-1">
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${apiKey.trim() ? "bg-emerald-500" : "bg-indigo-500"}`}></span>
                <span className="text-[11px] text-slate-400">
                  {apiKey.trim() ? "Đang sử dụng API Key Cá Nhân" : "Đang sử dụng API Key Hệ Thống (Mặc định)"}
                </span>
              </div>
              
              {apiKey.trim() && (
                <button
                  type="button"
                  onClick={handleTestKey}
                  disabled={testStatus === "testing"}
                  className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 transition-all hover:underline cursor-pointer"
                >
                  {testStatus === "testing" ? "Đang kiểm tra..." : "Kiểm tra API Key"}
                </button>
              )}
            </div>

            {/* Test result banner */}
            {testStatus !== "idle" && (
              <div className={`p-3 rounded-xl border mt-2 flex items-start gap-2.5 text-[11px] leading-relaxed ${
                testStatus === "testing" ? "bg-slate-950/40 border-slate-800 text-slate-300" :
                testStatus === "success" ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" :
                "bg-rose-500/10 border-rose-500/30 text-rose-400"
              }`}>
                {testStatus === "success" ? (
                  <Check className="w-4 h-4 shrink-0" />
                ) : testStatus === "error" ? (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <Cpu className="w-4 h-4 shrink-0 animate-spin" />
                )}
                <span>{testMessage}</span>
              </div>
            )}
          </div>

          {/* Section 2: DEFAULT RECORDING LANGUAGE */}
          <div className="flex flex-col gap-2 border-t border-slate-800/80 pt-4">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-300 uppercase tracking-wider">
              <Globe className="w-4 h-4 text-emerald-400" />
              <span>Ngôn ngữ mặc định khi mở ghi âm</span>
            </label>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Cấu hình ngôn ngữ gốc mặc định được chọn mỗi khi bạn khởi động tính năng thu âm.
            </p>

            <select
              value={defaultLang}
              onChange={(e) => setDefaultLang(e.target.value)}
              className="w-full bg-slate-950/60 border border-slate-800 hover:border-slate-700 focus:border-emerald-500/80 focus:ring-1 focus:ring-emerald-500/30 rounded-xl py-2.5 px-3.5 text-sm text-slate-300 focus:outline-none transition-all cursor-pointer"
            >
              <option value="vi-VN">Tiếng Việt (Vietnamese)</option>
              <option value="en-US">Tiếng Anh (English)</option>
              <option value="ja-JP">Tiếng Nhật (Japanese)</option>
              <option value="zh-CN">Tiếng Trung (Chinese - Mandarin)</option>
              <option value="auto">Tự động nhận diện (Browser Auto-detect)</option>
            </select>
          </div>

          {/* Footer Action buttons */}
          <div className="flex gap-2.5 justify-end border-t border-slate-800/80 pt-5 mt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-850 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-xl text-xs font-semibold border border-transparent hover:border-slate-700 transition-all cursor-pointer active:scale-95"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isSaved}
              className={`px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-lg active:scale-95 cursor-pointer ${
                isSaved 
                  ? "bg-emerald-500 text-white shadow-emerald-950/30" 
                  : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-950/30"
              }`}
            >
              {isSaved ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Đã lưu thành công!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Lưu cấu hình</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
