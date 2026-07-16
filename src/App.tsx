import React, { useState } from "react";
import { Hairstyle, FaceModel, HairColor, FaceAnalysisResult } from "./types";
import HairCanvas from "./components/HairCanvas";
import WebcamCapture from "./components/WebcamCapture";
import AIStylistPanel from "./components/AIStylistPanel";
import { Sparkles, Scissors, Palette, Flame, ShieldCheck, Heart, Info, ArrowRight, UserCheck } from "lucide-react";

// 1. DATASETS
const faceModels: FaceModel[] = [
  {
    id: "female_oval",
    name: "Mẫu Nữ - Trái Xoan",
    gender: "female",
    imagePath: "/src/assets/images/female_model_oval_1784192883299.jpg",
    faceShape: "Trái xoan (Oval)",
    description: "Khung mặt chuẩn tỉ lệ vàng, thích hợp với hầu hết mọi kiểu tóc bồng bềnh.",
  },
  {
    id: "male_square",
    name: "Mẫu Nam - Góc Cạnh",
    gender: "male",
    imagePath: "/src/assets/images/male_model_square_1784192901275.jpg",
    faceShape: "Vuông góc cạnh",
    description: "Quai hàm vuông chữ điền mạnh mẽ, hợp với các kiểu tóc undercut hay hai khối.",
  },
];

const hairstyles: Hairstyle[] = [
  {
    id: "wolf_cut",
    name: "hair_wolf_cut",
    vietnameseName: "Wolf Cut Phá Cách",
    gender: "unisex",
    imagePath: "/src/assets/images/hair_wolf_cut_1784192925619.jpg",
    description: "Cắt đuôi sư tử ôm nhẹ cổ, tôn gò má và tạo chiều sâu cho khuôn mặt cá tính.",
    difficulty: "Khó",
    tags: ["Cá tính", "Nhật & Hàn", "Tạo phồng"],
  },
  {
    id: "korean_two_block",
    name: "hair_korean_two_block",
    vietnameseName: "Korean Two-Block",
    gender: "male",
    imagePath: "/src/assets/images/hair_korean_two_block_1784192939177.jpg",
    description: "Cạo sát hai bên, phần trên cắt layer bồng bềnh bám phom lãng tử thanh lịch.",
    difficulty: "Dễ",
    tags: ["Hàn Quốc", "Học đường", "Thanh lịch"],
  },
  {
    id: "long_wavy",
    name: "hair_long_wavy",
    vietnameseName: "Sóng Nước Bồng Bềnh",
    gender: "female",
    imagePath: "/src/assets/images/hair_long_wavy_1784192953086.jpg",
    description: "Lọn tóc xoăn dài bồng bềnh, quyến rũ, che đi xương quai hàm thô và tăng sự nữ tính.",
    difficulty: "Trung bình",
    tags: ["Quyến rũ", "Xoăn nhẹ", "Tiệc tùng"],
  },
  {
    id: "mullet",
    name: "hair_mullet",
    vietnameseName: "Mullet Hiện Đại",
    gender: "unisex",
    imagePath: "/src/assets/images/hair_mullet_1784192967622.jpg",
    description: "Tóc đuôi tôm cổ điển phá cách, tạo điểm nhấn nghệ sĩ độc đáo ở phía sau gáy.",
    difficulty: "Khó",
    tags: ["Chất chơi", "Lãng tử", "Độc lạ"],
  },
  {
    id: "curtain_bangs",
    name: "hair_curtain_bangs",
    vietnameseName: "Curtain Bangs (Mái Bay)",
    gender: "female",
    imagePath: "/src/assets/images/hair_curtain_bangs_1784193048334.jpg",
    description: "Mái bay dịu dàng uốn lượn rẽ ngôi giữa, giúp thu nhỏ khuôn mặt tròn trịa vô cùng tự nhiên.",
    difficulty: "Dễ",
    tags: ["Dịu dàng", "Dễ phối", "Công sở"],
  },
  {
    id: "undercut",
    name: "hair_undercut",
    vietnameseName: "Slickback Undercut",
    gender: "male",
    imagePath: "/src/assets/images/hair_undercut_1784193059967.jpg",
    description: "Cắt sát gọn gàng hai bên gáy, vuốt ngược mái lên bằng sáp tạo nét nam tính, lịch lãm phong trần.",
    difficulty: "Trung bình",
    tags: ["Lịch lãm", "Mát mẻ", "Mạnh mẽ"],
  },
  {
    id: "pixie_cut",
    name: "hair_pixie_cut",
    vietnameseName: "Pixie Tomboy Đột Phá",
    gender: "female",
    imagePath: "/src/assets/images/hair_pixie_cut_1784193075041.jpg",
    description: "Kiểu tóc ngắn ngủn ôm sát đầu đầy năng động, trẻ trung, cá tính rực cháy đột phá giới hạn.",
    difficulty: "Khó",
    tags: ["Năng động", "Giải nhiệt", "Táo bạo"],
  },
];

