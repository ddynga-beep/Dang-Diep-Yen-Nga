import React, { useRef, useState, useEffect } from "react";
import { Camera, Upload, AlertCircle, RefreshCw, Check, X } from "lucide-react";

interface WebcamCaptureProps {
  onImageSelected: (base64: string) => void;
  onClearCustomImage: () => void;
  hasCustomImage: boolean;
}

export default function WebcamCapture({
  onImageSelected,
  onClearCustomImage,
  hasCustomImage,
}: WebcamCaptureProps) {
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Stop camera helper
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
    setCountdown(null);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Start Webcam
  const startCamera = async () => {
    setCameraError(null);
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 500, height: 500, facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err: any) {
      console.error("Lỗi truy cập camera:", err);
      setCameraError(
        "Không thể kết nối máy ảnh. Vui lòng đảm bảo bạn đã cấp quyền sử dụng camera hoặc thử tải ảnh lên từ tệp tin!"
      );
      setIsCameraActive(false);
    }
  };

  // Capture Image from Webcam
  const captureImage = () => {
    if (!videoRef.current) return;

    const canvas = document.createElement("canvas");
    canvas.width = 500;
    canvas.height = 500;
    const ctx = canvas.getContext("2d");

    if (ctx) {
      // Mirror the canvas because webcam feeds are usually mirrored
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      
      // Draw video frame to canvas
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      
      // Restore transforms
      ctx.scale(-1, 1);
      ctx.translate(-canvas.width, 0);

      const base64 = canvas.toDataURL("image/jpeg", 0.95);
      onImageSelected(base64);
      stopCamera();
    }
  };

  const handleCaptureWithCountdown = () => {
    setCountdown(3);
  };

  // Handles camera countdown logic
  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      captureImage();
      return;
    }

    const timer = setTimeout(() => {
      setCountdown(countdown - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown]);

  // Handle File Upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        onImageSelected(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="bg-white/5 backdrop-blur-md rounded-[32px] p-5 border border-white/10 space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-white">Sử Dụng Ảnh Chân Dung Của Bạn</h3>
          <p className="text-xs text-slate-400">Chụp ảnh tự sướng trực tiếp hoặc tải tệp ảnh có sẵn</p>
        </div>
        {hasCustomImage && (
          <button
            onClick={onClearCustomImage}
            className="text-xs bg-[#FF2D95]/10 text-[#FF2D95] px-3 py-1.5 rounded-full border border-[#FF2D95]/20 hover:bg-[#FF2D95]/20 transition-colors self-start md:self-auto flex items-center gap-1"
          >
            <X className="w-3 h-3" /> Dùng lại mẫu ảo
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Trigger Camera */}
        {!isCameraActive ? (
          <button
            onClick={startCamera}
            className="flex items-center justify-center gap-2 bg-gradient-to-r from-[#FF2D95] to-[#7B61FF] hover:opacity-90 text-white font-bold py-3 px-4 rounded-full text-xs transition-all shadow-md shadow-pink-500/10"
          >
            <Camera className="w-4 h-4" /> Bật Camera Chụp Ảnh
          </button>
        ) : (
          <button
            onClick={stopCamera}
            className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-slate-200 font-bold py-3 px-4 rounded-full text-xs transition-all border border-white/10"
          >
            <X className="w-4 h-4" /> Tắt Camera
          </button>
        )}

        {/* Trigger File Upload */}
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-bold py-3 px-4 rounded-full text-xs transition-all border border-white/10"
        >
          <Upload className="w-4 h-4 text-[#FF2D95]" /> Tải Ảnh Lên
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
        />
      </div>

      {/* Error Message */}
      {cameraError && (
        <div className="bg-rose-950/20 border border-rose-900/30 rounded-2xl p-3 flex gap-2.5 text-xs text-rose-300 leading-relaxed">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{cameraError}</span>
        </div>
      )}

      {/* Active Camera Feed View */}
      {isCameraActive && (
        <div className="relative aspect-square max-w-[340px] mx-auto rounded-3xl overflow-hidden bg-black border border-white/10 shadow-inner flex items-center justify-center">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover scale-x-[-1]" // mirror local camera feed
          />

          {/* Countdown Overlay */}
          {countdown !== null && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-20">
              <span className="text-white text-6xl font-bold animate-ping">{countdown}</span>
            </div>
          )}

          {/* Capture Trigger Overlay */}
          <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2 px-4">
            <button
              onClick={handleCaptureWithCountdown}
              disabled={countdown !== null}
              className="bg-[#7B61FF] hover:bg-[#7B61FF]/90 text-white font-bold px-4 py-2 rounded-full text-xs shadow-lg flex items-center gap-1.5 transition-all disabled:opacity-50"
            >
              <RefreshCw className="w-3.5 h-3.5 animate-spin-slow" /> Hẹn Giờ 3s Chụp
            </button>
            <button
              onClick={captureImage}
              disabled={countdown !== null}
              className="bg-white text-black font-extrabold px-4 py-2 rounded-full text-xs shadow-lg hover:bg-slate-100 flex items-center gap-1.5 transition-all disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" /> Chụp Ngay
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
