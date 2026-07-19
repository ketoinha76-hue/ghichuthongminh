import React, { useState } from "react";
import { AIAnalysisResult } from "../types";
import { 
  X, Sparkles, CheckSquare, ListTodo, Award, FileText, ClipboardList,
  Copy, Save, Check, RefreshCw, AlertCircle, ArrowDownToLine
} from "lucide-react";

interface AIAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: AIAnalysisResult | null;
  loading: boolean;
  error: string | null;
  onInsert: (markdown: string) => void;
  onSaveAsNew: (markdown: string, title: string) => void;
}

export default function AIAnalysisModal({
  isOpen,
  onClose,
  result,
  loading,
  error,
  onInsert,
  onSaveAsNew
}: AIAnalysisModalProps) {
  const [activeTab, setActiveTab] = useState<"structured" | "markdown">("structured");
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopyMarkdown = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.rawMarkdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div id="ai-analysis-modal" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-100 flex flex-col max-h-[90vh] overflow-hidden">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-blue-600 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-yellow-300 animate-pulse" />
            <div>
              <h2 className="font-bold text-base tracking-tight">Biên Bản Thư Ký Cuộc Họp AI</h2>
              <p className="text-xs text-indigo-100">Báo cáo phân tích thông minh từ Gemini AI</p>
            </div>
          </div>
          <button
            id="close-ai-modal"
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content body */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div id="ai-loading-state" className="py-20 flex flex-col items-center justify-center text-center">
              <div className="relative w-16 h-16 mb-6">
                <div className="absolute inset-0 border-4 border-indigo-200 rounded-full animate-pulse"></div>
                <div className="absolute inset-0 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-indigo-600 animate-bounce" />
              </div>
              <h3 className="font-bold text-slate-800 text-lg mb-2">Đang xử lý nội dung bằng AI...</h3>
              <p className="text-sm text-slate-500 max-w-md leading-relaxed">
                Gemini đang lọc hội thoại thô, lập tóm tắt ý chính, thống nhất các quyết định thảo luận và lên danh sách phân công công việc chi tiết. Vui lòng đợi trong giây lát.
              </p>
            </div>
          ) : error ? (
            <div id="ai-error-state" className="py-12 flex flex-col items-center justify-center text-center max-w-md mx-auto">
              <div className="p-3 bg-red-50 text-red-600 rounded-2xl mb-4 border border-red-100">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h3 className="font-bold text-slate-800 text-base mb-1">Xảy ra lỗi phân tích</h3>
              <p className="text-sm text-slate-500 mb-6 leading-relaxed">{error}</p>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-all"
              >
                Đóng và Thử lại
              </button>
            </div>
          ) : result ? (
            <div className="space-y-6">
              
              {/* Tab Selector */}
              <div className="flex border-b border-slate-100 pb-px">
                <button
                  id="tab-structured-view"
                  type="button"
                  onClick={() => setActiveTab("structured")}
                  className={`pb-3 text-xs font-bold border-b-2 px-4 transition-all flex items-center gap-1.5 ${
                    activeTab === "structured"
                      ? "border-indigo-600 text-indigo-600"
                      : "border-transparent text-slate-400 hover:text-slate-600"
                  }`}
                >
                  <ClipboardList className="w-4 h-4" />
                  <span>Xem dạng Khối Thông tin</span>
                </button>
                <button
                  id="tab-markdown-view"
                  type="button"
                  onClick={() => setActiveTab("markdown")}
                  className={`pb-3 text-xs font-bold border-b-2 px-4 transition-all flex items-center gap-1.5 ${
                    activeTab === "markdown"
                      ? "border-indigo-600 text-indigo-600"
                      : "border-transparent text-slate-400 hover:text-slate-600"
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>Xem dạng Markdown gốc</span>
                </button>
              </div>

              {/* Tab Content 1: Structured Panels */}
              {activeTab === "structured" && (
                <div id="structured-panels-container" className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Executive Summary & Key points */}
                  <div className="space-y-6">
                    {/* Executive Summary */}
                    <div className="p-5 bg-gradient-to-br from-indigo-50/50 to-blue-50/50 border border-indigo-100 rounded-2xl">
                      <h4 className="font-bold text-xs uppercase tracking-wider text-indigo-800 flex items-center gap-1.5 mb-2.5">
                        <Award className="w-4 h-4" />
                        <span>Tóm tắt cuộc họp</span>
                      </h4>
                      <p className="text-sm text-slate-700 leading-relaxed font-medium">
                        {result.summary}
                      </p>
                    </div>

                    {/* Key points */}
                    <div className="p-5 bg-slate-50 border border-slate-100 rounded-2xl">
                      <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5 mb-3">
                        <FileText className="w-4 h-4 text-slate-500" />
                        <span>Nội dung thảo luận chính</span>
                      </h4>
                      <ul className="space-y-2.5">
                        {result.keyPoints.map((pt, i) => (
                          <li key={i} className="flex gap-2 text-sm text-slate-600 leading-relaxed">
                            <span className="text-indigo-500 font-bold shrink-0">•</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                        {result.keyPoints.length === 0 && (
                          <p className="text-xs text-slate-400 italic">Không có điểm thảo luận nổi bật được ghi nhận.</p>
                        )}
                      </ul>
                    </div>
                  </div>

                  {/* Decisions & Action Items */}
                  <div className="space-y-6">
                    {/* Decisions */}
                    <div className="p-5 bg-emerald-50/30 border border-emerald-100 rounded-2xl">
                      <h4 className="font-bold text-xs uppercase tracking-wider text-emerald-800 flex items-center gap-1.5 mb-3">
                        <CheckSquare className="w-4 h-4 text-emerald-600" />
                        <span>Quyết định đã thống nhất</span>
                      </h4>
                      <ul className="space-y-2">
                        {result.decisions.map((dec, i) => (
                          <li key={i} className="flex gap-2 text-sm text-slate-700 leading-relaxed">
                            <span className="text-emerald-500 font-bold shrink-0">✓</span>
                            <span>{dec}</span>
                          </li>
                        ))}
                        {result.decisions.length === 0 && (
                          <p className="text-xs text-slate-400 italic">Không có quyết định nổi bật nào được ghi nhận.</p>
                        )}
                      </ul>
                    </div>

                    {/* Action Items */}
                    <div className="p-5 bg-indigo-50/20 border border-indigo-100/50 rounded-2xl">
                      <h4 className="font-bold text-xs uppercase tracking-wider text-indigo-900 flex items-center gap-1.5 mb-3">
                        <ListTodo className="w-4 h-4 text-indigo-600" />
                        <span>Kế hoạch hành động & Phân công</span>
                      </h4>
                      
                      <div className="border border-slate-100 rounded-xl overflow-hidden bg-white">
                        <table className="w-full text-left text-xs text-slate-700">
                          <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[10px] tracking-wider border-b border-slate-100">
                            <tr>
                              <th className="px-3 py-2.5">Công việc</th>
                              <th className="px-3 py-2.5 w-28 border-l border-slate-100">Phụ trách</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                            {result.actionItems.map((item, i) => (
                              <tr key={i} className="hover:bg-slate-50">
                                <td className="px-3 py-2 text-slate-700 leading-relaxed font-medium">{item.task}</td>
                                <td className="px-3 py-2 text-slate-600 border-l border-slate-50 bg-slate-50/30 font-semibold">{item.assignee}</td>
                              </tr>
                            ))}
                            {result.actionItems.length === 0 && (
                              <tr>
                                <td colSpan={2} className="px-3 py-3 text-center text-slate-400 italic">Không tìm thấy phân công cụ thể.</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                  </div>

                </div>
              )}

              {/* Tab Content 2: Raw Markdown Editor */}
              {activeTab === "markdown" && (
                <div id="raw-markdown-editor-container" className="border border-slate-150 rounded-2xl overflow-hidden">
                  <div className="bg-slate-50 border-b border-slate-100 px-4 py-2 flex justify-between items-center text-xs text-slate-500">
                    <span>Định dạng Markdown biên bản đầy đủ</span>
                    <button
                      id="btn-copy-md"
                      type="button"
                      onClick={handleCopyMarkdown}
                      className="flex items-center gap-1 hover:text-slate-800 transition-all font-semibold"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-green-600 stroke-[3]" />
                          <span className="text-green-600">Đã sao chép!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Sao chép Markdown</span>
                        </>
                      )}
                    </button>
                  </div>
                  <textarea
                    id="raw-markdown-textarea"
                    readOnly
                    value={result.rawMarkdown}
                    className="w-full h-[350px] p-5 font-mono text-xs text-slate-800 bg-slate-950 text-slate-100 outline-none leading-relaxed border-none resize-none"
                  />
                </div>
              )}

            </div>
          ) : (
            <p className="text-center text-sm text-slate-400 italic py-12">Không có dữ liệu biên bản cuộc họp.</p>
          )}
        </div>

        {/* Footer controls */}
        {result && !loading && (
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <button
              id="btn-copy-raw-md"
              type="button"
              onClick={handleCopyMarkdown}
              className="py-2 px-4 border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all"
            >
              <Copy className="w-4 h-4" />
              <span>Sao chép toàn bộ</span>
            </button>

            <div className="flex items-center gap-2.5">
              <button
                id="btn-insert-note-editor"
                type="button"
                onClick={() => {
                  onInsert(result.rawMarkdown);
                  onClose();
                }}
                className="py-2 px-4 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-indigo-100 transition-all"
              >
                <ArrowDownToLine className="w-4 h-4" />
                <span>Chèn vào Ghi chú hiện tại</span>
              </button>

              <button
                id="btn-save-as-new-note"
                type="button"
                onClick={() => {
                  const meetingTitle = `Biên Bản Cuộc Họp - ${new Date().toLocaleDateString("vi-VN")}`;
                  onSaveAsNew(result.rawMarkdown, meetingTitle);
                  onClose();
                }}
                className="py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-indigo-600/10 transition-all"
              >
                <Save className="w-4 h-4" />
                <span>Lưu thành Ghi chú mới</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
