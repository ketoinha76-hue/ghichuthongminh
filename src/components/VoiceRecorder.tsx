import React, { useState, useEffect, useRef } from "react";
import { 
  Mic, Square, Volume2, Sparkles, RefreshCw, AlertCircle, Play, Pause,
  Check, Copy, Download, ClipboardList, Trash2, Globe
} from "lucide-react";

interface VoiceRecorderProps {
  onTranscriptReady: (transcript: string) => void;
  onAppendToNote: (text: string, isStream?: boolean) => void;
  activeNoteTitle: string;
}

export default function VoiceRecorder({
  onTranscriptReady,
  onAppendToNote,
  activeNoteTitle
 }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const isRecordingRef = useRef(false);
  const recognitionRef = useRef<any>(null);
  const [language, setLanguage] = useState("vi-VN");
  const handleLanguageChange = (newLang: string) => {
    if (newLang === language) return;
    
    const wasRecording = isRecordingRef.current;
    if (wasRecording) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
    }
    
    setLanguage(newLang);
    setStatusMessage(`Đang cấu hình: ${
      newLang === "vi-VN" ? "Tiếng Việt" : 
      newLang === "en-US" ? "Tiếng Anh" : 
      newLang === "ja-JP" ? "Tiếng Nhật" : "Tự động nhận diện"
    }`);

    if (wasRecording) {
      setTimeout(() => {
        if (recognitionRef.current) {
          try {
            recognitionRef.current.start();
          } catch (e) {
            console.error(e);
          }
        }
      }, 300);
    }
  };
  const [interimTranscript, setInterimTranscript] = useState("");
  const [finalTranscript, setFinalTranscript] = useState("");
  const [statusMessage, setStatusMessage] = useState("Sẵn sàng ghi âm");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Audio visualization simulation
  const [audioBars, setAudioBars] = useState<number[]>(Array(15).fill(4));
  const animationRef = useRef<number | null>(null);

  const [isAutoAppend, setIsAutoAppend] = useState(true);
  const isAutoAppendRef = useRef(true);
  const onAppendToNoteRef = useRef(onAppendToNote);

  useEffect(() => {
    isAutoAppendRef.current = isAutoAppend;
  }, [isAutoAppend]);

  useEffect(() => {
    onAppendToNoteRef.current = onAppendToNote;
  }, [onAppendToNote]);

  // Keep isRecordingRef in sync with state
  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  // Sync default speech language from localStorage and listen to SettingsModal updates
  useEffect(() => {
    const savedLang = localStorage.getItem("speech_default_lang") || "vi-VN";
    // Avoid infinite loops by checking difference
    if (savedLang !== language) {
      setLanguage(savedLang);
    }

    const handleSettingsUpdated = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail && customEvent.detail.defaultLang) {
        handleLanguageChange(customEvent.detail.defaultLang);
      }
    };

    window.addEventListener("settings-updated", handleSettingsUpdated);
    return () => {
      window.removeEventListener("settings-updated", handleSettingsUpdated);
    };
  }, [language]);

  // Initialize Speech Recognition on Mount and Language change
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setErrorMsg("Trình duyệt này không hỗ trợ Web Speech API. Hãy sử dụng Google Chrome hoặc Edge.");
      setStatusMessage("Không hỗ trợ thiết bị");
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    
    if (language === "auto") {
      rec.lang = ""; // Để trống để Chrome tự động nhận diện ngôn ngữ tốt nhất dựa trên ngữ âm và hệ thống
    } else {
      rec.lang = language;
    }

    rec.onstart = () => {
      setIsRecording(true);
      setStatusMessage("Đang nghe giọng nói của bạn...");
      setErrorMsg(null);
      startWaveAnimation();
    };

    rec.onresult = (event: any) => {
      let interim = "";
      let final = "";

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript + " ";
        } else {
          interim += event.results[i][0].transcript;
        }
      }

      if (final) {
        setFinalTranscript((prev) => prev + final);
        if (isAutoAppendRef.current) {
          onAppendToNoteRef.current(final.trim(), true);
        }
      }
      setInterimTranscript(interim);
    };

    rec.onerror = (event: any) => {
      console.error("Speech Recognition Error:", event.error);
      if (event.error === "not-allowed") {
        setErrorMsg("Không có quyền truy cập microphone. Hãy cho phép sử dụng mic.");
      } else {
        setErrorMsg(`Lỗi ghi âm: ${event.error}`);
      }
      setIsRecording(false);
      stopWaveAnimation();
      setStatusMessage("Đã xảy ra lỗi.");
    };

    rec.onend = () => {
      // If still recording state, restart to handle automatic silence cutoff of Web Speech API
      if (isRecordingRef.current) {
        try {
          rec.start();
        } catch (e) {
          console.error("Failed to restart speech recognition:", e);
        }
      }
    };

    recognitionRef.current = rec;

    return () => {
      rec.onstart = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch (e) {}
    };
  }, [language]);

  const startRecordingSession = () => {
    if (!recognitionRef.current) return;
    setFinalTranscript("");
    setInterimTranscript("");
    setErrorMsg(null);
    try {
      recognitionRef.current.start();
    } catch (e) {
      console.error(e);
      setErrorMsg("Không thể kích hoạt microphone.");
    }
  };

  const stopRecordingSession = () => {
    setIsRecording(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
    stopWaveAnimation();
    setStatusMessage("Đã lưu đoạn hội thoại thô.");
  };

  // Wave Visualizer Animation
  const startWaveAnimation = () => {
    const animate = () => {
      setAudioBars(
        Array(18)
          .fill(0)
          .map(() => Math.floor(Math.random() * 28) + 6)
      );
      animationRef.current = requestAnimationFrame(animate);
    };
    animate();
  };

  const stopWaveAnimation = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    setAudioBars(Array(18).fill(4));
  };

  // Copy transcript to clipboard
  const handleCopy = () => {
    const fullText = finalTranscript + interimTranscript;
    if (!fullText) return;
    navigator.clipboard.writeText(fullText);
    alert("Đã sao chép văn bản cuộc họp!");
  };

  const handleAppend = () => {
    const fullText = (finalTranscript + interimTranscript).trim();
    if (!fullText) return;
    onAppendToNote(fullText);
    setFinalTranscript("");
    setInterimTranscript("");
    setStatusMessage("Đã chèn nội dung vào ghi chú!");
  };

  const handleClear = () => {
    setFinalTranscript("");
    setInterimTranscript("");
    setStatusMessage("Đã xóa văn bản.");
  };

  return (
    <div className="bg-slate-900 text-white rounded-2xl p-3 md:p-4 shadow-xl border border-slate-800 flex flex-col gap-2.5 md:gap-4 relative overflow-hidden">
      
      {/* Absolute overlay pattern */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl -z-10"></div>
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl -z-10"></div>

      {/* Header */}
      <div className="flex items-center justify-between gap-1.5 border-b border-slate-800 pb-2 md:pb-3">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={isRecording ? stopRecordingSession : startRecordingSession}
            className={`p-2 rounded-xl transition-all shrink-0 cursor-pointer active:scale-95 ${
              isRecording 
                ? "bg-rose-600 text-white animate-pulse shadow-lg shadow-rose-950/50" 
                : "bg-rose-500/20 text-rose-400 hover:bg-rose-500/30"
            }`}
            title={isRecording ? "Bấm để dừng ghi âm" : "Bấm để bắt đầu ghi âm"}
          >
            <Mic className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-xs tracking-tight text-white truncate">Ghi âm cuộc họp</h3>
            <p className="text-[10px] text-slate-400 truncate">Chuyển giọng nói sang văn bản</p>
          </div>
        </div>

        {/* Language selector */}
        <div className="flex items-center gap-1 bg-slate-800 px-2 py-1 rounded-lg border border-slate-750 text-[11px] shrink-0">
          <Globe className="w-3.5 h-3.5 text-slate-400" />
          <select
            id="lang-select"
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className="bg-transparent border-none focus:outline-none focus:ring-0 text-slate-300 font-medium cursor-pointer py-0 pl-0.5 pr-4 text-[10px]"
          >
            <option value="vi-VN" className="bg-slate-900 text-white">Tiếng Việt</option>
            <option value="en-US" className="bg-slate-900 text-white">English</option>
            <option value="ja-JP" className="bg-slate-900 text-white">日本語</option>
            <option value="zh-CN" className="bg-slate-900 text-white">中文 (Trung)</option>
            <option value="auto" className="bg-slate-900 text-white">Tự động</option>
          </select>
        </div>
      </div>

      {/* Quick Language Switcher */}
      <div className="flex flex-col gap-1.5 px-1">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Chuyển nhanh ngôn ngữ thu âm:</span>
        </div>
        <div className="grid grid-cols-5 gap-0.5 bg-slate-950/55 p-0.5 rounded-xl border border-slate-800/60">
          <button
            type="button"
            onClick={() => handleLanguageChange("vi-VN")}
            className={`py-1 rounded-lg text-[9px] font-semibold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 ${
              language === "vi-VN"
                ? "bg-rose-500/20 text-rose-400 border border-rose-500/40 font-bold shadow-sm shadow-rose-950/30"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-850 border border-transparent"
            }`}
          >
            <span>🇻🇳</span>
            <span className="text-[8px]">Việt</span>
          </button>
          <button
            type="button"
            onClick={() => handleLanguageChange("en-US")}
            className={`py-1 rounded-lg text-[9px] font-semibold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 ${
              language === "en-US"
                ? "bg-rose-500/20 text-rose-400 border border-rose-500/40 font-bold shadow-sm shadow-rose-950/30"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-850 border border-transparent"
            }`}
          >
            <span>🇺🇸</span>
            <span className="text-[8px]">Anh</span>
          </button>
          <button
            type="button"
            onClick={() => handleLanguageChange("ja-JP")}
            className={`py-1 rounded-lg text-[9px] font-semibold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 ${
              language === "ja-JP"
                ? "bg-rose-500/20 text-rose-400 border border-rose-500/40 font-bold shadow-sm shadow-rose-950/30"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-850 border border-transparent"
            }`}
          >
            <span>🇯🇵</span>
            <span className="text-[8px]">Nhật</span>
          </button>
          <button
            type="button"
            onClick={() => handleLanguageChange("zh-CN")}
            className={`py-1 rounded-lg text-[9px] font-semibold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 ${
              language === "zh-CN"
                ? "bg-rose-500/20 text-rose-400 border border-rose-500/40 font-bold shadow-sm shadow-rose-950/30"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-850 border border-transparent"
            }`}
          >
            <span>🇨🇳</span>
            <span className="text-[8px]">Trung</span>
          </button>
          <button
            type="button"
            onClick={() => handleLanguageChange("auto")}
            className={`py-1 rounded-lg text-[9px] font-semibold transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 ${
              language === "auto"
                ? "bg-rose-500/20 text-rose-400 border border-rose-500/40 font-bold shadow-sm shadow-rose-950/30"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-850 border border-transparent"
            }`}
            title="Tự động nhận dạng thông qua bộ ngôn ngữ trình duyệt"
          >
            <span>🌐</span>
            <span className="text-[8px]">Tự động</span>
          </button>
        </div>
      </div>

      {/* Auto-insert Live Stream Toggle */}
      <div className="flex items-center justify-between px-2 py-2 bg-slate-950/40 rounded-xl border border-slate-800/50 text-[11px] h-9">
        <div className="flex items-center gap-1.5 text-slate-300">
          <span className="relative flex h-2 w-2">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isAutoAppend ? "bg-emerald-400" : "bg-slate-500"}`}></span>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${isAutoAppend ? "bg-emerald-500" : "bg-slate-600"}`}></span>
          </span>
          <span className="font-semibold text-slate-300">Tự động chèn chữ khi nói</span>
        </div>
        <label className="relative inline-flex items-center cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isAutoAppend}
            onChange={(e) => setIsAutoAppend(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-8 h-4.5 bg-slate-850 rounded-full peer peer-checked:after:translate-x-3.5 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-emerald-500/20 peer-checked:after:bg-emerald-400 border border-slate-700"></div>
        </label>
      </div>

      {/* Visual audio bars */}
      <div className="bg-slate-950 rounded-xl p-2.5 md:p-4 border border-slate-800/80 flex flex-col items-center justify-center min-h-[55px] md:min-h-[90px]">
        {isRecording ? (
          <div className="flex items-end gap-[3px] h-6 md:h-10 px-4">
            {audioBars.map((h, i) => (
              <span
                key={i}
                style={{ height: `${h * 0.6}px` }}
                className="w-[3px] bg-gradient-to-t from-blue-500 via-indigo-400 to-rose-400 rounded-full transition-all duration-75"
              />
            ))}
          </div>
        ) : (
          <p className="text-[10px] md:text-xs text-slate-500 italic text-center font-medium">Bấm Bắt đầu ghi âm để ghi nhận nội dung cuộc họp</p>
        )}
        <span className="text-[9px] md:text-[10px] text-slate-400 font-bold tracking-wider uppercase mt-1 md:mt-2">{statusMessage}</span>
      </div>

      {/* Control buttons */}
      <div className="flex justify-center gap-4">
        {!isRecording ? (
          <button
            id="start-rec-btn"
            type="button"
            onClick={startRecordingSession}
            className="px-4 md:px-5 py-2 md:py-2.5 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-rose-900/30 transition-all"
          >
            <Mic className="w-4 h-4" />
            <span>Bắt đầu ghi âm</span>
          </button>
        ) : (
          <button
            id="stop-rec-btn"
            type="button"
            onClick={stopRecordingSession}
            className="px-4 md:px-5 py-2 md:py-2.5 bg-slate-100 hover:bg-white text-slate-950 active:scale-95 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-black/20 transition-all animate-pulse"
          >
            <Square className="w-4 h-4 text-slate-900 fill-slate-900" />
            <span>Kết thúc ghi âm</span>
          </button>
        )}
      </div>

      {/* Error display */}
      {errorMsg && (
        <div id="rec-error" className="flex gap-2 p-2.5 bg-red-950/40 text-red-300 text-[11px] rounded-xl border border-red-900/50">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Result transcription area */}
      <div className="flex flex-col gap-1.5 md:gap-2 bg-slate-950 rounded-xl p-2.5 md:p-4 border border-slate-800/80">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[9px] md:text-[10px] uppercase font-bold text-slate-400 tracking-wider">Văn bản thô đã nhận diện:</span>
          <div className="flex items-center gap-1">
            {(finalTranscript || interimTranscript) && (
              <>
                <button
                  id="btn-copy-transcript"
                  type="button"
                  onClick={handleCopy}
                  className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded transition-all"
                  title="Sao chép"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  id="btn-clear-transcript"
                  type="button"
                  onClick={handleClear}
                  className="p-1 hover:bg-slate-800 text-slate-400 hover:text-red-400 rounded transition-all"
                  title="Xóa"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="max-h-20 md:max-h-36 overflow-y-auto text-xs leading-relaxed text-slate-300 min-h-[40px] md:min-h-[60px] select-text">
          {finalTranscript ? (
            <span>{finalTranscript}</span>
          ) : null}
          {interimTranscript ? (
            <span className="text-slate-500 italic">{interimTranscript}</span>
          ) : null}
          {!finalTranscript && !interimTranscript && (
            <span className="text-slate-600 italic text-[11px] md:text-xs">Văn bản chuyển đổi sẽ xuất hiện tại đây...</span>
          )}
        </div>

        {/* Insert and analyze actions for transcript */}
        {(finalTranscript || interimTranscript) && (
          <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between gap-3">
            <button
              id="append-to-editor-btn"
              type="button"
              onClick={handleAppend}
              className="flex-1 py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Chèn vào ghi chú</span>
            </button>
            <button
              id="analyze-recording-btn"
              type="button"
              onClick={() => onTranscriptReady((finalTranscript + interimTranscript).trim())}
              className="flex-1 py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-indigo-400 hover:text-indigo-300 border border-slate-700 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Phân tích AI cuộc họp</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
