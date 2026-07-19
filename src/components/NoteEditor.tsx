import React, { useState, useEffect, useRef } from "react";
import { Note, Folder } from "../types";
import { 
  Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Link, Image as ImageIcon, Table, ChevronDown, Check,
  Sparkles, Save, Star, Trash2, FolderOpen, Tag, Plus, Eye, History, FileText
} from "lucide-react";

interface NoteEditorProps {
  note: Note;
  folders: Folder[];
  availableTags: string[];
  onSave: (updatedNote: Partial<Note>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onAnalyze: (note: Note) => void;
  isAnalyzing: boolean;
}

const COLOR_PALETTE = [
  { name: "Mặc định", value: "#1e293b", bg: "#f1f5f9" },
  { name: "Đỏ đậm", value: "#dc2626", bg: "#fee2e2" },
  { name: "Xanh lá", value: "#16a34a", bg: "#dcfce7" },
  { name: "Xanh dương", value: "#2563eb", bg: "#dbeafe" },
  { name: "Vàng cam", value: "#ea580c", bg: "#ffedd5" },
  { name: "Tím Huế", value: "#9333ea", bg: "#f3e8ff" },
];

export default function NoteEditor({
  note,
  folders,
  availableTags,
  onSave,
  onDelete,
  onAnalyze,
  isAnalyzing
}: NoteEditorProps) {
  const [title, setTitle] = useState(note.title);
  const [editorHtml, setEditorHtml] = useState(note.content);
  const [folderId, setFolderId] = useState<string | null>(note.folderId);
  const [tags, setTags] = useState<string[]>(note.tags || []);
  const [isFavorite, setIsFavorite] = useState(note.isFavorite);
  const [newTagInput, setNewTagInput] = useState("");
  const [showTagDropdown, setShowTagDropdown] = useState(false);
  
  // Custom dropdown states
  const [showColorDropdown, setShowColorDropdown] = useState(false);
  const [showHighlightDropdown, setShowHighlightDropdown] = useState(false);
  const [showFontDropdown, setShowFontDropdown] = useState(false);
  const [showTablePicker, setShowTablePicker] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);

  // Saving state indicator
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">("saved");

  const editorRef = useRef<HTMLDivElement>(null);
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Update editor state when selected note changes
  useEffect(() => {
    setTitle(note.title);
    setEditorHtml(note.content);
    setFolderId(note.folderId);
    setTags(note.tags || []);
    setIsFavorite(note.isFavorite);
    setSaveStatus("saved");
    
    if (editorRef.current) {
      editorRef.current.innerHTML = note.content;
    }
  }, [note.id]);

  // Handle actual save to cloud
  const triggerSave = async (updatedFields: Partial<Note>) => {
    setSaveStatus("saving");
    try {
      await onSave({
        id: note.id,
        ...updatedFields,
        updatedAt: Date.now()
      });
      setSaveStatus("saved");
    } catch (error) {
      console.error("Auto-save error:", error);
      setSaveStatus("error");
    }
  };

  // Debounced auto-save triggers
  const handleContentChange = () => {
    if (!editorRef.current) return;
    const currentHtml = editorRef.current.innerHTML;
    setEditorHtml(currentHtml);

    if (autoSaveTimeoutRef.current) clearTimeout(autoSaveTimeoutRef.current);
    
    autoSaveTimeoutRef.current = setTimeout(() => {
      triggerSave({ content: currentHtml });
    }, 1200); // 1.2s debounce for auto-save
  };

  const handleTitleChange = (newTitle: string) => {
    setTitle(newTitle);
    if (autoSaveTimeoutRef.current) clearTimeout(autoSaveTimeoutRef.current);
    
    autoSaveTimeoutRef.current = setTimeout(() => {
      triggerSave({ title: newTitle });
    }, 1200);
  };

  const handleFolderChange = (id: string | null) => {
    setFolderId(id);
    triggerSave({ folderId: id });
  };

