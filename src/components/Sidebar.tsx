import React, { useState } from "react";
import { Note, Folder, UserProfile } from "../types";
import { 
  FolderOpen, Tag, Search, Plus, Star, FileText, ChevronRight,
  LogOut, User, FolderPlus, Compass, Settings, Sparkles, Filter, ShieldCheck,
  X
} from "lucide-react";

interface SidebarProps {
  notes: Note[];
  folders: Folder[];
  activeNoteId: string | null;
  onSelectNote: (id: string) => void;
  onCreateNote: (folderId?: string | null) => void;
  onCreateFolder: (name: string, color: string) => Promise<void>;
  selectedFolderId: string | null;
  onSelectFolder: (id: string | null) => void;
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
  selectedFavoriteOnly: boolean;
  onSelectFavoriteOnly: (favOnly: boolean) => void;
  user: UserProfile | null;
  onSignOut: () => void;
  onOpenSettings?: () => void;
  onCloseSidebar?: () => void;
}

const FOLDER_COLORS = [
  "bg-blue-500", "bg-emerald-500", "bg-rose-500", "bg-amber-500", "bg-purple-500"
];

export default function Sidebar({
  notes,
  folders,
  activeNoteId,
  onSelectNote,
  onCreateNote,
  onCreateFolder,
  selectedFolderId,
  onSelectFolder,
  selectedTag,
  onSelectTag,
  selectedFavoriteOnly,
  onSelectFavoriteOnly,
  user,
  onSignOut,
  onOpenSettings,
  onCloseSidebar
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [newFolderInput, setNewFolderInput] = useState("");
  const [showFolderInput, setShowFolderInput] = useState(false);
  const [selectedFolderColor, setSelectedFolderColor] = useState(FOLDER_COLORS[0]);

  // Aggregate all tags from notes
  const allTags = Array.from(
    new Set(notes.flatMap(n => n.tags || []))
  ).filter(Boolean);

  // Filter notes to show in the sidebar list based on active filters & query
  const filteredNotes = notes.filter(n => {
    // 1. Search Query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchesTitle = n.title.toLowerCase().includes(q);
      const matchesContent = n.content.replace(/<[^>]*>/g, "").toLowerCase().includes(q);
      if (!matchesTitle && !matchesContent) return false;
    }
    // 2. Folder filter
    if (selectedFolderId && n.folderId !== selectedFolderId) return false;
    // 3. Tag filter
    if (selectedTag && !n.tags.includes(selectedTag)) return false;
    // 4. Favorite only
    if (selectedFavoriteOnly && !n.isFavorite) return false;

    return true;
  });

  const handleCreateFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderInput.trim()) return;
    try {
      await onCreateFolder(newFolderInput.trim(), selectedFolderColor);
      setNewFolderInput("");
      setShowFolderInput(false);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="w-80 h-full bg-slate-900 border-r border-slate-800 flex flex-col text-slate-300">
      
      {/* Brand Profile header */}
      <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-500 to-blue-600 flex items-center justify-center font-bold text-white shadow-lg shadow-indigo-500/20">
            S
          </div>
          <div>
            <h1 className="font-bold text-sm text-white tracking-wide">Smart Note AI</h1>
            <p className="text-[10px] text-slate-500 font-semibold tracking-wider uppercase flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-500" />
              <span>DỮ LIỆU CLOUD</span>
            </p>
          </div>
        </div>
        
        {/* User profile with simple sign out */}
        {user && (
          <div className="flex items-center gap-1.5 relative group">
            <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs text-white" title={user.email || "Đăng nhập ẩn danh"}>
              <User className="w-3.5 h-3.5" />
            </div>
            {onOpenSettings && (
              <button
                id="open-settings-btn"
                type="button"
                onClick={onOpenSettings}
                className="p-1.5 hover:bg-slate-800 text-slate-500 hover:text-slate-200 border border-slate-800 rounded-lg transition-all cursor-pointer"
                title="Cài đặt ứng dụng"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              id="sign-out-btn"
              type="button"
              onClick={onSignOut}
              className="p-1.5 hover:bg-red-950/40 text-slate-500 hover:text-red-400 border border-slate-800 hover:border-red-950/50 rounded-lg transition-all"
              title="Đăng xuất"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
            {onCloseSidebar && (
              <button
                type="button"
                onClick={onCloseSidebar}
                className="md:hidden p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 rounded-lg transition-all cursor-pointer"
                title="Đóng menu"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Primary Actions */}
      <div className="p-4 flex gap-2 shrink-0">
        <button
          id="create-note-btn"
          type="button"
          onClick={() => onCreateNote(selectedFolderId)}
          className="flex-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-blue-900/20 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo ghi chú mới</span>
        </button>
      </div>

      {/* Note Search */}
      <div className="px-4 pb-2.5 shrink-0">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="sidebar-search-input"
            type="text"
            placeholder="Tìm kiếm nội dung..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-slate-700 focus:border-transparent transition-all"
          />
        </div>
      </div>

      {/* Main navigation filters scrollable list */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-5">
        
        {/* Navigation Categories */}
        <div className="space-y-1">
          <span className="px-2 text-[10px] font-bold tracking-wider text-slate-500 uppercase">Khám phá</span>
          
          {/* General Notes */}
          <button
            id="filter-all-notes"
            type="button"
            onClick={() => {
              onSelectFolder(null);
              onSelectTag(null);
              onSelectFavoriteOnly(false);
            }}
            className={`w-full flex items-center justify-between px-2 py-2 rounded-lg text-xs font-semibold transition-all ${
              !selectedFolderId && !selectedTag && !selectedFavoriteOnly
                ? "bg-slate-800 text-white"
                : "text-slate-400 hover:bg-slate-850 hover:text-slate-200"
            }`}
          >
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-blue-400" />
              <span>Tất cả ghi chú</span>
            </div>
            <span className="text-[10px] bg-slate-950 px-1.5 py-0.5 rounded-full border border-slate-800 font-bold text-slate-500">{notes.length}</span>
          </button>

          {/* Starred Notes */}
          <button
            id="filter-starred-notes"
            type="button"
            onClick={() => {
              onSelectFolder(null);
              onSelectTag(null);
              onSelectFavoriteOnly(true);
            }}
            className={`w-full flex items-center justify-between px-2 py-2 rounded-lg text-xs font-semibold transition-all ${
              selectedFavoriteOnly
                ? "bg-slate-800 text-white"
                : "text-slate-400 hover:bg-slate-850 hover:text-slate-200"
            }`}
          >
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400/10" />
              <span>Yêu thích nhất</span>
            </div>
            <span className="text-[10px] bg-slate-950 px-1.5 py-0.5 rounded-full border border-slate-800 font-bold text-slate-500">
              {notes.filter(n => n.isFavorite).length}
            </span>
          </button>
        </div>

        {/* Folders List Section */}
        <div className="space-y-1">
          <div className="px-2 flex items-center justify-between">
            <span className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">Thư mục</span>
            <button
              id="show-folder-input-btn"
              type="button"
              onClick={() => setShowFolderInput(!showFolderInput)}
              className="text-xs text-blue-400 hover:text-blue-300 font-bold"
              title="Tạo thư mục mới"
            >
              <FolderPlus className="w-4 h-4" />
            </button>
          </div>

          {/* New folder input */}
          {showFolderInput && (
            <form onSubmit={handleCreateFolderSubmit} className="p-2 bg-slate-950 rounded-xl border border-slate-800 space-y-2 mt-1 mx-1">
              <input
                id="new-folder-input"
                type="text"
                required
                placeholder="Tên thư mục..."
                value={newFolderInput}
                onChange={(e) => setNewFolderInput(e.target.value)}
                className="w-full px-2 py-1 bg-slate-900 border border-slate-850 rounded text-xs text-white focus:outline-none placeholder-slate-600"
              />
              <div className="flex items-center justify-between gap-1">
                {/* Visual color select */}
                <div className="flex items-center gap-1">
                  {FOLDER_COLORS.map(color => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedFolderColor(color)}
                      className={`w-4.5 h-4.5 rounded-full ${color} border-2 ${
                        selectedFolderColor === color ? "border-white" : "border-transparent"
                      }`}
                    />
                  ))}
                </div>
                <button
                  id="create-folder-submit"
                  type="submit"
                  className="px-2.5 py-0.5 bg-blue-600 text-white rounded text-[10px] font-bold"
                >
                  Tạo
                </button>
              </div>
            </form>
          )}

          {/* List of folders */}
          <div className="space-y-0.5 mt-1">
            {folders.map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  onSelectFolder(f.id);
                  onSelectTag(null);
                  onSelectFavoriteOnly(false);
                }}
                className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  selectedFolderId === f.id
                    ? "bg-slate-850 text-white font-bold"
                    : "text-slate-400 hover:bg-slate-850 hover:text-slate-200"
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-full ${f.color || "bg-blue-500"}`} />
                  <span className="truncate max-w-[120px]">{f.name}</span>
                </div>
                <span className="text-[10px] bg-slate-950/40 px-1.5 py-0.5 rounded-full border border-slate-850/60 text-slate-500">
                  {notes.filter(n => n.folderId === f.id).length}
                </span>
              </button>
            ))}
            {folders.length === 0 && (
              <p className="text-[10px] text-slate-600 italic px-2 py-1">Chưa có thư mục nào.</p>
            )}
          </div>
        </div>

        {/* Tags List Section */}
        <div className="space-y-1">
          <span className="px-2 text-[10px] font-bold tracking-wider text-slate-500 uppercase">Tags phổ biến</span>
          
          <div className="flex flex-wrap gap-1.5 p-2 bg-slate-950/30 rounded-xl border border-slate-850/40">
            {allTags.map(tag => (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  if (selectedTag === tag) {
                    onSelectTag(null); // Deselect
                  } else {
                    onSelectTag(tag);
                    onSelectFolder(null);
                    onSelectFavoriteOnly(false);
                  }
                }}
                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border transition-all ${
                  selectedTag === tag
                    ? "bg-indigo-600 text-white border-indigo-500"
                    : "bg-slate-850 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700"
                }`}
              >
                #{tag}
              </button>
            ))}
            {allTags.length === 0 && (
              <p className="text-[10px] text-slate-600 italic py-1">Chưa có tag nào.</p>
            )}
          </div>
        </div>

        {/* Notes Items List Section */}
        <div className="space-y-1 pt-1 border-t border-slate-800/60">
          <div className="px-2 flex items-center justify-between pb-1">
            <span className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">Danh sách ghi chú ({filteredNotes.length})</span>
            {selectedFolderId || selectedTag || selectedFavoriteOnly ? (
              <button
                id="clear-filters-btn"
                type="button"
                onClick={() => {
                  onSelectFolder(null);
                  onSelectTag(null);
                  onSelectFavoriteOnly(false);
                }}
                className="text-[10px] font-bold text-slate-500 hover:text-slate-300 flex items-center gap-0.5"
              >
                <Filter className="w-3 h-3" />
                <span>Bỏ lọc</span>
              </button>
            ) : null}
          </div>

          <div className="space-y-1 max-h-[280px] overflow-y-auto">
            {filteredNotes.map(n => {
              const cleanedContent = n.content
                ? n.content.replace(/<[^>]*>/g, " ").trim()
                : "Ghi chú trống...";
              
              const isSelected = activeNoteId === n.id;

              return (
                <button
                  key={n.id}
                  id={`note-item-${n.id}`}
                  type="button"
                  onClick={() => onSelectNote(n.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all flex flex-col gap-1 ${
                    isSelected
                      ? "bg-slate-800 border-blue-500/50 shadow-md shadow-blue-950/20"
                      : "bg-slate-950/30 border-slate-850 hover:bg-slate-850/40 text-slate-400"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className={`text-xs font-bold truncate ${isSelected ? "text-white" : "text-slate-300"}`}>
                      {n.title || "(Chưa có tiêu đề)"}
                    </span>
                    {n.isFavorite && (
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
                    )}
                  </div>
                  
                  <p className="text-[11px] text-slate-500 truncate w-full leading-relaxed line-clamp-1">
                    {cleanedContent}
                  </p>
                  
                  <div className="flex items-center justify-between mt-1 w-full text-[9px] text-slate-600 font-bold">
                    <span>{new Date(n.updatedAt).toLocaleDateString("vi-VN")}</span>
                    {n.tags && n.tags.length > 0 && (
                      <span className="bg-slate-900 px-1 py-0.2 rounded border border-slate-800 text-slate-400 max-w-[80px] truncate">
                        #{n.tags[0]}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
            
            {filteredNotes.length === 0 && (
              <div className="text-center py-8">
                <FileText className="w-6 h-6 text-slate-700 mx-auto mb-2" />
                <p className="text-[11px] text-slate-600 italic">Không tìm thấy ghi chú nào.</p>
              </div>
            )}
          </div>

        </div>

      </div>

      {/* Footer promotion/branding panel */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/50 text-[10px] text-slate-500 text-center font-medium">
        <span>Giao diện thiết kế theo phong cách Swiss Modern tối giản.</span>
      </div>

    </div>
  );
}
