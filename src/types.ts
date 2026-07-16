export interface Hairstyle {
  id: string;
  name: string;
  vietnameseName: string;
  gender: "male" | "female" | "unisex";
  imagePath: string;
  description: string;
  difficulty: string; // "Dễ", "Trung bình", "Khó"
  tags: string[];
}

export interface FaceModel {
  id: string;
  name: string;
  gender: "male" | "female";
  imagePath: string;
  faceShape: string;
  description: string;
}

export interface HairColor {
  id: string;
  name: string;
  hex: string;
  description: string;
  type: "natural" | "trendy" | "neon";
}

export interface FaceAnalysisResult {
  faceShape: string;
  skinTone: string;
  foreheadWidth: string;
  jawline: string;
  recommendedStyles: Array<{
    name: string;
    reason: string;
  }>;
  stylingTips: string[];
  compatibilityMap: Array<{
    styleName: string;
    score: number;
    explanation: string;
  }>;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: Date;
}
