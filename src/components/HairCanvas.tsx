import React, { useRef, useEffect, useState } from "react";
import { Hairstyle, FaceModel, HairColor } from "../types";
import { Move, ZoomIn, RotateCw, RefreshCw, Eye, Sparkles } from "lucide-react";

interface HairCanvasProps {
  selectedModel: FaceModel | null;
  selectedHairstyle: Hairstyle | null;
  selectedColor: HairColor;
  customImage: string | null; // Base64 uploaded or webcam captured image
  dyeIntensity: number; // 0 to 1
  hairScale: number; // 0.5 to 2.0
  hairRotate: number; // -180 to 180
  hairX: number; // Offset X
  hairY: number; // Offset Y
  isFlipped: boolean;
  onControlsChange: (controls: {
    hairX: number;
    hairY: number;
    hairScale: number;
    hairRotate: number;
    isFlipped: boolean;
  }) => void;
  onCaptureCanvas: (base64: string) => void;
  isAiTransformLoading: boolean;
  aiTransformedImage: string | null;
  onClearAiTransform: () => void;
}

export default function HairCanvas({
  selectedModel,
  selectedHairstyle,
  selectedColor,
  customImage,
  dyeIntensity,
  hairScale,
  hairRotate,
  hairX,
  hairY,
  isFlipped,
  onControlsChange,
  onCaptureCanvas,
  isAiTransformLoading,
  aiTransformedImage,
  onClearAiTransform,
}: HairCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [hairOffsetStart, setHairOffsetStart] = useState({ x: 0, y: 0 });
  const [baseImageLoaded, setBaseImageLoaded] = useState(false);
  const [hairImageLoaded, setHairImageLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const baseImageRef = useRef<HTMLImageElement | null>(null);
  const hairImageRef = useRef<HTMLImageElement | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Initialize images
  useEffect(() => {
    setBaseImageLoaded(false);
    setIsLoading(true);
    const img = new Image();
    img.crossOrigin = "anonymous";
    
    // Choose model image or custom uploaded/webcam image
    if (customImage) {
      img.src = customImage;
    } else if (selectedModel) {
      img.src = selectedModel.imagePath;
    } else {
      setIsLoading(false);
      return;
    }

    img.onload = () => {
      baseImageRef.current = img;
      setBaseImageLoaded(true);
      setIsLoading(false);
    };
    img.onerror = () => {
      setIsLoading(false);
      console.error("Lỗi tải ảnh nền chân dung");
    };
  }, [selectedModel, customImage]);

  useEffect(() => {
    if (!selectedHairstyle) {
      hairImageRef.current = null;
      setHairImageLoaded(false);
      return;
    }

    setHairImageLoaded(false);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = selectedHairstyle.imagePath;
    img.onload = () => {
      hairImageRef.current = img;
      setHairImageLoaded(true);
    };
    img.onerror = () => {
      console.error("Lỗi tải ảnh kiểu tóc:", selectedHairstyle.name);
    };
  }, [selectedHairstyle]);

  // Color helper to parse hex to rgb
  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16),
        }
      : { r: 0, g: 0, b: 0 };
  };

  // Redraw canvas on any state change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !baseImageLoaded || !baseImageRef.current) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Draw Base Portrait (Model or Custom Upload)
    ctx.drawImage(baseImageRef.current, 0, 0, canvas.width, canvas.height);

    // If an AI transformation image is active, we superimpose or only display that instead
    if (aiTransformedImage) {
      const aiImg = new Image();
      aiImg.src = aiTransformedImage;
      aiImg.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(aiImg, 0, 0, canvas.width, canvas.height);
      };
      return;
    }

    // 2. Process and Draw Hair Overlay
    if (hairImageLoaded && hairImageRef.current && selectedHairstyle) {
      const hairImg = hairImageRef.current;

      // Create or use offscreen canvas for pixel processing (chroma key + dye)
      if (!offscreenCanvasRef.current) {
        offscreenCanvasRef.current = document.createElement("canvas");
      }
      const offCanvas = offscreenCanvasRef.current;
      offCanvas.width = hairImg.naturalWidth || 512;
      offCanvas.height = hairImg.naturalHeight || 512;
      const offCtx = offCanvas.getContext("2d");

      if (offCtx) {
        offCtx.clearRect(0, 0, offCanvas.width, offCanvas.height);
        offCtx.drawImage(hairImg, 0, 0, offCanvas.width, offCanvas.height);

        // Get image data to key out white background and dye
        const imgData = offCtx.getImageData(0, 0, offCanvas.width, offCanvas.height);
        const data = imgData.data;
        const targetColor = hexToRgb(selectedColor.hex);
        const isNaturalBlack = selectedColor.hex.toLowerCase() === "#1a1a1a";

        // Background threshold (white removal)
        const threshold = 230;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];

          // Key out solid white/light-gray background
          if (r > threshold && g > threshold && b > threshold) {
            const minColor = Math.min(r, g, b);
            const diff = minColor - threshold;
            const maxDiff = 255 - threshold;
            const alphaRatio = 1 - diff / maxDiff;
            data[i + 3] = Math.max(0, Math.floor(a * alphaRatio));
            continue;
          }

          // Dye Hair (if not natural black and not background transparent)
          if (data[i + 3] > 10 && !isNaturalBlack) {
            // Calculate pixel brightness
            const gray = 0.299 * r + 0.587 * g + 0.114 * b;
            const grayNormalized = gray / 255;

            // Highlight & shadow preserving dye math
            const factor = grayNormalized * 1.35; // boost highlights slightly for neon

            const dyedR = targetColor.r * factor;
            const dyedG = targetColor.g * factor;
            const dyedB = targetColor.b * factor;

            // Blend based on dyeIntensity
            data[i] = Math.min(255, Math.max(0, r * (1 - dyeIntensity) + dyedR * dyeIntensity));
            data[i + 1] = Math.min(255, Math.max(0, g * (1 - dyeIntensity) + dyedG * dyeIntensity));
            data[i + 2] = Math.min(255, Math.max(0, b * (1 - dyeIntensity) + dyedB * dyeIntensity));
          }
        }

        offCtx.putImageData(imgData, 0, 0);

        // Draw offscreen canvas onto primary canvas with transforms
        ctx.save();

        // Standard positioning + offset
        const centerX = canvas.width / 2 + hairX;
        const centerY = canvas.height / 2 + hairY;
        ctx.translate(centerX, centerY);

        // Scale & Flip
        const finalScaleX = isFlipped ? -hairScale : hairScale;
        ctx.scale(finalScaleX, hairScale);

        // Rotation
        ctx.rotate((hairRotate * Math.PI) / 180);

        // Draw image centered at 0,0
        const drawW = canvas.width;
        const drawH = canvas.height;
        ctx.drawImage(offCanvas, -drawW / 2, -drawH / 2, drawW, drawH);

        ctx.restore();
      }
    }
  }, [
    baseImageLoaded,
    hairImageLoaded,
    selectedModel,
    selectedHairstyle,
    selectedColor,
    customImage,
    dyeIntensity,
    hairScale,
    hairRotate,
    hairX,
    hairY,
    isFlipped,
    aiTransformedImage,
  ]);

  // Handle Dragging
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (aiTransformedImage) return; // Disable adjusting on static AI image
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    setIsDragging(true);
    setDragStart({ x: mouseX, y: mouseY });
    setHairOffsetStart({ x: hairX, y: hairY });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging || aiTransformedImage) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const dx = mouseX - dragStart.x;
    const dy = mouseY - dragStart.y;

    onControlsChange({
      hairX: hairOffsetStart.x + dx,
      hairY: hairOffsetStart.y + dy,
      hairScale,
      hairRotate,
      isFlipped,
    });
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  // Touch event handlers for mobile devices
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (aiTransformedImage || e.touches.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const touchX = e.touches[0].clientX - rect.left;
    const touchY = e.touches[0].clientY - rect.top;

    setIsDragging(true);
    setDragStart({ x: touchX, y: touchY });
    setHairOffsetStart({ x: hairX, y: hairY });
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDragging || aiTransformedImage || e.touches.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const touchX = e.touches[0].clientX - rect.left;
    const touchY = e.touches[0].clientY - rect.top;

    const dx = touchX - dragStart.x;
    const dy = touchY - dragStart.y;

    onControlsChange({
      hairX: hairOffsetStart.x + dx,
      hairY: hairOffsetStart.y + dy,
      hairScale,
      hairRotate,
      isFlipped,
    });
  };

  const handleReset = () => {
    onControlsChange({
      hairX: 0,
      hairY: -20, // default slight lift for hair fitting
      hairScale: 1.0,
      hairRotate: 0,
      isFlipped: false,
    });
  };

  const handleCapture = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
    onCaptureCanvas(dataUrl);
  };

  // Expose capture on component mount / state change periodically
  useEffect(() => {
    if (baseImageLoaded) {
      const timer = setTimeout(() => {
        handleCapture();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [baseImageLoaded, hairImageLoaded, hairX, hairY, hairScale, hairRotate, selectedColor, isFlipped, aiTransformedImage]);

  return (
    <div ref={containerRef} className="flex flex-col items-center w-full">
      {/* Canvas Viewport Styled as Left Viewport: AI Mirror */}
      <div className="relative w-full aspect-square max-w-[460px] rounded-[40px] overflow-hidden bg-[#1A0B2E] shadow-2xl border-4 border-white/5 flex flex-col">
        {(isLoading || isAiTransformLoading) && (
          <div className="absolute inset-0 bg-[#0F011E]/90 backdrop-blur-md z-30 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-12 h-12 border-4 border-[#FF2D95] border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-[#FF2D95] font-medium animate-pulse text-xs uppercase tracking-wider">
              {isAiTransformLoading
                ? "🪄 Trí tuệ nhân tạo AI đang biến hóa kiểu tóc chân thực... (Mất khoảng 5-10 giây)"
                : "Tải ảnh chân dung cơ sở..."}
            </p>
          </div>
        )}

        {/* HUD Tracking Overlay Badges mimicking the premium active style */}
        <div className="absolute top-4 left-4 z-10 flex gap-2 pointer-events-none scale-90 origin-top-left">
          <div className="bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-full flex items-center gap-1.5 border border-white/10">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            <span className="text-[9px] font-mono uppercase tracking-widest text-white/90">AI Face Tracking: Active</span>
          </div>
          <div className="bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 text-[9px] font-mono text-white/60">
            RES: 4K
          </div>
        </div>

        <canvas
          ref={canvasRef}
          width={500}
          height={500}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUpOrLeave}
          onMouseLeave={handleMouseUpOrLeave}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleMouseUpOrLeave}
          className={`w-full h-full object-cover ${
            aiTransformedImage ? "cursor-default" : "cursor-grab active:cursor-grabbing"
          }`}
        />

        {/* Tip Badge */}
        {!aiTransformedImage && selectedHairstyle && (
          <div className="absolute bottom-4 left-4 right-4 bg-black/60 backdrop-blur-md px-4 py-2 rounded-2xl text-xs text-slate-300 flex items-center justify-between border border-white/10 pointer-events-none">
            <span className="flex items-center gap-1.5 font-medium text-white/90 text-[11px]">
              <Move className="w-3.5 h-3.5 text-[#FF2D95]" /> Kéo trực tiếp để di chuyển tóc
            </span>
            <span className="text-[#FF2D95] font-extrabold text-[11px] uppercase tracking-wider">{selectedHairstyle.vietnameseName}</span>
          </div>
        )}

        {/* AI Active Badge */}
        {aiTransformedImage && (
          <div className="absolute top-4 right-4 bg-gradient-to-r from-[#FF2D95] to-[#7B61FF] px-3 py-1.5 rounded-full text-[10px] text-white font-black flex items-center gap-1.5 shadow-lg border border-white/20 animate-bounce">
            <Sparkles className="w-3.5 h-3.5" /> AI CHÂN THỰC PRO
          </div>
        )}
      </div>

      {/* Manual Fine-Tuning Controls in a Premium glass container */}
      <div className="w-full max-w-[460px] bg-white/5 backdrop-blur-md rounded-3xl p-5 border border-white/10 mt-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-widest text-white/40 flex items-center gap-1.5">
            <RefreshCw className="w-4 h-4 text-[#7B61FF]" /> Tinh Chỉnh Kiểu Tóc
          </h3>
          <div className="flex gap-2">
            {aiTransformedImage && (
              <button
                onClick={onClearAiTransform}
                className="text-[10px] font-bold uppercase tracking-wider bg-white/10 text-white px-3 py-1.5 rounded-full hover:bg-white/20 transition-colors"
              >
                Quay lại Canvas
              </button>
            )}
            <button
              onClick={handleReset}
              className="text-[10px] font-bold uppercase tracking-wider bg-white/10 text-[#FF2D95] px-3 py-1.5 rounded-full hover:bg-white/20 border border-white/5 transition-colors"
            >
              Đặt Lại Khung
            </button>
          </div>
        </div>

        {aiTransformedImage ? (
          <div className="p-4 bg-[#2D1B4D]/40 border border-[#FF2D95]/20 rounded-2xl text-xs text-slate-300 leading-relaxed">
            Bạn đang ở chế độ <strong>Ảnh mô phỏng chân thực bằng AI</strong>. Bạn không thể di chuyển tóc thủ công ở chế độ này. Hãy nhấn <strong>Quay lại Canvas</strong> nếu muốn tùy biến vị trí kiểu tóc một cách tự do!
          </div>
        ) : (
          <div className="space-y-4">
            {/* Scale */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-slate-400">
                <span className="flex items-center gap-1"><ZoomIn className="w-3 h-3 text-[#FF2D95]" /> Phóng to / Thu nhỏ</span>
                <span className="font-mono text-[#FF2D95] font-bold">{Math.round(hairScale * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="1.8"
                step="0.01"
                value={hairScale}
                onChange={(e) =>
                  onControlsChange({
                    hairX,
                    hairY,
                    hairScale: parseFloat(e.target.value),
                    hairRotate,
                    isFlipped,
                  })
                }
                className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#FF2D95]"
              />
            </div>

            {/* Rotate */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-slate-400">
                <span className="flex items-center gap-1"><RotateCw className="w-3 h-3 text-[#7B61FF]" /> Xoay tóc</span>
                <span className="font-mono text-[#7B61FF] font-bold">{hairRotate}°</span>
              </div>
              <input
                type="range"
                min="-90"
                max="90"
                step="1"
                value={hairRotate}
                onChange={(e) =>
                  onControlsChange({
                    hairX,
                    hairY,
                    hairScale,
                    hairRotate: parseInt(e.target.value),
                    isFlipped,
                  })
                }
                className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#7B61FF]"
              />
            </div>

            {/* Flip Horizontal */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-slate-400">Đảo hướng tóc (Rẽ ngôi ngược)</span>
              <button
                onClick={() =>
                  onControlsChange({
                    hairX,
                    hairY,
                    hairScale,
                    hairRotate,
                    isFlipped: !isFlipped,
                  })
                }
                className={`text-xs px-4 py-1.5 rounded-full border transition-all ${
                  isFlipped
                    ? "bg-gradient-to-r from-[#FF2D95] to-[#7B61FF] text-white border-none font-bold"
                    : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
                }`}
              >
                {isFlipped ? "Đang đảo hướng" : "Nguyên bản"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
