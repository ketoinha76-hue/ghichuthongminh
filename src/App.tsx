import React, { useState, useEffect } from "react";
import { 
  db, auth, onAuthStateChanged, signOut, 
  collection, doc, setDoc, deleteDoc, query, orderBy, onSnapshot
} from "./firebase";
import { Note, Folder, UserProfile, AIAnalysisResult } from "./types";
import Sidebar from "./components/Sidebar";
import NoteEditor from "./components/NoteEditor";
import VoiceRecorder from "./components/VoiceRecorder";
import AuthModal from "./components/AuthModal";
import AIAnalysisModal from "./components/AIAnalysisModal";
import SettingsModal from "./components/SettingsModal";
import { 
  Sparkles, Mic, FileText, ChevronRight, ChevronLeft, Calendar, 
  Check, Play, ArrowRight, UserCheck, FolderOpen, Heart, Info, Clock, Plus,
  Menu, X, Settings
} from "lucide-react";

// Markdown to HTML simple parser
function markdownToHtml(markdown: string): string {
  if (!markdown) return "";
  let html = markdown;
  
  // Replace headers with customized styled classes
  html = html.replace(/^# (.*$)/gim, '<h1 class="text-2xl font-bold text-slate-900 mt-6 mb-3 border-b pb-1">$1</h1>');
  html = html.replace(/^## (.*$)/gim, '<h2 class="text-xl font-semibold text-slate-800 mt-5 mb-2.5 border-b pb-1">$1</h2>');
  html = html.replace(/^### (.*$)/gim, '<h3 class="text-lg font-medium text-slate-700 mt-4 mb-2">$1</h3>');
  
  // Replace bold
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  
  // Replace italic
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  
  // Replace lists
  html = html.replace(/^\s*-\s+(.*$)/gim, '<li class="ml-5 list-disc text-slate-700 my-1">$1</li>');
  html = html.replace(/^\s*\d+\.\s+(.*$)/gim, '<li class="ml-5 list-decimal text-slate-700 my-1">$1</li>');
  
  // Tables converter: convert Markdown table lines to Tailwind styled tables
  const lines = html.split('\n');
  let insideTable = false;
  let tableHtml = "";
  let newLines = [];
  
  for (let line of lines) {
    if (line.includes('|') && line.trim().startsWith('|')) {
      if (!insideTable) {
        insideTable = true;
        tableHtml = '<table class="w-full border-collapse border border-slate-300 my-4 text-sm text-slate-800"><tbody class="divide-y divide-slate-200">';
      }
      
      // Separator line skip
      if (line.match(/^[|:\-\s]+$/) || line.includes('---')) {
        continue;
      }
      
      const cols = line.split('|').map(c => c.trim()).filter((c, idx, arr) => idx > 0 && idx < arr.length - 1);
      tableHtml += '<tr class="hover:bg-slate-50/50">';
      for (let col of cols) {
        tableHtml += `<td class="border border-slate-300 p-2.5 font-normal text-slate-700">${col}</td>`;
      }
      tableHtml += '</tr>';
    } else {
      if (insideTable) {
        insideTable = false;
        tableHtml += '</tbody></table>';
        newLines.push(tableHtml);
        tableHtml = "";
      }
      newLines.push(line);
    }
  }
  if (insideTable) {
    tableHtml += '</tbody></table>';
    newLines.push(tableHtml);
  }
  
  html = newLines.join('\n');
  
  // Replace remaining newlines with brs
  html = html.replace(/\n/g, '<br>');
  
  return html;
}

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Notes and folders states
  const [notes, setNotes] = useState<Note[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  
  // Active Navigation/Filter states
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedFavoriteOnly, setSelectedFavoriteOnly] = useState(false);

  // Sidebar and audio drawer toggle
  const [isVoicePanelOpen, setIsVoicePanelOpen] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // AI Analysis Modal states
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiAnalysisResult, setAiAnalysisResult] = useState<AIAnalysisResult | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Firebase auth sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName,
          isAnonymous: firebaseUser.isAnonymous
        });
        setAuthLoading(false);
      } else {
        const isGuest = localStorage.getItem("smart-note-guest-session") === "true";
        if (isGuest) {
          setUser({
            uid: "guest-user",
            email: null,
            displayName: "Khách Demo",
            isAnonymous: true
          });
        } else {
          setUser(null);
        }
        setAuthLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  // Sync Notes & Folders from Firestore in real-time
  useEffect(() => {
    if (!user) {
      setNotes([]);
      setFolders([]);
      setActiveNoteId(null);
      return;
    }

    if (user.uid === "guest-user") {
      const savedNotesStr = localStorage.getItem("smart-note-guest-notes");
      const savedFoldersStr = localStorage.getItem("smart-note-guest-folders");
      
      let localNotes: Note[] = savedNotesStr ? JSON.parse(savedNotesStr) : [];
      let localFolders: Folder[] = savedFoldersStr ? JSON.parse(savedFoldersStr) : [];
      
      if (localNotes.length === 0) {
        const onboardingNoteId = "welcome-note";
        const onboardingNote: Note = {
          id: onboardingNoteId,
          title: "Chào mừng bạn đến với Smart Note AI! 👋 (Chế độ Demo)",
          content: `
            <h1 class="text-2xl font-bold text-slate-950 mt-4 mb-2">Trình soạn thảo thông minh đa chức năng</h1>
            <p class="text-slate-700 leading-relaxed">Smart Note AI là không gian lưu trữ và phân tích thông tin đỉnh cao của bạn. Tại đây, bạn có đầy đủ các công cụ để viết lách, học tập và làm việc hiệu quả:</p>
            
            <h2 class="text-xl font-semibold text-slate-800 mt-4 mb-2">🚀 Các tính năng chính cần khám phá:</h2>
            <ul class="list-disc ml-5 space-y-1.5 text-slate-700">
              <li><strong>Trình soạn thảo Rich Text:</strong> Hỗ trợ in đậm, in nghiêng, gạch chân, đổi màu chữ, tô màu nền (highlight), căn lề và chèn liên kết/hình ảnh.</li>
              <li><strong>Chuyển giọng nói sang văn bản:</strong> Sử dụng micro trên bảng điều khiển bên phải để ghi chú nhanh hoặc ghi âm toàn bộ cuộc họp dài. Văn bản sẽ tự động chuyển đổi theo thời gian thực!</li>
              <li><strong>Trí tuệ Nhân tạo Phân tích (AI Analysis):</strong> Nhấp vào nút <strong>"Phân tích AI"</strong> ở phía trên để Gemini tự động tóm tắt, trích xuất quyết định thảo luận và lên bảng phân công công việc từ cuộc họp của bạn.</li>
              <li><strong>Chế độ Demo tiện lợi:</strong> Dữ liệu ghi chú của bạn được lưu an toàn trực tiếp trên trình duyệt của bạn (localStorage). Bạn có thể đăng ký tài khoản bất kỳ lúc nào để chuyển dữ liệu lên Cloud Database!</li>
            </ul>

            <h2 class="text-xl font-semibold text-slate-800 mt-5 mb-2">📊 Ví dụ bảng phân công công việc:</h2>
            <table class="w-full border-collapse border border-slate-300 my-4 text-sm text-slate-800">
              <thead>
                <tr class="bg-slate-50">
                  <th class="border border-slate-300 p-2 font-bold">Nhiệm vụ</th>
                  <th class="border border-slate-300 p-2 font-bold">Người phụ trách</th>
                  <th class="border border-slate-300 p-2 font-bold">Hạn chót</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td class="border border-slate-300 p-2">Thiết kế Mockup ứng dụng</td>
                  <td class="border border-slate-300 p-2">Minh Anh</td>
                  <td class="border border-slate-300 p-2">25/07/2026</td>
                </tr>
                <tr>
                  <td class="border border-slate-300 p-2">Viết tài liệu API & Phân tích</td>
                  <td class="border border-slate-300 p-2">Thế Hùng</td>
                  <td class="border border-slate-300 p-2">29/07/2026</td>
                </tr>
              </tbody>
            </table>

            <p class="text-slate-400 text-xs italic mt-6">Bắt đầu trải nghiệm bằng cách tạo một ghi chú mới ở Sidebar hoặc nhấn biểu tượng Microphone bên phải để thu âm cuộc họp của bạn!</p>
          `,
          folderId: null,
          tags: ["huong-dan", "welcome"],
          createdAt: Date.now(),
          updatedAt: Date.now(),
          isFavorite: true
        };
        
        localNotes = [onboardingNote];
        localStorage.setItem("smart-note-guest-notes", JSON.stringify(localNotes));
        
        const folderId = "folder-co-ban";
        const defaultFolder: Folder = {
          id: folderId,
          name: "Công việc chính",
          color: "bg-blue-500",
          createdAt: Date.now()
        };
        localFolders = [defaultFolder];
        localStorage.setItem("smart-note-guest-folders", JSON.stringify(localFolders));
      }

      setNotes(localNotes);
      setFolders(localFolders);
      if (localNotes.length > 0 && !activeNoteId) {
        setActiveNoteId(localNotes[0].id);
      }
      return;
    }

    // Subscribe to Notes
    const notesQuery = query(
      collection(db, "users", user.uid, "notes"),
      orderBy("updatedAt", "desc")
    );

    const unsubNotes = onSnapshot(notesQuery, (snapshot) => {
      const notesData: Note[] = [];
      snapshot.forEach((doc) => {
        notesData.push({ id: doc.id, ...doc.data() } as Note);
      });
      setNotes(notesData);

      // Seed initial onboarding note if database is completely empty
      if (snapshot.empty) {
        seedInitialData(user.uid);
      } else {
        // If no active note is selected, pick the most recently updated one
        if (!activeNoteId && notesData.length > 0) {
          setActiveNoteId(notesData[0].id);
        }
      }
    }, (err) => {
      console.error("Firestore Notes Subscription Error:", err);
    });

    // Subscribe to Folders
    const foldersQuery = query(
      collection(db, "users", user.uid, "folders"),
      orderBy("createdAt", "desc")
    );

    const unsubFolders = onSnapshot(foldersQuery, (snapshot) => {
      const foldersData: Folder[] = [];
      snapshot.forEach((doc) => {
        foldersData.push({ id: doc.id, ...doc.data() } as Folder);
      });
      setFolders(foldersData);
    }, (err) => {
      console.error("Firestore Folders Subscription Error:", err);
    });

    return () => {
      unsubNotes();
      unsubFolders();
    };
  }, [user]);

  // Seed default helpful notes for new accounts
  const seedInitialData = async (uid: string) => {
    try {
      const onboardingNoteId = "welcome-note";
      const onboardingNote: Note = {
        id: onboardingNoteId,
        title: "Chào mừng bạn đến với Smart Note AI! 👋",
        content: `
          <h1 class="text-2xl font-bold text-slate-950 mt-4 mb-2">Trình soạn thảo thông minh đa chức năng</h1>
          <p class="text-slate-700 leading-relaxed">Smart Note AI là không gian lưu trữ và phân tích thông tin đỉnh cao của bạn. Tại đây, bạn có đầy đủ các công cụ để viết lách, học tập và làm việc hiệu quả:</p>
          
          <h2 class="text-xl font-semibold text-slate-800 mt-4 mb-2">🚀 Các tính năng chính cần khám phá:</h2>
          <ul class="list-disc ml-5 space-y-1.5 text-slate-700">
            <li><strong>Trình soạn thảo Rich Text:</strong> Hỗ trợ in đậm, in nghiêng, gạch chân, đổi màu chữ, tô màu nền (highlight), căn lề và chèn liên kết/hình ảnh.</li>
            <li><strong>Chuyển giọng nói sang văn bản:</strong> Sử dụng micro trên bảng điều khiển bên phải để ghi chú nhanh hoặc ghi âm toàn bộ cuộc họp dài. Văn bản sẽ tự động chuyển đổi theo thời gian thực!</li>
            <li><strong>Trí tuệ Nhân tạo Phân tích (AI Analysis):</strong> Nhấp vào nút <strong>"Phân tích AI"</strong> ở phía trên để Gemini tự động tóm tắt, trích xuất quyết định thảo luận và lên bảng phân công công việc từ cuộc họp của bạn.</li>
            <li><strong>Đồng bộ Cloud tự động:</strong> Mọi ghi chú đều được tự động lưu trữ và đồng bộ hóa tức thì lên Firestore Cloud Database. Bạn không cần lo lắng về việc mất dữ liệu!</li>
          </ul>

          <h2 class="text-xl font-semibold text-slate-800 mt-5 mb-2">📊 Ví dụ bảng phân công công việc:</h2>
          <table class="w-full border-collapse border border-slate-300 my-4 text-sm text-slate-800">
            <thead>
              <tr class="bg-slate-50">
                <th class="border border-slate-300 p-2 font-bold">Nhiệm vụ</th>
                <th class="border border-slate-300 p-2 font-bold">Người phụ trách</th>
                <th class="border border-slate-300 p-2 font-bold">Hạn chót</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="border border-slate-300 p-2">Thiết kế Mockup ứng dụng</td>
                <td class="border border-slate-300 p-2">Minh Anh</td>
                <td class="border border-slate-300 p-2">25/07/2026</td>
              </tr>
              <tr>
                <td class="border border-slate-300 p-2">Viết tài liệu API & Phân tích</td>
                <td class="border border-slate-300 p-2">Thế Hùng</td>
                <td class="border border-slate-300 p-2">29/07/2026</td>
              </tr>
            </tbody>
          </table>

          <p class="text-slate-400 text-xs italic mt-6">Bắt đầu trải nghiệm bằng cách tạo một ghi chú mới ở Sidebar hoặc nhấn biểu tượng Microphone bên phải để thu âm cuộc họp của bạn!</p>
        `,
        folderId: null,
        tags: ["huong-dan", "welcome"],
        createdAt: Date.now(),
        updatedAt: Date.now(),
        isFavorite: true
      };

      await setDoc(doc(db, "users", uid, "notes", onboardingNoteId), onboardingNote);
      setActiveNoteId(onboardingNoteId);

      // Create a default folder
      const folderId = "folder-co-ban";
      const defaultFolder: Folder = {
        id: folderId,
        name: "Công việc chính",
        color: "bg-blue-500",
        createdAt: Date.now()
      };
      await setDoc(doc(db, "users", uid, "folders", folderId), defaultFolder);

    } catch (e) {
      console.error("Failed to seed initial data:", e);
    }
  };

  // Create note
  const handleCreateNote = async (folderId: string | null = null) => {
    if (!user) return;
    const newId = `note-${Date.now()}`;
    const newNote: Note = {
      id: newId,
      title: "Ghi chú chưa đặt tên",
      content: "<p><br></p>",
      folderId: folderId || null,
      tags: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isFavorite: false
    };

    if (user.uid === "guest-user") {
      const updatedNotes = [newNote, ...notes];
      setNotes(updatedNotes);
      localStorage.setItem("smart-note-guest-notes", JSON.stringify(updatedNotes));
      setActiveNoteId(newId);
      return;
    }

    try {
      await setDoc(doc(db, "users", user.uid, "notes", newId), newNote);
      setActiveNoteId(newId);
    } catch (e) {
      console.error("Error creating note:", e);
    }
  };

  // Create folder
  const handleCreateFolder = async (name: string, color: string) => {
    if (!user) return;
    const newId = `folder-${Date.now()}`;
    const newFolder: Folder = {
      id: newId,
      name,
      color,
      createdAt: Date.now()
    };

    if (user.uid === "guest-user") {
      const updatedFolders = [newFolder, ...folders];
      setFolders(updatedFolders);
      localStorage.setItem("smart-note-guest-folders", JSON.stringify(updatedFolders));
      return;
    }

    try {
      await setDoc(doc(db, "users", user.uid, "folders", newId), newFolder);
    } catch (e) {
      console.error("Error creating folder:", e);
    }
  };

  // Save note fields
  const handleSaveNote = async (updatedFields: Partial<Note>) => {
    if (!user || !activeNoteId) return;

    if (user.uid === "guest-user") {
      const updatedNotes = notes.map((note) => {
        if (note.id === activeNoteId) {
          return {
            ...note,
            ...updatedFields,
            updatedAt: Date.now()
          };
        }
        return note;
      });
      setNotes(updatedNotes);
      localStorage.setItem("smart-note-guest-notes", JSON.stringify(updatedNotes));
      return;
    }

    try {
      const noteRef = doc(db, "users", user.uid, "notes", activeNoteId);
      await setDoc(noteRef, updatedFields, { merge: true });
    } catch (e) {
      console.error("Error saving note fields:", e);
      throw e;
    }
  };

  // Delete note
  const handleDeleteNote = async (id: string) => {
    if (!user) return;

    if (user.uid === "guest-user") {
      const remaining = notes.filter(n => n.id !== id);
      setNotes(remaining);
      localStorage.setItem("smart-note-guest-notes", JSON.stringify(remaining));
      if (activeNoteId === id) {
        setActiveNoteId(remaining.length > 0 ? remaining[0].id : null);
      }
      return;
    }

    try {
      await deleteDoc(doc(db, "users", user.uid, "notes", id));
      if (activeNoteId === id) {
        const remaining = notes.filter(n => n.id !== id);
        setActiveNoteId(remaining.length > 0 ? remaining[0].id : null);
      }
    } catch (e) {
      console.error("Error deleting note:", e);
    }
  };

  // Call server-side Gemini AI API to analyze transcript
  const handleAnalyzeTranscript = async (rawTextToAnalyze: string) => {
    if (!rawTextToAnalyze.trim()) return;

    setAiAnalysisResult(null);
    setAiError(null);
    setAiAnalyzing(true);
    setIsAIModalOpen(true);

    const userApiKey = localStorage.getItem("gemini_api_key") || "";

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ 
          transcript: rawTextToAnalyze,
          customApiKey: userApiKey
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Lỗi từ máy chủ: ${response.status}`);
      }

      const result: AIAnalysisResult = await response.json();
      setAiAnalysisResult(result);

      // Automatically store this raw transcript and analyzed Markdown onto the active note for persistence!
      if (activeNoteId) {
        await handleSaveNote({
          transcript: rawTextToAnalyze,
          analysis: result.rawMarkdown
        });
      }

    } catch (e: any) {
      console.error("AI analysis failed:", e);
      setAiError(e.message || "Không thể kết nối đến máy chủ AI.");
    } finally {
      setAiAnalyzing(false);
    }
  };

  // Triggered from "Phân tích AI" button on note topbar
  const handleAnalyzeNoteBody = (noteToAnalyze: Note) => {
    // Clear out HTML tags for pure text analysis
    const pureText = noteToAnalyze.content.replace(/<[^>]*>/g, " ").trim();
    handleAnalyzeTranscript(pureText);
  };

  // Inserts Gemini meeting minutes right inside active note editor HTML!
  const handleInsertAIResult = async (rawMarkdown: string) => {
    if (!activeNoteId) return;
    const formattedHtml = markdownToHtml(rawMarkdown);
    const activeNote = notes.find(n => n.id === activeNoteId);
    if (!activeNote) return;

    const nextContent = activeNote.content + "<hr class='my-6 border-slate-200' />" + formattedHtml;
    await handleSaveNote({ content: nextContent });
    
    // Refresh visual contentEditable
    const editorEl = document.getElementById("rich-editor");
    if (editorEl) {
      editorEl.innerHTML = nextContent;
    }
  };

  // Creates an entirely new note populated with the Gemini meeting minutes
  const handleSaveAIAsNewNote = async (rawMarkdown: string, noteTitle: string) => {
    if (!user) return;
    const formattedHtml = markdownToHtml(rawMarkdown);
    const newId = `note-${Date.now()}`;
    const newNote: Note = {
      id: newId,
      title: noteTitle,
      content: formattedHtml,
      folderId: selectedFolderId || null,
      tags: ["bien-ban", "ai-analysis"],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isFavorite: false,
      analysis: rawMarkdown
    };

    if (user.uid === "guest-user") {
      const updatedNotes = [newNote, ...notes];
      setNotes(updatedNotes);
      localStorage.setItem("smart-note-guest-notes", JSON.stringify(updatedNotes));
      setActiveNoteId(newId);
      return;
    }

    try {
      await setDoc(doc(db, "users", user.uid, "notes", newId), newNote);
      setActiveNoteId(newId);
    } catch (e) {
      console.error("Failed to create analyzed note:", e);
    }
  };

  // Append transcribed microphone speech to active editor position
  const handleAppendTranscriptToEditor = (text: string, isStream?: boolean) => {
    const editorEl = document.getElementById("rich-editor");
    if (editorEl) {
      editorEl.focus();
      
      if (!isStream) {
        // Select the end of the text
        const range = document.createRange();
        range.selectNodeContents(editorEl);
        range.collapse(false); // collapse to end
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(range);
        }
      }

      // Insert text as structured paragraph or plain inline text stream
      const appendHtml = isStream ? `${text} ` : `<p class="my-2">${text}</p><p><br></p>`;
      document.execCommand("insertHTML", false, appendHtml);
      
      // Update local storage
      const activeNote = notes.find(n => n.id === activeNoteId);
      if (activeNote) {
        const nextContent = editorEl.innerHTML;
        handleSaveNote({ content: nextContent });
      }
    }
  };

  const handleSignOut = async () => {
    if (confirm("Bạn muốn đăng xuất khỏi tài khoản ghi chú này?")) {
      try {
        localStorage.removeItem("smart-note-guest-session");
        setUser(null);
        await signOut(auth);
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Loading screen
  if (authLoading) {
    return (
      <div className="w-screen h-screen flex flex-col items-center justify-center bg-slate-900 text-white gap-4">
        <div className="w-10 h-10 border-4 border-slate-700 border-t-blue-500 rounded-full animate-spin"></div>
        <p className="text-xs text-slate-400 font-bold tracking-wider uppercase">Đang đồng bộ cơ sở dữ liệu Cloud...</p>
      </div>
    );
  }

  // Not authenticated screen (Auth modal overlay)
  if (!user) {
    return (
      <div className="w-screen h-screen bg-slate-950 flex items-center justify-center">
        <AuthModal 
          onSuccess={() => {}} 
          onSelectGuestMode={() => {
            localStorage.setItem("smart-note-guest-session", "true");
            setUser({
              uid: "guest-user",
              email: null,
              displayName: "Khách Demo",
              isAnonymous: true
            });
          }}
        />
      </div>
    );
  }

  // Active note lookup
  const activeNote = notes.find(n => n.id === activeNoteId);

  // Get unique tags for quick drop-down suggestions
  const availableTags = Array.from(new Set(notes.flatMap(n => n.tags || []))).filter(Boolean) as string[];

  return (
    <div className="w-screen h-screen flex flex-col md:flex-row overflow-hidden bg-slate-100 antialiased" style={{ fontFamily: "'Inter', sans-serif" }}>
      
      {/* 1. SIDEBAR WITH MOBILE OVERLAY */}
      <div className={`
        fixed inset-y-0 left-0 z-40 transition-transform duration-300 transform md:relative md:translate-x-0 md:z-auto shrink-0 h-full
        ${isSidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
      `}>
        <Sidebar
          notes={notes}
          folders={folders}
          activeNoteId={activeNoteId}
          onSelectNote={(id) => {
            setActiveNoteId(id);
            setIsSidebarOpen(false); // Close sidebar on mobile
          }}
          onCreateNote={(folderId) => {
            handleCreateNote(folderId);
            setIsSidebarOpen(false); // Close sidebar on mobile
          }}
          onCreateFolder={handleCreateFolder}
          selectedFolderId={selectedFolderId}
          onSelectFolder={setSelectedFolderId}
          selectedTag={selectedTag}
          onSelectTag={setSelectedTag}
          selectedFavoriteOnly={selectedFavoriteOnly}
          onSelectFavoriteOnly={setSelectedFavoriteOnly}
          user={user}
          onSignOut={handleSignOut}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onCloseSidebar={() => setIsSidebarOpen(false)}
        />
      </div>

      {/* Sidebar Overlay for Mobile */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-30 md:hidden transition-opacity duration-300"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* 2. MAIN WORKSPACE / EDITOR */}
      <div className="flex-1 flex flex-col min-w-0 bg-white relative h-0 md:h-full overflow-hidden">
        {/* Mobile Top Header */}
        <div className="md:hidden flex items-center justify-between px-4 py-3 bg-slate-900 text-slate-100 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-300 hover:text-white cursor-pointer"
              title="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-indigo-500 to-blue-600 flex items-center justify-center font-bold text-white text-[11px]">
                S
              </div>
              <h1 className="font-bold text-xs tracking-wide">Smart Note AI</h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {activeNote && (
              <button
                type="button"
                onClick={() => handleAnalyzeNoteBody(activeNote)}
                disabled={aiAnalyzing || !activeNote.content.replace(/<[^>]*>/g, "").trim().length}
                className="p-1.5 hover:bg-slate-800 rounded-lg text-indigo-400 disabled:opacity-40 cursor-pointer"
                title="Phân tích AI"
              >
                <Sparkles className="w-4 h-4 animate-pulse" />
              </button>
            )}
            
            <button
              type="button"
              onClick={() => setIsVoicePanelOpen(!isVoicePanelOpen)}
              className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                isVoicePanelOpen 
                  ? "bg-rose-500/20 text-rose-400" 
                  : "hover:bg-slate-800 text-rose-400"
              }`}
              title="Ghi âm"
            >
              <Mic className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 cursor-pointer"
              title="Cài đặt"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {activeNote ? (
          <NoteEditor
            note={activeNote}
            folders={folders}
            availableTags={availableTags}
            onSave={handleSaveNote}
            onDelete={handleDeleteNote}
            onAnalyze={handleAnalyzeNoteBody}
            isAnalyzing={aiAnalyzing}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center bg-slate-50/50">
            <div className="p-4 bg-white border border-slate-100 rounded-3xl shadow-xl max-w-sm mb-6 relative">
              <FileText className="w-12 h-12 text-slate-300 mx-auto" />
              <div className="absolute -top-1 -right-1 bg-blue-500 text-white rounded-full p-1 shadow-md">
                <Sparkles className="w-4 h-4 animate-pulse" />
              </div>
            </div>
            <h3 className="text-slate-800 font-bold text-lg mb-2">Không có ghi chú nào được chọn</h3>
            <p className="text-slate-500 text-sm max-w-xs leading-relaxed mb-6">
              Chọn một ghi chú ở menu bên trái hoặc bắt đầu tạo một ghi chú trống mới để lưu trữ suy nghĩ của bạn.
            </p>
            <button
              id="empty-workspace-create-btn"
              type="button"
              onClick={() => handleCreateNote(selectedFolderId)}
              className="py-2 px-5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all shadow-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Bắt đầu soạn thảo</span>
            </button>
          </div>
        )}
      </div>

      {/* 3. VOICE RECORDING DRAWER (COLLAPSIBLE BOTTOM PANEL ON MOBILE, SIDE PANEL ON DESKTOP) */}
      <div 
        className="transition-all duration-300 shrink-0 overflow-hidden bg-slate-950 border-t md:border-t-0 md:border-l border-slate-800"
        style={{ 
          width: isMobile ? "100%" : (isVoicePanelOpen ? "320px" : "0px"),
          height: isMobile ? (isVoicePanelOpen ? "38vh" : "0px") : "100%"
        }}
      >
        <div className="w-full md:w-[320px] md:min-w-[320px] h-full p-3 md:p-4 flex flex-col overflow-y-auto">
          {/* Mobile panel close header */}
          <div className="md:hidden flex justify-between items-center mb-3 pb-2 border-b border-slate-800">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">Đàm thoại & Ghi âm</span>
            <button
              type="button"
              onClick={() => setIsVoicePanelOpen(false)}
              className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <VoiceRecorder
            onTranscriptReady={handleAnalyzeTranscript}
            onAppendToNote={handleAppendTranscriptToEditor}
            activeNoteTitle={activeNote ? activeNote.title : ""}
          />

          {/* Quick instructions inside drawer - Hidden on mobile to save space */}
          {!isMobile && (
            <div className="mt-6 bg-slate-900/40 border border-slate-800/80 rounded-xl p-4 text-[11px] text-slate-400 space-y-2.5">
              <h4 className="font-bold text-slate-300 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-blue-400" />
                Hướng dẫn nhanh:
              </h4>
              <p className="leading-relaxed">
                1. Bấm <strong>"Bắt đầu ghi âm"</strong> và bắt đầu thảo luận cuộc họp. Văn bản dịch trực tiếp sẽ hiển thị.
              </p>
              <p className="leading-relaxed">
                2. Nhấn <strong>"Chèn vào ghi chú"</strong> để tự động đưa văn bản thảo luận vừa thu vào bên dưới nội dung đang soạn thảo.
              </p>
              <p className="leading-relaxed">
                3. Nhấn <strong>"Phân tích AI cuộc họp"</strong> để Gemini phân tích sâu cuộc họp, lập tóm tắt và phân công công việc.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Voice Panel Overlay removed for mobile side-by-side split screen */}

      {/* Handle open/close toggle handle for Voice panel - visible on desktop */}
      <button
        id="voice-panel-toggle"
        type="button"
        onClick={() => setIsVoicePanelOpen(!isVoicePanelOpen)}
        className="hidden md:flex absolute right-4 bottom-4 z-10 w-9 h-9 rounded-full bg-slate-900 hover:bg-slate-850 border border-slate-850 text-slate-400 hover:text-white items-center justify-center shadow-2xl transition-all cursor-pointer"
        title={isVoicePanelOpen ? "Thu gọn thanh ghi âm" : "Mở rộng thanh ghi âm"}
      >
        {isVoicePanelOpen ? (
          <ChevronRight className="w-5 h-5" />
        ) : (
          <Mic className="w-5 h-5 text-rose-500 animate-pulse" />
        )}
      </button>

      {/* 4. MODALS */}
      <AIAnalysisModal
        isOpen={isAIModalOpen}
        onClose={() => setIsAIModalOpen(false)}
        result={aiAnalysisResult}
        loading={aiAnalyzing}
        error={aiError}
        onInsert={handleInsertAIResult}
        onSaveAsNew={handleSaveAIAsNewNote}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSaveSettings={(apiKey, defaultLang) => {
          // Dispatch custom event to notify components about the settings updates
          window.dispatchEvent(new CustomEvent("settings-updated", { detail: { apiKey, defaultLang } }));
        }}
      />

    </div>
  );
}
