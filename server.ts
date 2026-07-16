import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Set up JSON body parser with a larger limit for base64 images
app.use(express.json({ limit: "25mb" }));

// Initialize Gemini SDK server-side
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Helper to convert base64 data URL to inlineData part for Gemini
function parseBase64Image(dataUrl: string) {
  const matches = dataUrl.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    throw new Error("MIME type hoặc dữ liệu base64 không hợp lệ");
  }
  return {
    mimeType: matches[1],
    data: matches[2],
  };
}

// 1. Endpoint: Phân tích dáng mặt từ ảnh (Face Shape Analysis)
app.post("/api/analyze-face", async (req, res) => {
  try {
    const { image } = req.body;
    if (!image) {
      return res.status(400).json({ error: "Không tìm thấy dữ liệu hình ảnh" });
    }

    const { mimeType, data } = parseBase64Image(image);

    const imagePart = {
      inlineData: {
        mimeType,
        data,
      },
    };

    const promptPart = {
      text: `Bạn là một chuyên gia tạo mẫu tóc và phân tích khuôn mặt hàng đầu châu Á. 
Hãy phân tích hình ảnh khuôn mặt được cung cấp và trả về cấu trúc JSON bằng TIẾNG VIỆT chính xác nhất.
Hãy phân tích trung thực các yếu tố: hình dáng khuôn mặt (Oval, Tròn, Vuông, Trái tim, Kim cương, Dài), màu sắc/tông da phù hợp nhuộm màu ấm hay lạnh, độ rộng trán, đường nét quai hàm, gợi ý kiểu tóc thời thượng cùng lý do, lời khuyên tạo mẫu và độ tương thích với một số kiểu tóc.`,
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [imagePart, promptPart],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            faceShape: {
              type: Type.STRING,
              description: "Hình dáng khuôn mặt (Trái xoan, Tròn, Vuông, Trái tim, Kim cương, Dài)",
            },
            skinTone: {
              type: Type.STRING,
              description: "Mô tả tông da và lời khuyên nhóm màu tóc nhuộm phù hợp nhất",
            },
            foreheadWidth: {
              type: Type.STRING,
              description: "Đánh giá về phần trán (cao, rộng, hẹp, cân đối)",
            },
            jawline: {
              type: Type.STRING,
              description: "Nhận xét đường nét quai hàm (thanh thoát, vuông vức, tròn trịa)",
            },
            recommendedStyles: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "Tên kiểu tóc (ví dụ: Wolf Cut, Layer, Curtain Bangs, Undercut...)" },
                  reason: { type: Type.STRING, description: "Lý do kiểu tóc này lại cực kỳ hợp với dáng mặt này" },
                },
                required: ["name", "reason"],
              },
            },
            stylingTips: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3-4 mẹo chăm sóc, tạo phồng, sấy tóc hoặc dùng gel tại nhà",
            },
            compatibilityMap: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  styleName: { type: Type.STRING },
                  score: { type: Type.INTEGER, description: "Điểm độ hợp từ 0 đến 100" },
                  explanation: { type: Type.STRING, description: "Giải thích ngắn gọn lý do cho điểm số này" },
                },
                required: ["styleName", "score", "explanation"],
              },
            },
          },
          required: [
            "faceShape",
            "skinTone",
            "foreheadWidth",
            "jawline",
            "recommendedStyles",
            "stylingTips",
            "compatibilityMap",
          ],
        },
      },
    });

    if (!response.text) {
      throw new Error("Không nhận được phản hồi phân tích từ AI");
    }

    const result = JSON.parse(response.text.trim());
    return res.json(result);
  } catch (error: any) {
    console.error("Lỗi phân tích khuôn mặt:", error);
    return res.status(500).json({ error: error.message || "Lỗi máy chủ khi phân tích khuôn mặt" });
  }
});