const hairColors: HairColor[] = [
  { id: "natural_black", name: "Đen Tự Nhiên", hex: "#1a1a1a", type: "natural", description: "Vẻ đẹp nguyên bản truyền thống thanh lịch" },
  { id: "chocolate_brown", name: "Nâu Chocolate", hex: "#4a3728", type: "natural", description: "Tông màu ấm dịu dàng tôn mọi nước da" },
  { id: "platinum_blonde", name: "Vàng Bạch Kim", hex: "#e5cbb4", type: "trendy", description: "Màu tóc nổi loạn chuẩn thần tượng K-Pop" },
  { id: "lavender_purple", name: "Tím Lavender", hex: "#9b8cb8", type: "trendy", description: "Ánh tím khói mơ mộng cá tính và quyến rũ" },
  { id: "rose_gold_pink", name: "Hồng Rose Gold", hex: "#e29c99", type: "trendy", description: "Sắc hồng đào ngọt ngào và năng động rạng rỡ" },
  { id: "ruby_red", name: "Đỏ Ruby", hex: "#b22222", type: "trendy", description: "Sắc đỏ bùng nổ cuốn hút mọi ánh nhìn" },
  { id: "cosmic_blue", name: "Xanh Cosmic", hex: "#0080ff", type: "neon", description: "Ánh xanh neon tương lai cực chất nghệ sĩ" },
];

