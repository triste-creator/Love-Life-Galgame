import React, { useState, useRef, useEffect } from 'react';
import { Button } from './Button';
import * as GeminiService from '../services/geminiService';

interface StartScreenProps {
  onStart: (description: string, imageBase64: string | null) => void;
  isLoading: boolean;
}

export const StartScreen: React.FC<StartScreenProps> = ({ onStart, isLoading }) => {
  const [input, setInput] = useState("");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [bgImage, setBgImage] = useState<string>("https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=1920&auto=format&fit=crop");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Generate a cute anime background on mount
  useEffect(() => {
    let mounted = true;
    const fetchBackground = async () => {
      try {
        const bg = await GeminiService.generateCuteBackground();
        if (mounted) {
          setBgImage(bg);
        }
      } catch (e) {
        console.error("Failed to load background", e);
      }
    };
    fetchBackground();
    return () => { mounted = false; };
  }, []);

  const predefinedCharacters = [
    "一个害羞的转校生，戴着眼镜，喜欢读书。",
    "一位自信的战士公主，手持巨剑。",
    "一个神秘的未来赛博朋克黑客。",
    "一位温柔的森林之灵，穿着叶纹和服。"
  ];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setSelectedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden transition-all duration-1000">
      {/* Dynamic Background Image */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center transition-all duration-1000"
        style={{ backgroundImage: `url('${bgImage}')` }}
      />
      {/* Overlay to ensure readability - Reduced opacity for more transparency */}
      <div className="absolute inset-0 bg-black/10 z-0"></div>
      
      {/* Main Container - Fully Transparent */}
      <div className="relative z-10 w-full max-w-2xl p-8 mx-4 my-8 overflow-y-auto max-h-[90vh] bg-transparent">
        <h1 className="text-4xl md:text-5xl font-bold text-center mb-2 text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
          GalGame（嘎啦给木）
        </h1>
        <p className="text-center text-white mb-8 font-medium drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">设计你的角色，开启故事篇章。</p>

        <div className="space-y-6">
          {/* Image Upload Section */}
          <div>
            <label className="block text-sm font-bold text-white mb-2 drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
              角色参考图（可选）
            </label>
            
            {!selectedImage ? (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-32 border-2 border-dashed border-white/60 hover:border-white rounded-xl flex flex-col items-center justify-center cursor-pointer bg-black/10 hover:bg-black/20 transition-all group backdrop-blur-sm"
              >
                <div className="text-gray-100 group-hover:text-white transition-colors flex flex-col items-center drop-shadow-md">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span className="text-sm font-bold">点击上传角色图片</span>
                </div>
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                  accept="image/*"
                  className="hidden"
                />
              </div>
            ) : (
              <div className="relative w-full h-48 bg-black/10 rounded-xl overflow-hidden group border border-white/30 backdrop-blur-sm">
                <img 
                  src={selectedImage} 
                  alt="Character Reference" 
                  className="w-full h-full object-contain"
                />
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button 
                    onClick={handleRemoveImage}
                    className="bg-red-500/80 hover:bg-red-600 text-white px-4 py-2 rounded-full text-sm font-bold backdrop-blur-md transition-transform transform hover:scale-105 shadow-lg"
                  >
                    移除图片
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Text Description Section */}
          <div>
            <label className="block text-sm font-bold text-white mb-2 drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
              角色描述（性格、外貌）
            </label>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={selectedImage ? "添加关于性格或特定特征的额外细节……" : "例如：一个粉色头发、喜欢甜食的开朗面包师……"}
              className="w-full h-32 bg-black/20 border border-white/50 rounded-xl p-4 text-white focus:ring-2 focus:ring-white focus:border-transparent resize-none placeholder-gray-200 backdrop-blur-sm transition-all shadow-lg"
            />
          </div>

          <div className="flex flex-col gap-3">
             <Button 
                onClick={() => onStart(input, selectedImage)} 
                disabled={(!input.trim() && !selectedImage) || isLoading}
                className="w-full flex justify-center items-center shadow-lg hover:shadow-indigo-500/50 bg-indigo-600/90 hover:bg-indigo-500 backdrop-blur-sm border border-white/20"
             >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    正在召唤角色……
                  </span>
                ) : "开始游戏"}
             </Button>
          </div>

          <div className="pt-6">
            <p className="text-xs text-white mb-3 uppercase tracking-wider font-bold drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">或选择预设</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {predefinedCharacters.map((char, idx) => (
                <button
                  key={idx}
                  onClick={() => setInput(char)}
                  className="text-left text-sm p-3 rounded-lg bg-black/30 hover:bg-black/50 transition-all text-white hover:text-white truncate border border-white/30 hover:border-white shadow-md backdrop-blur-sm"
                >
                  {char}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};