  const handleToggleFavorite = () => {
    const nextFav = !isFavorite;
    setIsFavorite(nextFav);
    triggerSave({ isFavorite: nextFav });
  };

  const handleAddTag = (tag: string) => {
    const cleanedTag = tag.trim().toLowerCase();
    if (cleanedTag && !tags.includes(cleanedTag)) {
      const nextTags = [...tags, cleanedTag];
      setTags(nextTags);
      triggerSave({ tags: nextTags });
    }
    setNewTagInput("");
    setShowTagDropdown(false);
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const nextTags = tags.filter(t => t !== tagToRemove);
    setTags(nextTags);
    triggerSave({ tags: nextTags });
  };

  // Rich-text core commands
  const execCmd = (command: string, value: string = "") => {
    document.execCommand(command, false, value);
    handleContentChange();
    if (editorRef.current) {
      editorRef.current.focus();
    }
  };

  // Insertion helper for custom blocks (Table, image, link)
  const insertHTMLAtCursor = (html: string) => {
    const sel = window.getSelection();
    if (sel && sel.getRangeAt && sel.rangeCount) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      
      const el = document.createElement("div");
      el.innerHTML = html;
      
      const frag = document.createDocumentFragment();
      let node;
      let lastNode;
      while ((node = el.firstChild)) {
        lastNode = frag.appendChild(node);
      }
      range.insertNode(frag);
      
      if (lastNode) {
        const newRange = range.cloneRange();
        newRange.setStartAfter(lastNode);
        newRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(newRange);
      }
    } else {
      if (editorRef.current) {
        editorRef.current.innerHTML += html;
      }
    }
    handleContentChange();
    if (editorRef.current) {
      editorRef.current.focus();
    }
  };

  const insertTable = () => {
    let tableHtml = `<table class="w-full border-collapse border border-slate-300 my-4 text-sm text-slate-800"><tbody>`;
    for (let r = 0; r < tableRows; r++) {
      tableHtml += `<tr>`;
      for (let c = 0; c < tableCols; c++) {
        tableHtml += `<td class="border border-slate-300 p-2 text-slate-700 font-normal min-w-[80px]" contenteditable="true">${
          r === 0 ? `<strong>Tiêu đề ${c + 1}</strong>` : `Ô dữ liệu`
        }</td>`;
      }
      tableHtml += `</tr>`;
    }
    tableHtml += `</tbody></table><p><br></p>`;
    insertHTMLAtCursor(tableHtml);
    setShowTablePicker(false);
  };

  const insertLink = () => {
    const url = prompt("Nhập địa chỉ liên kết (URL):", "https://");
    if (!url) return;
    const text = prompt("Nhập văn bản hiển thị cho liên kết:", "Bấm vào đây");
    if (!text) return;
    const linkHtml = `<a href="${url}" target="_blank" rel="noopener noreferrer" class="text-blue-600 underline font-medium hover:text-blue-800">${text}</a> `;
    insertHTMLAtCursor(linkHtml);
  };

  const insertImage = () => {
    const url = prompt("Nhập địa chỉ hình ảnh (URL):", "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=500");
    if (!url) return;
    const imgHtml = `<div class="my-4 text-center"><img src="${url}" alt="User inserted" class="max-w-full h-auto rounded-lg inline-block border border-slate-100 shadow-sm" /><p class="text-xs text-slate-400 mt-1 italic">Chú thích ảnh</p></div><p><br></p>`;
    insertHTMLAtCursor(imgHtml);
  };

  // Word and character stats
  const getWordCount = () => {
    if (!editorHtml) return 0;
    const text = editorHtml.replace(/<[^>]*>/g, " ");
    const words = text.trim().split(/\s+/);
    return words[0] === "" ? 0 : words.length;
  };

  const getCharCount = () => {
    if (!editorHtml) return 0;
    const text = editorHtml.replace(/<[^>]*>/g, "");
    return text.length;
  };

  return (
    <div className="flex-1 flex flex-col bg-white relative overflow-hidden">
      
      {/* Upper Status & Note Settings Bar */}
      <div className="px-4 md:px-6 py-2 md:py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50">
        <div className="flex items-center gap-4">
          {/* Save status indicator */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            {saveStatus === "saving" ? (
              <>
                <div className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></div>
                <span className="font-medium text-amber-600">Đang lưu tự động...</span>
              </>
            ) : saveStatus === "error" ? (
              <>
                <div className="w-2 h-2 rounded-full bg-red-500"></div>
                <span className="font-semibold text-red-600 flex items-center gap-1">Lưu thất bại! <Save className="w-3 h-3" /></span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5 text-green-600 stroke-[3]" />
                <span className="text-slate-400 font-medium">Đã đồng bộ lên Cloud</span>
              </>
            )}
          </div>

          <span className="text-slate-300">|</span>

          {/* Folder selection */}
          <div className="flex items-center gap-1.5 relative">
            <FolderOpen className="w-4 h-4 text-slate-400" />
            <select
              id="folder-select"
              value={folderId || ""}
              onChange={(e) => handleFolderChange(e.target.value || null)}
              className="text-xs font-semibold text-slate-700 bg-transparent border-none focus:outline-none focus:ring-0 cursor-pointer hover:text-blue-600"
            >
              <option value="">(Không có thư mục)</option>
              {folders.map(f => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Note action buttons */}
        <div className="flex items-center gap-2">
          {/* Favorite toggle */}
          <button
            id="toggle-fav-btn"
            type="button"
            onClick={handleToggleFavorite}
            className={`p-1.5 rounded-lg border transition-all ${
              isFavorite 
                ? "bg-amber-50 border-amber-200 text-amber-500" 
                : "border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-50"
            }`}
            title={isFavorite ? "Bỏ yêu thích" : "Yêu thích"}
          >
            <Star className={`w-4 h-4 ${isFavorite ? "fill-amber-400" : ""}`} />
          </button>

          {/* AI analysis */}
          <button
            id="ai-analyze-btn"
            type="button"
            onClick={() => onAnalyze(note)}
            disabled={isAnalyzing || !editorHtml || editorHtml.replace(/<[^>]*>/g, "").trim().length < 10}
            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-50 text-indigo-700 border border-indigo-150 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
            title="Sử dụng Trí tuệ Nhân tạo để phân tích, tóm tắt và lên kế hoạch hành động"
          >
            {isAnalyzing ? (
              <div className="w-3.5 h-3.5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
            )}
            <span>Phân tích AI</span>
          </button>

          {/* Delete note */}
          <button
            id="delete-note-btn"
            type="button"
            onClick={() => {
              if (confirm("Bạn có chắc chắn muốn xóa ghi chú này? Thao tác này không thể hoàn tác.")) {
                onDelete(note.id);
              }
            }}
            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 border border-slate-200 hover:border-red-100 rounded-lg transition-all"
            title="Xóa ghi chú"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Editor Title & Tags */}
      <div className="px-4 md:px-6 pt-4 md:pt-5 pb-3">
        <input
          id="note-title-input"
          type="text"
          value={title}
          placeholder="Tiêu đề ghi chú..."
          onChange={(e) => handleTitleChange(e.target.value)}
          className="w-full text-2xl font-bold text-slate-900 border-none outline-none placeholder-slate-300 focus:ring-0 mb-3"
        />

        {/* Tags bar */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1">
            <Tag className="w-3 h-3" /> Tags:
          </span>
          
          {tags.map(t => (
            <span key={t} className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 text-xs px-2.5 py-0.5 rounded-full border border-slate-150">
              #{t}
              <button 
                type="button" 
                onClick={() => handleRemoveTag(t)}
                className="text-slate-400 hover:text-red-500 font-bold ml-0.5 text-[10px]"
              >
                ×
              </button>
            </span>
          ))}

          {/* Add tag trigger */}
          <div className="relative">
            <button
              id="add-tag-trigger"
              type="button"
              onClick={() => setShowTagDropdown(!showTagDropdown)}
              className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2.5 py-0.5 rounded-full font-semibold transition-all"
            >
              <Plus className="w-3 h-3" /> Thêm tag
            </button>

            {showTagDropdown && (
              <div id="tag-dropdown" className="absolute left-0 mt-1.5 w-48 bg-white border border-slate-150 rounded-xl shadow-xl z-20 p-2">
                <div className="flex gap-1 mb-2">
                  <input
                    id="new-tag-input"
                    type="text"
                    placeholder="Tên tag..."
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddTag(newTagInput);
                      }
                    }}
                    className="flex-1 text-xs px-2 py-1 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-800"
                  />
                  <button
                    id="add-tag-confirm"
                    type="button"
                    onClick={() => handleAddTag(newTagInput)}
                    className="p-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-xs font-bold"
                  >
                    OK
                  </button>
                </div>

                <div className="max-h-24 overflow-y-auto text-xs text-slate-600 space-y-1">
                  {availableTags.filter(t => !tags.includes(t)).map(tag => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleAddTag(tag)}
                      className="w-full text-left px-2 py-1 hover:bg-slate-50 rounded transition-all text-slate-700"
                    >
                      #{tag}
                    </button>
                  ))}
                  {availableTags.filter(t => !tags.includes(t)).length === 0 && !newTagInput.trim() && (
                    <p className="text-[10px] text-slate-400 italic text-center py-1">Không có tag khả dụng</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modern Editor Toolbar */}
      <div className="px-4 md:px-6 py-2 border-y border-slate-100 bg-slate-50/70 flex flex-wrap items-center gap-1.5 sticky top-0 z-10">
        
        {/* Headings & Text Size */}
        <div className="relative">
          <button
            id="btn-font-format"
            type="button"
            onClick={() => setShowFontDropdown(!showFontDropdown)}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-all"
          >
            <span>Định dạng</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>
          
          {showFontDropdown && (
            <div id="font-dropdown" className="absolute left-0 mt-1 w-32 bg-white border border-slate-200 rounded-xl shadow-xl z-20 py-1 text-xs">
              <button type="button" onClick={() => { execCmd("formatBlock", "H1"); setShowFontDropdown(false); }} className="w-full text-left px-3 py-1.5 font-bold text-slate-900 hover:bg-slate-50">Tiêu đề lớn</button>
              <button type="button" onClick={() => { execCmd("formatBlock", "H2"); setShowFontDropdown(false); }} className="w-full text-left px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-50">Tiêu đề trung</button>
              <button type="button" onClick={() => { execCmd("formatBlock", "H3"); setShowFontDropdown(false); }} className="w-full text-left px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">Tiêu đề nhỏ</button>
              <button type="button" onClick={() => { execCmd("formatBlock", "P"); setShowFontDropdown(false); }} className="w-full text-left px-3 py-1.5 text-slate-600 hover:bg-slate-50">Đoạn văn</button>
            </div>
          )}
        </div>

        <span className="h-4 w-[1px] bg-slate-200 mx-1"></span>

        {/* Basic Styles */}
        <button id="btn-bold" type="button" onClick={() => execCmd("bold")} className="p-1.5 hover:bg-slate-200 text-slate-700 rounded-lg transition-all" title="In đậm"><Bold className="w-4 h-4" /></button>
        <button id="btn-italic" type="button" onClick={() => execCmd("italic")} className="p-1.5 hover:bg-slate-200 text-slate-700 rounded-lg transition-all" title="In nghiêng"><Italic className="w-4 h-4" /></button>
        <button id="btn-underline" type="button" onClick={() => execCmd("underline")} className="p-1.5 hover:bg-slate-200 text-slate-700 rounded-lg transition-all" title="Gạch chân"><Underline className="w-4 h-4" /></button>
        
        <span className="h-4 w-[1px] bg-slate-200 mx-1"></span>

        {/* Text Color Selection */}
        <div className="relative">
          <button
            id="btn-color"
            type="button"
            onClick={() => { setShowColorDropdown(!showColorDropdown); setShowHighlightDropdown(false); }}
            className="p-1.5 hover:bg-slate-200 text-slate-700 rounded-lg transition-all flex items-center gap-0.5"
            title="Màu chữ"
          >
            <span className="font-bold border-b-2 border-red-500 px-0.5 text-xs">A</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>
          
          {showColorDropdown && (
            <div id="color-dropdown" className="absolute left-0 mt-1 p-2 bg-white border border-slate-200 rounded-xl shadow-xl z-20 grid grid-cols-3 gap-1.5">
              {COLOR_PALETTE.map(c => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => { execCmd("foreColor", c.value); setShowColorDropdown(false); }}
                  style={{ backgroundColor: c.value }}
                  className="w-6 h-6 rounded-full border border-slate-200 focus:outline-none"
                  title={c.name}
                />
              ))}
            </div>
          )}
        </div>

        {/* Highlight Color Selection */}
        <div className="relative">
          <button
            id="btn-highlight"
            type="button"
            onClick={() => { setShowHighlightDropdown(!showHighlightDropdown); setShowColorDropdown(false); }}
            className="p-1.5 hover:bg-slate-200 text-slate-700 rounded-lg transition-all flex items-center gap-0.5"
            title="Tô nền chữ (Highlight)"
          >
            <span className="font-bold bg-yellow-200 px-0.5 text-xs text-slate-800">H</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>
          
          {showHighlightDropdown && (
            <div id="highlight-dropdown" className="absolute left-0 mt-1 p-2 bg-white border border-slate-200 rounded-xl shadow-xl z-20 grid grid-cols-3 gap-1.5">
              {COLOR_PALETTE.map(c => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => { execCmd("backColor", c.value); setShowHighlightDropdown(false); }}
                  style={{ backgroundColor: c.bg }}
                  className="w-6 h-6 rounded-lg border border-slate-200 focus:outline-none"
                  title={c.name}
                />
              ))}
              <button
                type="button"
                onClick={() => { execCmd("backColor", "transparent"); setShowHighlightDropdown(false); }}
                className="w-6 h-6 rounded-lg border border-slate-200 flex items-center justify-center text-[10px] text-slate-500 font-bold"
                title="Không màu"
              >
                Ø
              </button>
            </div>
          )}
        </div>

        <span className="h-4 w-[1px] bg-slate-200 mx-1"></span>

        {/* Paragraph Alignment */}
        <button id="btn-align-left" type="button" onClick={() => execCmd("justifyLeft")} className="p-1.5 hover:bg-slate-200 text-slate-700 rounded-lg transition-all" title="Căn lề trái"><AlignLeft className="w-4 h-4" /></button>
        <button id="btn-align-center" type="button" onClick={() => execCmd("justifyCenter")} className="p-1.5 hover:bg-slate-200 text-slate-700 rounded-lg transition-all" title="Căn giữa"><AlignCenter className="w-4 h-4" /></button>
        <button id="btn-align-right" type="button" onClick={() => execCmd("justifyRight")} className="p-1.5 hover:bg-slate-200 text-slate-700 rounded-lg transition-all" title="Căn lề phải"><AlignRight className="w-4 h-4" /></button>
        <button id="btn-align-justify" type="button" onClick={() => execCmd("justifyFull")} className="p-1.5 hover:bg-slate-200 text-slate-700 rounded-lg transition-all" title="Căn đều"><AlignJustify className="w-4 h-4" /></button>

        <span className="h-4 w-[1px] bg-slate-200 mx-1"></span>

        {/* Bullet and Numbers */}
        <button id="btn-bullet" type="button" onClick={() => execCmd("insertUnorderedList")} className="p-1.5 hover:bg-slate-200 text-slate-700 rounded-lg transition-all" title="Danh sách dạng chấm"><List className="w-4 h-4" /></button>
        <button id="btn-ordered" type="button" onClick={() => execCmd("insertOrderedList")} className="p-1.5 hover:bg-slate-200 text-slate-700 rounded-lg transition-all" title="Danh sách dạng số"><ListOrdered className="w-4 h-4" /></button>

        <span className="h-4 w-[1px] bg-slate-200 mx-1"></span>

        {/* Insert blocks (Link, image, Table) */}
        <button id="btn-insert-link" type="button" onClick={insertLink} className="p-1.5 hover:bg-slate-200 text-slate-700 rounded-lg transition-all" title="Chèn liên kết"><Link className="w-4 h-4" /></button>
        <button id="btn-insert-image" type="button" onClick={insertImage} className="p-1.5 hover:bg-slate-200 text-slate-700 rounded-lg transition-all" title="Chèn hình ảnh"><ImageIcon className="w-4 h-4" /></button>
        
        {/* Table Picker */}
        <div className="relative">
          <button
            id="btn-insert-table"
            type="button"
            onClick={() => setShowTablePicker(!showTablePicker)}
            className="p-1.5 hover:bg-slate-200 text-slate-700 rounded-lg transition-all flex items-center gap-0.5"
            title="Chèn bảng"
          >
            <Table className="w-4 h-4" />
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>
          
          {showTablePicker && (
            <div id="table-picker" className="absolute left-0 mt-1 p-3 bg-white border border-slate-200 rounded-xl shadow-xl z-20 w-44">
              <p className="text-xs font-bold text-slate-600 mb-2">Tạo bảng dữ liệu</p>
              <div className="flex items-center gap-1.5 mb-2.5">
                <div className="flex-1">
                  <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">Số hàng</label>
                  <input
                    id="table-rows-input"
                    type="number"
                    min="1"
                    max="10"
                    value={tableRows}
                    onChange={(e) => setTableRows(parseInt(e.target.value) || 1)}
                    className="w-full text-xs border border-slate-200 rounded px-1.5 py-0.5"
                  />
                </div>
                <span className="text-slate-300 mt-3">×</span>
                <div className="flex-1">
                  <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">Số cột</label>
                  <input
                    id="table-cols-input"
                    type="number"
                    min="1"
                    max="10"
                    value={tableCols}
                    onChange={(e) => setTableCols(parseInt(e.target.value) || 1)}
                    className="w-full text-xs border border-slate-200 rounded px-1.5 py-0.5"
                  />
                </div>
              </div>
              <button
                id="table-picker-confirm"
                type="button"
                onClick={insertTable}
                className="w-full py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold transition-all"
              >
                Chèn {tableRows}x{tableCols}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Editor Content Area */}
      <div className="flex-1 px-4 md:px-8 py-4 md:py-6 overflow-y-auto outline-none prose max-w-none">
        <div
          id="rich-editor"
          ref={editorRef}
          contentEditable
          onInput={handleContentChange}
          placeholder="Hãy viết gì đó thông minh tại đây..."
          className="min-h-[300px] text-slate-800 outline-none leading-relaxed text-base"
          style={{ fontFamily: "'Inter', sans-serif" }}
        />
      </div>

      {/* Footer Stats bar */}
      <div className="px-4 md:px-6 py-2 border-t border-slate-100 bg-slate-50 text-[10px] sm:text-xs text-slate-400 flex flex-col sm:flex-row gap-2 sm:gap-0 justify-between items-center font-medium">
        <div className="flex items-center gap-3">
          <span>{getWordCount()} từ</span>
          <span>•</span>
          <span>{getCharCount()} ký tự</span>
        </div>
        <div className="flex items-center gap-1">
          <History className="w-3.5 h-3.5 text-slate-400" />
          <span>Cập nhật lần cuối: {new Date(note.updatedAt).toLocaleTimeString("vi-VN")} {new Date(note.updatedAt).toLocaleDateString("vi-VN")}</span>
        </div>
      </div>
    </div>
  );
}