export default function App() {
  // Model state
  const [selectedModel, setSelectedModel] = useState<FaceModel | null>(faceModels[0]);
  const [customImage, setCustomImage] = useState<string | null>(null);

  // Styling options state
  const [selectedHairstyle, setSelectedHairstyle] = useState<Hairstyle | null>(hairstyles[0]);
  const [selectedColor, setSelectedColor] = useState<HairColor>(hairColors[1]); // Chocolate brown default
  const [dyeIntensity, setDyeIntensity] = useState<number>(0.75);
  const [activeCategory, setActiveCategory] = useState<"all" | "female" | "male">("all");

  // Hair canvas control offsets (synced back from drag inputs)
  const [controls, setControls] = useState({
    hairX: 0,
    hairY: -20, // Default slightly higher for head fit
    hairScale: 1.0,
    hairRotate: 0,
    isFlipped: false,
  });

  // Captures and AI states
  const [currentCanvasImage, setCurrentCanvasImage] = useState<string | null>(null);
  const [faceAnalysis, setFaceAnalysis] = useState<FaceAnalysisResult | null>(null);

  // Premium AI Transform states
  const [isAiTransformLoading, setIsAiTransformLoading] = useState(false);
  const [aiTransformedImage, setAiTransformedImage] = useState<string | null>(null);
  const [aiTransformError, setAiTransformError] = useState<string | null>(null);

  // Filter hairstyles by category
  const filteredHairstyles = hairstyles.filter((style) => {
    if (activeCategory === "all") return true;
    if (activeCategory === "female") return style.gender === "female" || style.gender === "unisex";
    if (activeCategory === "male") return style.gender === "male" || style.gender === "unisex";
    return true;
  });

  // Client-side helper to read image into Base64 for the server API
  const getBase64FromUrl = async (url: string): Promise<string> => {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  // Premium AI Image Editing API caller
  const handleAiTransformation = async () => {
    if (!selectedHairstyle) return;

    setIsAiTransformLoading(true);
    setAiTransformError(null);

    try {
      let baseImageBase64 = "";

      if (customImage) {
        baseImageBase64 = customImage;
      } else if (selectedModel) {
        baseImageBase64 = await getBase64FromUrl(selectedModel.imagePath);
      } else {
        throw new Error("Không có ảnh chân dung nền để tạo kiểu");
      }

      const response = await fetch("/api/transform-hair-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: baseImageBase64,
          hairstyle: selectedHairstyle.vietnameseName,
          color: selectedColor.name,
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Gặp sự cố khi ghép tóc bằng AI");
      }

      const data = await response.json();
      setAiTransformedImage(data.resultImage);
    } catch (err: any) {
      console.error(err);
      setAiTransformError(
        err.message || "Tính năng Biến đổi ảnh chân thực bằng AI đang bận. Bạn hãy dùng tiếp canvas nhé!"
      );
    } finally {
      setIsAiTransformLoading(false);
    }
  };

  const handleClearCustomImage = () => {
    setCustomImage(null);
    setFaceAnalysis(null);
    setAiTransformedImage(null);
    setSelectedModel(faceModels[0]);
  };

  return (
    <div className="min-h-screen bg-[#0F011E] text-white flex flex-col selection:bg-[#FF2D95]/30 selection:text-[#FF2D95]">
      
      {/* Brand Navigation Header styled with Vibrant Palette */}
      <header className="sticky top-0 z-40 bg-white/5 border-b border-white/10 backdrop-blur-md px-4 py-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-tr from-[#FF2D95] to-[#7B61FF] rounded-xl flex items-center justify-center text-white shadow-lg shadow-pink-500/20">
              <Scissors className="w-5 h-5 animate-pulse" />
            </div>
            <div className="text-center sm:text-left">
              <h1 className="text-xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-300 flex items-center gap-1.5 justify-center sm:justify-start">
                GLAM<span className="text-[#FF2D95]">AI</span> HAIR SALON
                <span className="bg-[#FF2D95]/20 border border-[#FF2D95]/30 text-[#FF2D95] text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  Premium
                </span>
              </h1>
              <p className="text-[11px] text-slate-400">Trò chơi thiết kế & tư vấn kiểu tóc ảo thời trang bằng Trí Tuệ Nhân Tạo</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button className="hidden sm:inline-block px-5 py-2 rounded-full bg-white/10 hover:bg-white/20 font-semibold text-xs transition-all">
              Thư viện kiểu tóc
            </button>
            <button className="px-5 py-2 rounded-full bg-gradient-to-r from-[#FF2D95] to-[#7B61FF] text-xs font-bold shadow-lg shadow-pink-500/20 hover:opacity-90 transition-opacity">
              Nâng cấp Premium
            </button>
          </div>
        </div>
      </header>

      {/* Main App Workspace */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* Intro Alert */}
        <div className="bg-white/5 rounded-2xl p-4 border border-white/10 flex items-start gap-3">
          <div className="p-1.5 bg-[#FF2D95]/10 text-[#FF2D95] rounded-lg shrink-0 mt-0.5">
            <Info className="w-4 h-4" />
          </div>
          <div className="text-xs text-slate-300 leading-relaxed">
            <span className="font-semibold text-white">Chào mừng bạn đến với Salon Tóc Thần Kỳ!</span> Bạn có thể lựa chọn mẫu khuôn mặt ảo bên phải hoặc chụp/tải ảnh chân dung thật lên. Sau đó chọn kiểu tóc và nhuộm màu tùy ý. Sử dụng tính năng <strong>Quét Phân Tích Dáng Mặt AI</strong> bên cạnh để tìm ra những kiểu tóc thịnh hành tôn lên vẻ đẹp thanh tú nhất của bạn!
          </div>
        </div>

        {/* Master Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT SIDE: Canvas Viewport & Photo Upload Area (lg:col-span-5) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            {/* The Magic Hair Canvas */}
            <HairCanvas
              selectedModel={selectedModel}
              selectedHairstyle={selectedHairstyle}
              selectedColor={selectedColor}
              customImage={customImage}
              dyeIntensity={dyeIntensity}
              hairScale={controls.hairScale}
              hairRotate={controls.hairRotate}
              hairX={controls.hairX}
              hairY={controls.hairY}
              isFlipped={controls.isFlipped}
              onControlsChange={setControls}
              onCaptureCanvas={setCurrentCanvasImage}
              isAiTransformLoading={isAiTransformLoading}
              aiTransformedImage={aiTransformedImage}
              onClearAiTransform={() => setAiTransformedImage(null)}
            />

            {/* Camera and Upload Tool */}
            <WebcamCapture
              onImageSelected={(base64) => {
                setCustomImage(base64);
                setAiTransformedImage(null); // clear old AI outputs on new face
                setFaceAnalysis(null); // clear old analysis
                setSelectedModel(null); // unset models
              }}
              onClearCustomImage={handleClearCustomImage}
              hasCustomImage={customImage !== null}
            />
          </div>

          {/* RIGHT SIDE: Interactive Menu Controls & AI Dashboard (lg:col-span-7) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Control Station Panel */}
            <div className="bg-white/5 backdrop-blur-md rounded-[32px] p-6 border border-white/10 space-y-5">
              
              {/* Step 1: Face Portrait selection */}
              <div className="space-y-2.5">
                <span className="text-[10px] font-bold tracking-widest text-white/40 uppercase block">Bước 1: Chọn Chân Dung Mẫu</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {faceModels.map((model) => {
                    const isSelected = selectedModel?.id === model.id && !customImage;
                    return (
                      <button
                        key={model.id}
                        onClick={() => {
                          setSelectedModel(model);
                          setCustomImage(null);
                          setAiTransformedImage(null);
                          setFaceAnalysis(null);
                        }}
                        className={`flex items-center gap-3 p-3 rounded-2xl border text-left transition-all ${
                          isSelected
                            ? "bg-[#2D1B4D] border-2 border-[#FF2D95] shadow-lg shadow-pink-500/10"
                            : "bg-white/5 border-white/5 hover:bg-white/10"
                        }`}
                      >
                        <div className="w-10 h-10 rounded-full overflow-hidden border border-white/10">
                          <img
                            src={model.imagePath}
                            alt={model.name}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-white">{model.name}</h4>
                          <span className="text-[10px] text-slate-400">{model.faceShape}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Hairstyle Catalog selection */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2">
                  <span className="text-[10px] font-bold tracking-widest text-white/40 uppercase block">Bước 2: Chọn Kiểu Tóc Trendy</span>
                  {/* Category Filter Pills */}
                  <div className="flex gap-1">
                    {(["all", "female", "male"] as const).map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setActiveCategory(cat)}
                        className={`text-[10px] font-bold px-3 py-1.5 rounded-full transition-all ${
                          activeCategory === cat
                            ? "bg-white text-black font-extrabold"
                            : "bg-white/5 text-white hover:bg-white/10"
                        }`}
                      >
                        {cat === "all" ? "Tất Cả" : cat === "female" ? "Tóc Nữ" : "Tóc Nam"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hairstyle Cards Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[195px] overflow-y-auto pr-1 custom-scrollbar">
                  {filteredHairstyles.map((hair) => {
                    const isSelected = selectedHairstyle?.id === hair.id;
                    return (
                      <button
                        key={hair.id}
                        onClick={() => {
                          setSelectedHairstyle(hair);
                          setAiTransformedImage(null); // reset static view
                        }}
                        className={`flex flex-col p-2.5 rounded-2xl border transition-all ${
                          isSelected
                            ? "bg-[#2D1B4D] border-2 border-[#FF2D95] shadow-lg shadow-pink-500/10"
                            : "bg-white/5 border-white/5 hover:bg-white/10 opacity-70 hover:opacity-100"
                        }`}
                      >
                        <div className="w-full h-20 rounded-xl overflow-hidden bg-white/5 mb-2 relative flex items-center justify-center">
                          <img
                            src={hair.imagePath}
                            alt={hair.vietnameseName}
                            className="w-full h-full object-contain"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute top-1 right-1 bg-black/60 px-1 py-0.5 rounded text-[8px] text-[#FF2D95] font-bold uppercase border border-[#FF2D95]/20">
                            {hair.difficulty}
                          </div>
                        </div>
                        <h4 className="text-[11px] font-bold text-white truncate">{hair.vietnameseName}</h4>
                        <p className="text-[9px] text-slate-400 truncate mt-0.5">{hair.tags.join(" • ")}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: Hair Color Palette selection */}
              <div className="space-y-3 pt-1">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] font-bold tracking-widest text-white/40 uppercase">Bước 3: Nhuộm Màu Tóc Ảo</span>
                  <span className="text-xs font-bold text-[#FF2D95]">{selectedColor.name}</span>
                </div>
                {/* Horizontal Colors Circles */}
                <div className="flex flex-wrap gap-2.5">
                  {hairColors.map((color) => {
                    const isSelected = selectedColor.id === color.id;
                    return (
                      <button
                        key={color.id}
                        onClick={() => {
                          setSelectedColor(color);
                          setAiTransformedImage(null);
                        }}
                        title={color.description}
                        className={`w-8 h-8 rounded-full flex items-center justify-center relative transition-all hover:scale-110 ${
                          isSelected
                            ? "border-2 border-white ring-2 ring-pink-500/45"
                            : "border border-white/10 hover:border-white/30"
                        }`}
                        style={{ backgroundColor: color.hex }}
                      >
                        {isSelected && (
                          <div className="w-2.5 h-2.5 bg-white rounded-full shadow-md mix-blend-difference"></div>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="bg-white/5 p-4 rounded-2xl border border-white/10 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-300">
                    <span>Độ đậm màu nhuộm</span>
                    <span className="font-mono text-[#FF2D95] font-bold">{Math.round(dyeIntensity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={dyeIntensity}
                    disabled={selectedColor.hex === "#1a1a1a"}
                    onChange={(e) => setDyeIntensity(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#FF2D95] disabled:opacity-30"
                  />
                  <div className="flex justify-between text-[10px] text-white/40">
                    <span>{selectedColor.name}</span>
                    <span>{selectedColor.description}</span>
                  </div>
                </div>
              </div>

              {/* Premium AI Image editing Trigger */}
              <div className="pt-3 border-t border-white/10">
                <button
                  onClick={handleAiTransformation}
                  disabled={isAiTransformLoading || !selectedHairstyle}
                  className="w-full h-14 rounded-2xl bg-white text-black hover:bg-[#FF2D95] hover:text-white font-black text-xs tracking-wider transition-all uppercase flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none shadow-lg shadow-pink-500/10"
                >
                  <Sparkles className="w-4 h-4 animate-pulse text-[#FF2D95] hover:text-white" /> Biến Hóa Kiểu Tóc Chân Thực Bằng AI
                </button>
                {aiTransformError && (
                  <p className="text-[11px] text-rose-400 mt-2 text-center bg-rose-950/20 py-1.5 px-3 border border-rose-900/40 rounded-lg">
                    {aiTransformError}
                  </p>
                )}
              </div>

            </div>

            {/* AI Advisor Panel (Analysis + Chatbot tabs) */}
            <AIStylistPanel
              currentCanvasImage={currentCanvasImage}
              faceAnalysis={faceAnalysis}
              onAnalysisComplete={setFaceAnalysis}
            />

          </div>

        </div>

      </main>

      {/* Bottom Status Bar with disclaimer */}
      <footer className="mt-12 border-t border-white/10 bg-black/40 text-[10px] font-mono text-white/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex gap-4">
            <span>ENGINE: NEURAL-RENDER v2.4</span>
            <span>LATENCY: 24ms</span>
          </div>
          <div className="text-center text-[9px] text-slate-500 max-w-md">
            © 2026 GLAMAI HAIR SALON • Thuật toán phân tích hình học khuôn mặt AI chỉ mang tính chất giải trí, tham khảo thời trang.
          </div>
          <div className="flex gap-4">
            <span>SYSTEM READY</span>
            <span className="text-emerald-400 flex items-center gap-1">● SECURE</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
