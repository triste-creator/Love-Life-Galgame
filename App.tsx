import React, { useState, useCallback } from 'react';
import { StartScreen } from './components/StartScreen';
import { GameScreen } from './components/GameScreen';
import { GameState, CharacterOption, ResponseTone } from './types';
import * as GeminiService from './services/geminiService';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    screen: 'start',
    characterImage: null,
    characterName: '',
    dialogue: '',
    options: [],
    history: [],
    visualDescription: '',
    affection: 60, // Start with a good base level of interest
    consecutiveNegative: 0
  });
  
  const [loading, setLoading] = useState(false);

  const handleStartGame = useCallback(async (description: string, imageBase64: string | null) => {
    setLoading(true);
    setGameState(prev => ({ ...prev, loadingMessage: "正在分析角色数据……" }));
    
    try {
      // 1. Initialize Text Logic (with optional image analysis)
      const initData = await GeminiService.initializeGameData(description, imageBase64);
      
      setGameState(prev => ({ ...prev, loadingMessage: "正在生成视觉资源……" }));

      // 2. Initialize Image
      const imageUrl = await GeminiService.generateCharacterImage(
        initData.visualDescription, 
        initData.currentMoodDescription
      );

      // 3. Update State
      setGameState({
        screen: 'game',
        characterName: initData.name,
        visualDescription: initData.visualDescription,
        characterImage: imageUrl,
        dialogue: initData.openingLine,
        options: initData.options,
        history: [`System: Character created. Description: ${initData.visualDescription}`, `Character: ${initData.openingLine}`],
        loadingMessage: undefined,
        affection: 60, // Initial affection
        consecutiveNegative: 0
      });

    } catch (error) {
      console.error(error);
      alert("游戏启动失败。请尝试不同的描述、图片或检查API密钥。");
      setGameState(prev => ({ ...prev, screen: 'start' }));
    } finally {
      setLoading(false);
    }
  }, []);

  const handleOptionSelect = useCallback(async (option: CharacterOption) => {
    setLoading(true);

    // --- LOGIC CHANGE: Affection Calculation ---
    let newAffection = gameState.affection;
    let newConsecutiveNegative = gameState.consecutiveNegative;

    if (option.tone === ResponseTone.Positive) {
      // Positive: Increase affection, reset negative counter
      newAffection = Math.min(newAffection + 10, 100); 
      newConsecutiveNegative = 0;
    } else if (option.tone === ResponseTone.Neutral) {
      // Neutral: Small increase, reset negative counter
      newAffection = Math.min(newAffection + 2, 100);
      newConsecutiveNegative = 0;
    } else if (option.tone === ResponseTone.Negative) {
      // Negative: Decrease affection, increment counter
      newAffection = Math.max(newAffection - 5, 0);
      newConsecutiveNegative += 1;
      
      // Threshold Check: 5 consecutive negatives
      if (newConsecutiveNegative >= 5) {
        newAffection = Math.max(newAffection - 50, 0); // Massive penalty
      }
    }
    // -------------------------------------------

    const newHistory = [...gameState.history, `User (${option.tone}): ${option.text}`];

    try {
      // 1. Get Text Response with new stats
      const turnData = await GeminiService.processTurn(
        gameState.characterName,
        newHistory,
        option.text,
        gameState.visualDescription,
        newAffection,
        newConsecutiveNegative
      );

      // 2. Get Updated Image
      const imageUrl = await GeminiService.generateCharacterImage(
        gameState.visualDescription,
        turnData.visualCue
      );

      // 3. Update State
      setGameState(prev => ({
        ...prev,
        characterImage: imageUrl,
        dialogue: turnData.reply,
        options: turnData.options,
        history: [...newHistory, `Character: ${turnData.reply}`],
        affection: newAffection,
        consecutiveNegative: newConsecutiveNegative
      }));

    } catch (error) {
      console.error(error);
      alert("连接出现问题。");
    } finally {
      setLoading(false);
    }
  }, [gameState.characterName, gameState.history, gameState.visualDescription, gameState.affection, gameState.consecutiveNegative]);

  return (
    <>
      {gameState.screen === 'start' && (
        <StartScreen onStart={handleStartGame} isLoading={loading} />
      )}
      
      {gameState.screen === 'game' && (
        <GameScreen 
          state={gameState} 
          onOptionSelect={handleOptionSelect}
          isProcessingTurn={loading}
        />
      )}
    </>
  );
};

export default App;