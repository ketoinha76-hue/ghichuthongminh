import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// API route to analyze meeting notes
app.post("/api/analyze", async (req: express.Request, res: express.Response) => {
  try {
    const { transcript, customApiKey } = req.body;
    if (!transcript || typeof transcript !== "string") {
      res.status(400).json({ error: "Transcript is required" });
      return;
    }

    const apiKey = customApiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(400).json({ error: "Vui lòng cấu hình GEMINI_API_KEY trong Cài đặt hoặc trên máy chủ." });
      return;
    }

    const ai = new GoogleGenAI({ apiKey });
    
    const prompt = `Bạn là một trợ lý thư ký chuyên nghiệp chuyên biên soạn biên bản cuộc họp từ đoạn hội thoại ghi âm thô.
Hãy phân tích đoạn hội thoại (transcript) sau đây và biên soạn lại thành một biên bản cuộc họp chuyên nghiệp bằng tiếng Việt.

Nội dung đoạn hội thoại:
"${transcript}"

Hãy xuất kết quả dưới dạng JSON theo đúng schema được yêu cầu:
- summary: Tóm tắt nội dung chính ngắn gọn, súc tích (1-2 câu).
- keyPoints: Danh sách các điểm thảo luận nổi bật được nhắc đến trong cuộc họp.
- decisions: Danh sách các quyết định hoặc thống nhất đã được đưa ra trong cuộc họp.
- actionItems: Danh sách các hành động cần làm (action items), mỗi phần tử gồm:
  - task: mô tả chi tiết công việc cần làm.
  - assignee: tên người phụ trách công việc đó (nếu không rõ hoặc chưa phân công, hãy ghi "Chưa phân công" hoặc "Tất cả").
- rawMarkdown: Một bản biên bản cuộc họp hoàn chỉnh, chuyên nghiệp được định dạng bằng Markdown đẹp mắt, bao gồm đầy đủ các đề mục lớn như:
  # BIÊN BẢN CUỘC HỌP CHI TIẾT
  ## 1. Tóm tắt cuộc họp
  ## 2. Các nội dung thảo luận chính
  ## 3. Quyết định đã thống nhất
  ## 4. Kế hoạch hành động & Phân công nhiệm vụ (trình bày dưới dạng bảng Markdown)
  Vui lòng viết toàn bộ nội dung bằng tiếng Việt, giọng điệu chuyên nghiệp, khách quan.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            summary: { type: "STRING" },
            keyPoints: { 
              type: "ARRAY", 
              items: { type: "STRING" }
            },
            decisions: { 
              type: "ARRAY", 
              items: { type: "STRING" }
            },
            actionItems: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  task: { type: "STRING" },
                  assignee: { type: "STRING" }
                },
                required: ["task", "assignee"]
              }
            },
            rawMarkdown: { type: "STRING" }
          },
          required: ["summary", "keyPoints", "decisions", "actionItems", "rawMarkdown"]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response from Gemini API");
    }

    const result = JSON.parse(text);
    res.json(result);

  } catch (error: any) {
    console.error("AI Analysis Error:", error);
    res.status(500).json({ error: error.message || "Failed to analyze transcript" });
  }
});

// Setup Vite Dev Server / Static Files
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
