import React, { useState, useRef, useEffect } from "react";
import { FaceAnalysisResult, ChatMessage } from "../types";
import { Sparkles, MessageSquare, Send, Bot, Smile, HelpCircle, Activity, Heart, ShieldAlert, BadgeInfo } from "lucide-react";

interface AIStylistPanelProps {
  currentCanvasImage: string | null;
  faceAnalysis: FaceAnalysisResult | null;
  onAnalysisComplete: (result: FaceAnalysisResult) => void;
}

export default function AIStylistPanel({
  currentCanvasImage,
  faceAnalysis,
  onAnalysisComplete,
}: AIStylistPanelProps) {
  const [activeTab, setActiveTab] = useState<"analysis" | "chat">("analysis");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "model",
      content:
        "Xin chào! Tôi là **Stylist AI** thuộc Salon Tóc Thần Kỳ. Chọn một dáng mặt hoặc tải ảnh của bạn lên, rồi tôi sẽ giúp bạn phân tích tỉ mỉ và đưa ra những lời khuyên tạo kiểu chuẩn mực nhất nhé! Bạn muốn hỏi gì tôi hôm nay nào?",
      timestamp: new Date(),
    },
  ]);
  const [userInput, setUserInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isChatLoading]);

  // Execute Face Analysis
  const handleAnalyzeFace = async () => {
    if (!currentCanvasImage) {
      setAnalysisError("Vui lòng đợi ảnh chân dung được tải hoàn toàn.");
      return;
    }

    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const response = await fetch("/api/analyze-face", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: currentCanvasImage }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Gặp lỗi khi phân tích ảnh");
      }

      const data: FaceAnalysisResult = await response.json();
      onAnalysisComplete(data);

      // Inject analysis results into chat as stylist feedback
      const feedbackMsg: ChatMessage = {
        id: `analysis-feedback-${Date.now()}`,
        role: "model",
        content: `🎉 **Đã hoàn tất phân tích dáng mặt của bạn bằng AI!**
- **Dáng khuôn mặt:** \`${data.faceShape}\`
- **Màu da & Nhuộm:** ${data.skinTone}
- **Vùng trán:** ${data.foreheadWidth}
- **Xương quai hàm:** ${data.jawline}

Tôi khuyên bạn nên thử các kiểu tóc như **${data.recommendedStyles.map((s) => s.name).join(", ")}**.
Hãy hỏi tôi bất cứ chi tiết nào về cách sấy tạo kiểu hay chăm sóc nhé!`,
        timestamp: new Date(),
      };
      setChatMessages((prev) => [...prev, feedbackMsg]);
      setActiveTab("analysis"); // Show results immediately
    } catch (err: any) {
      console.error(err);
      setAnalysisError(
        err.message || "Không thể kết nối máy chủ phân tích. Bạn hãy vui lòng kiểm tra kết nối mạng và thử lại."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Send Chat Message
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || userInput).trim();
    if (!text || isChatLoading) return;

    if (!textToSend) setUserInput("");

    // Add User Message
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date(),
    };
    setChatMessages((prev) => [...prev, userMsg]);
    setIsChatLoading(true);

    try {
      // Keep only last 10 messages for context size safety
      const recentHistory = chatMessages.slice(-10).map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

      const response = await fetch("/api/stylist-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: recentHistory,
          faceAnalysis: faceAnalysis || undefined,
        }),
      });

      if (!response.ok) {
        throw new Error("Lỗi kết nối Stylist AI");
      }

      const data = await response.json();

      const modelMsg: ChatMessage = {
        id: `model-${Date.now()}`,
        role: "model",
        content: data.reply,
        timestamp: new Date(),
      };
      setChatMessages((prev) => [...prev, modelMsg]);
    } catch (err: any) {
      console.error(err);
      const errMsg: ChatMessage = {
        id: `error-${Date.now()}`,
        role: "model",
        content: "Hệ thống Stylist AI đang bảo trì một chút, tôi sẽ trả lời bạn sớm nhất nhé!",
        timestamp: new Date(),
      };
      setChatMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Quick preset questions
  const presetQuestions = [
    "Dáng mặt tròn thì hợp màu nhuộm khói sáng không?",
    "Chỉ tôi cách sấy phồng phom tóc Mullet tại nhà",
    "Trán cao rộng làm sao cắt tóc che khuyết điểm?",
    "Làm sao để giữ màu nhuộm lâu phai?",
  ];

  return (
    <div className="flex flex-col w-full h-full bg-white/5 border border-white/10 rounded-3xl overflow-hidden shadow-xl">
      {/* Tabs Menu Header */}
      <div className="flex border-b border-white/10 bg-black/20">
        <button
          onClick={() => setActiveTab("analysis")}
          className={`flex-1 py-3.5 px-4 text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition-all ${
            activeTab === "analysis"
              ? "text-[#FF2D95] border-[#FF2D95] bg-white/5"
              : "text-white/40 border-transparent hover:text-white/80 hover:bg-white/5"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" /> Phân Tích Dáng Mặt AI
        </button>
        <button
          onClick={() => setActiveTab("chat")}
          className={`flex-1 py-3.5 px-4 text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition-all ${
            activeTab === "chat"
              ? "text-[#FF2D95] border-[#FF2D95] bg-white/5"
              : "text-white/40 border-transparent hover:text-white/80 hover:bg-white/5"
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" /> Trò Chuyện Stylist AI
        </button>
      </div>

      {/* Tabs Content */}
      <div className="flex-1 p-5 overflow-y-auto max-h-[550px] min-h-[420px] custom-scrollbar">
        {activeTab === "analysis" ? (
          <div className="space-y-5">
            {/* Action Card if no analysis exists */}
            {!faceAnalysis ? (
              <div className="text-center py-8 px-4 space-y-4">
                <div className="w-16 h-16 rounded-full bg-gradient-to-r from-[#FF2D95] to-[#7B61FF] flex items-center justify-center mx-auto text-white shadow-lg shadow-pink-500/20">
                  <Bot className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-white">Bạn muốn biết dáng khuôn mặt của mình?</h4>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Bấm nút dưới đây để AI phân tích hình học khuôn mặt và đề xuất màu nhuộm, tỉ lệ tóc thời thượng hợp nhất!
                  </p>
                </div>

                <button
                  onClick={handleAnalyzeFace}
                  disabled={isAnalyzing}
                  className="bg-white text-black hover:bg-[#FF2D95] hover:text-white text-xs font-black uppercase tracking-wider py-3 px-6 rounded-full transition-all shadow-lg disabled:opacity-50 inline-flex items-center gap-2"
                >
                  {isAnalyzing ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                      AI Đang Quét Dáng Mặt...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" /> Quét & Phân Tích Bằng AI
                    </>
                  )}
                </button>

                {analysisError && (
                  <div className="bg-rose-950/20 border border-rose-900/30 rounded-2xl p-3 text-xs text-rose-300 max-w-sm mx-auto">
                    {analysisError}
                  </div>
                )}
              </div>
            ) : (
              /* Analysis results visualization */
              <div className="space-y-6 animate-fade-in">
                {/* Score Summary Banner */}
                <div className="p-4 rounded-2xl bg-[#2D1B4D]/60 border border-[#FF2D95]/20 flex items-center gap-3">
                  <div className="p-2.5 bg-gradient-to-r from-[#FF2D95] to-[#7B61FF] text-white rounded-xl">
                    <Activity className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-[9px] text-white/50 font-bold uppercase tracking-wider">Đặc trưng cấu trúc dạng mặt</h4>
                    <p className="text-base font-black text-white flex items-center gap-1.5 mt-0.5">
                      Dáng Mặt: {faceAnalysis.faceShape}
                    </p>
                  </div>
                </div>

                {/* Facial Attributes Detail Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-white/5 p-3.5 rounded-2xl border border-white/10">
                    <span className="text-[9px] text-white/40 uppercase font-bold tracking-wider">Tông da & Nhuộm</span>
                    <p className="text-xs text-white mt-1 leading-relaxed font-semibold">{faceAnalysis.skinTone}</p>
                  </div>
                  <div className="bg-white/5 p-3.5 rounded-2xl border border-white/10">
                    <span className="text-[9px] text-white/40 uppercase font-bold tracking-wider">Cấu trúc Vùng trán</span>
                    <p className="text-xs text-white mt-1 leading-relaxed font-semibold">{faceAnalysis.foreheadWidth}</p>
                  </div>
                  <div className="bg-white/5 p-3.5 rounded-2xl border border-white/10">
                    <span className="text-[9px] text-white/40 uppercase font-bold tracking-wider">Đường quai hàm</span>
                    <p className="text-xs text-white mt-1 leading-relaxed font-semibold">{faceAnalysis.jawline}</p>
                  </div>
                </div>

                {/* Compatibility Charts */}
                <div className="space-y-3">
                  <h5 className="text-[10px] font-bold uppercase tracking-widest text-white/40 flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-[#FF2D95]" /> Điểm Số Tương Thích Với Kiểu Tóc
                  </h5>
                  <div className="space-y-2.5">
                    {faceAnalysis.compatibilityMap?.map((item, idx) => {
                      const isHigh = item.score >= 85;
                      const textClass = isHigh
                        ? "text-[#FF2D95]"
                        : "text-[#7B61FF]";

                      return (
                        <div key={idx} className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2.5">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-white">{item.styleName}</span>
                            <span className={`font-mono font-black ${textClass}`}>{item.score} Điểm</span>
                          </div>
                          {/* Progress bar wrapper */}
                          <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-[#FF2D95] to-[#7B61FF]" style={{ width: `${item.score}%` }}></div>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-relaxed italic mt-0.5">
                            {item.explanation}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Stylist Top Recommendations */}
                <div className="space-y-3">
                  <h5 className="text-[10px] font-bold uppercase tracking-widest text-white/40 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#FF2D95]" /> Kiểu Tóc Khuyên Dùng Đặc Biệt
                  </h5>
                  <div className="space-y-2">
                    {faceAnalysis.recommendedStyles?.map((style, idx) => (
                      <div key={idx} className="bg-white/5 border border-white/10 p-3.5 rounded-2xl space-y-1">
                        <h6 className="text-xs font-black text-[#FF2D95] uppercase tracking-wider">{style.name}</h6>
                        <p className="text-[11px] text-slate-300 leading-relaxed">{style.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pro Care Tips */}
                <div className="space-y-2 bg-[#2D1B4D]/40 border border-[#FF2D95]/20 rounded-2xl p-4">
                  <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <BadgeInfo className="w-3.5 h-3.5 text-[#FF2D95]" /> Hướng Dẫn Sấy Tạo Kiểu Tại Nhà
                  </h5>
                  <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-300 leading-relaxed">
                    {faceAnalysis.stylingTips?.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>

                {/* Re-analyze Action */}
                <button
                  onClick={handleAnalyzeFace}
                  disabled={isAnalyzing}
                  className="w-full bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold uppercase tracking-wider py-3 rounded-full border border-white/10 transition-colors flex items-center justify-center gap-1.5"
                >
                  {isAnalyzing ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Đang phân tích lại...
                    </>
                  ) : (
                    <>Quét Phân Tích Lại Với Ảnh Mới</>
                  )}
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Interactive Stylist Chat Content */
          <div className="flex flex-col h-full space-y-4">
            {/* Messages display */}
            <div className="flex-1 space-y-3 pr-1">
              {chatMessages.map((msg) => {
                const isModel = msg.role === "model";
                return (
                  <div
                    key={msg.id}
                    className={`flex gap-2.5 max-w-[85%] ${isModel ? "self-start" : "self-end ml-auto"}`}
                  >
                    {isModel && (
                      <div className="w-7 h-7 rounded-full bg-gradient-to-r from-[#FF2D95] to-[#7B61FF] text-white flex items-center justify-center shrink-0 shadow-md">
                        <Bot className="w-4 h-4" />
                      </div>
                    )}
                    <div
                      className={`p-3.5 rounded-3xl text-xs leading-relaxed ${
                        isModel
                          ? "bg-white/5 border border-white/10 text-slate-200 rounded-tl-none"
                          : "bg-gradient-to-r from-[#FF2D95] to-[#7B61FF] text-white rounded-tr-none shadow-md shadow-pink-500/5"
                      }`}
                    >
                      {/* Standard format linebreaks and custom markdown highlight keys */}
                      <p className="whitespace-pre-wrap">
                        {msg.content.split("\n").map((line, i) => (
                          <span key={i}>
                            {line}
                            <br />
                          </span>
                        ))}
                      </p>
                    </div>
                  </div>
                );
              })}

              {isChatLoading && (
                <div className="flex gap-2.5 max-w-[85%] self-start">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-r from-[#FF2D95] to-[#7B61FF] text-white flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="p-3 bg-white/5 border border-white/10 text-slate-400 rounded-3xl rounded-tl-none text-xs flex items-center gap-2">
                    <div className="flex space-x-1.5">
                      <div className="w-1.5 h-1.5 bg-[#FF2D95] rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
                      <div className="w-1.5 h-1.5 bg-[#FF2D95] rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></div>
                      <div className="w-1.5 h-1.5 bg-[#FF2D95] rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></div>
                    </div>
                    Stylist AI đang suy nghĩ...
                  </div>
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Quick Suggestions presets */}
            <div className="space-y-1.5 pt-2">
              <span className="text-[9px] uppercase font-bold tracking-widest text-white/40 flex items-center gap-1">
                <HelpCircle className="w-3 h-3 text-[#7B61FF]" /> Ý tưởng hỏi Stylist
              </span>
              <div className="flex flex-wrap gap-1.5">
                {presetQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(q)}
                    disabled={isChatLoading}
                    className="text-[10px] bg-white/5 text-slate-300 px-3.5 py-1.5 rounded-full border border-white/10 hover:bg-white/10 hover:text-white transition-all text-left truncate max-w-full"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Chat Input box */}
            <div className="flex gap-2 pt-2 border-t border-white/10">
              <input
                type="text"
                placeholder="Đặt câu hỏi với Stylist AI..."
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                disabled={isChatLoading}
                className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#FF2D95] placeholder-slate-500 disabled:opacity-50"
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={!userInput.trim() || isChatLoading}
                className="bg-white text-black hover:bg-[#FF2D95] hover:text-white disabled:opacity-50 p-2.5 rounded-full transition-colors shrink-0 flex items-center justify-center shadow-md"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
