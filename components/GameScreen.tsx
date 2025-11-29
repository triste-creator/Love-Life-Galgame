import React, { useEffect, useRef } from 'react';
import { GameState, CharacterOption, ResponseTone } from '../types';
import { Button } from './Button';

interface GameScreenProps {
  state: GameState;
  onOptionSelect: (option: CharacterOption) => void;
  isProcessingTurn: boolean;
}

export const GameScreen: React.FC<GameScreenProps> = ({ state, onOptionSelect, isProcessingTurn }) => {
  const dialogueRef = useRef<HTMLDivElement>(null);

  // Determine border color based on option tone
  const getBorderColor = (tone: ResponseTone) => {
    switch (tone) {
      case ResponseTone.Positive: return "border-l-emerald-400 hover:border-emerald-300";
      case ResponseTone.Negative: return "border-l-rose-400 hover:border-rose-300";
      default: return "border-l-blue-300 hover:border-blue-200";
    }
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-gray-900">
      
      {/* Background Image Layer */}
      <div className="absolute inset-0 z-0">
        {state.characterImage ? (
           <img 
             src={state.characterImage} 
             alt="Character" 
             className="w-full h-full object-cover object-top opacity-100 transition-opacity duration-1000 ease-in-out"
           />
        ) : (
          <div className="w-full h-full bg-gray-800 animate-pulse" />
        )}
        {/* Vignette Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/80 pointer-events-none" />
      </div>

      {/* Main UI Container */}
      <div className="absolute inset-0 z-10 flex flex-col justify-end p-4 md:p-8 pb-8 md:pb-12 max-w-5xl mx-auto w-full">
        
        {/* Dialogue Box */}
        <div className="glass-panel rounded-2xl p-6 mb-6 transform transition-all duration-500 ease-out translate-y-0 opacity-100">
          <div className="flex items-center gap-3 mb-3">
            <span className="bg-indigo-600 text-white text-xs font-bold px-2 py-1 rounded uppercase tracking-wider shadow-sm">
              {state.characterName || "未知角色"}
            </span>
          </div>
          
          <div ref={dialogueRef} className="text-lg md:text-xl leading-relaxed text-shadow-sm font-medium text-white/95">
             {state.dialogue}
          </div>
        </div>

        {/* Interaction Area */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {isProcessingTurn ? (
            <div className="col-span-1 md:col-span-3 glass-panel rounded-xl p-6 flex flex-col items-center justify-center space-y-3 min-h-[140px]">
              <div className="flex gap-2">
                 <div className="w-3 h-3 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                 <div className="w-3 h-3 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                 <div className="w-3 h-3 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
              <p className="text-indigo-200 text-2xl font-bold tracking-widest mt-2">
                ...
              </p>
            </div>
          ) : (
            state.options.map((opt, idx) => (
              <button
                key={idx}
                onClick={() => onOptionSelect(opt)}
                className={`glass-panel p-4 rounded-xl text-left transition-all duration-300 hover:bg-white/10 hover:translate-y-[-2px] border-l-4 ${getBorderColor(opt.tone)} group flex items-center min-h-[80px]`}
              >
                 <span className="text-white font-medium line-clamp-3">
                   "{opt.text}"
                 </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};