// 2. Endpoint: Tư vấn kiểu tóc trực tiếp (AI Stylist Chatbot)
app.post("/api/stylist-chat", async (req, res) => {
  try {
    const { message, history, faceAnalysis } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Không tìm thấy nội dung tin nhắn" });
    }

    const systemInstruction = `Bạn là "Stylist AI" - Nhà thiết kế và tư vấn kiểu tóc ảo thời thượng, vui vẻ, tận tâm và vô cùng am hiểu thời trang tóc.
Công việc của bạn là trò chuyện, tư vấn kiểu tóc, hướng dẫn nhuộm màu, chăm sóc tóc hư tổn và trả lời mọi thắc mắc của khách hàng bằng tiếng Việt cực kỳ tự nhiên và duyên dáng.
${
  faceAnalysis
    ? `Khách hàng hiện tại có dáng mặt: ${faceAnalysis.faceShape}, tông da: ${faceAnalysis.skinTone}, trán: ${faceAnalysis.foreheadWidth}, hàm: ${faceAnalysis.jawline}. Các kiểu tóc hợp nhất với họ bao gồm: ${faceAnalysis.recommendedStyles?.map((s: any) => s.name).join(", ")}.`
    : "Khách hàng chưa phân tích khuôn mặt ảo, hãy khuyến khích họ chọn một khuôn mặt mẫu hoặc tải ảnh chân dung lên để bạn phân tích chính xác nhất."
}
Luôn đưa ra câu trả lời ngắn gọn, giàu năng lượng, bố cục rõ ràng với các đầu dòng nếu cần thiết.`;

    // Format chat history correctly for @google/genai SDK
    // Structure: { role: "user" | "model", parts: [{ text: "..." }] }
    const formattedHistory = (history || []).map((msg: any) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content || "" }],
    }));

    const chat = ai.chats.create({
      model: "gemini-3.5-flash",
      history: formattedHistory,
      config: {
        systemInstruction,
        temperature: 0.8,
      },
    });

    const response = await chat.sendMessage({ message });
    return res.json({ reply: response.text });
  } catch (error: any) {
    console.error("Lỗi trò chuyện Stylist AI:", error);
    return res.status(500).json({ error: error.message || "Lỗi máy chủ khi kết nối Stylist AI" });
  }
});

// 3. Endpoint Premium: Ghép tóc chân thực bằng AI (Premium AI Transform - Gemini 3.1 Flash Lite Image)
app.post("/api/transform-hair-ai", async (req, res) => {
  try {
    const { image, hairstyle, color } = req.body;
    if (!image || !hairstyle) {
      return res.status(400).json({ error: "Thiếu dữ liệu ảnh gốc hoặc kiểu tóc yêu cầu" });
    }

    const { mimeType, data } = parseBase64Image(image);

    const imagePart = {
      inlineData: {
        mimeType,
        data,
      },
    };

    const promptText = `Please edit this portrait image to change the person's hair to a trendiest high-quality "${hairstyle}" hairstyle with ${
      color || "natural brown"
    } hair color. Ensure the face remains identical to the original image and only the hair is realistically styled and dyed. The transition at the hairline and shoulders must look professional and natural, output the modified person.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-lite-image",
      contents: [
        imagePart,
        { text: promptText },
      ],
      config: {
        imageConfig: {
          aspectRatio: "1:1",
        },
      },
    });

    let generatedBase64 = "";
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          generatedBase64 = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }
    }

    if (!generatedBase64) {
      throw new Error("Không thể tạo được hình ảnh tóc mới từ AI. Vui lòng sử dụng bộ thử tóc Canvas cực chuẩn ở trên!");
    }

    return res.json({ resultImage: generatedBase64 });
  } catch (error: any) {
    console.error("Lỗi biến đổi ảnh bằng AI:", error);
    return res.status(500).json({
      error:
        error.message ||
        "Tính năng biến đổi tóc bằng AI thực tế tạm thời bận hoặc yêu cầu quyền cấu hình. Bạn hãy tiếp tục thử nghiệm tự do bằng Canvas nhé!",
    });
  }
});

// Setup development server or production build static serve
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
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
