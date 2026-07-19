export interface Note {
  id: string;
  title: string;
  content: string; // HTML content from rich text editor
  folderId: string | null;
  tags: string[];
  createdAt: number;
  updatedAt: number;
  transcript?: string; // Raw speech-to-text transcript if recorded
  analysis?: string; // AI generated summary/minutes if analyzed
  isFavorite: boolean;
}

export interface Folder {
  id: string;
  name: string;
  color: string; // Tailwind color class name, e.g. 'bg-blue-500' or hex
  createdAt: number;
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  isAnonymous: boolean;
}

export interface AIAnalysisResult {
  summary: string;
  keyPoints: string[];
  decisions: string[];
  actionItems: { task: string; assignee: string }[];
  rawMarkdown: string; // Entire compiled beautiful markdown text
}
