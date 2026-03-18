/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';

const CANVAS_SIZE = 400;
const GRID_SIZE = 20;
const CELL_SIZE = CANVAS_SIZE / GRID_SIZE;

const Visualizer = ({ isPlaying }: { isPlaying: boolean }) => {
  const [heights, setHeights] = useState([4, 4, 4, 4, 4, 4, 4, 4]);

  useEffect(() => {
    if (!isPlaying) {
      setHeights([4, 4, 4, 4, 4, 4, 4, 4]);
      return;
    }
    const interval = setInterval(() => {
      setHeights(Array.from({ length: 8 }, () => Math.floor(Math.random() * 24) + 4));
    }, 100);
    return () => clearInterval(interval);
  }, [isPlaying]);

  return (
    <div className="flex items-end gap-1 h-8">
      {heights.map((h, i) => (
        <div
          key={i}
          className={`w-2 transition-all duration-75 ${i % 2 === 0 ? 'bg-cyan-400' : 'bg-fuchsia-500'}`}
          style={{ height: `${h}px` }}
        />
      ))}
    </div>
  );
};

export default function App() {
  // --- Music Player State ---
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [isShaking, setIsShaking] = useState(false);

  const tracks = [
    { id: 1, title: "NEON_DRIVE.WAV", artist: "CYBER_GEN", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
    { id: 2, title: "DIGITAL_DREAMS.FLAC", artist: "NEURAL_NET", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
    { id: 3, title: "CYBER_CITY.MP3", artist: "ALGO_RHYTHM", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" }
  ];

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isMusicPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsMusicPlaying(!isMusicPlaying);
    }
  };

  const playNext = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % tracks.length);
    setIsMusicPlaying(true);
  };

  const playPrev = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + tracks.length) % tracks.length);
    setIsMusicPlaying(true);
  };

  useEffect(() => {
    if (audioRef.current && isMusicPlaying) {
      audioRef.current.play().catch(e => console.error("Audio play failed:", e));
    }
  }, [currentTrackIndex, isMusicPlaying]);

  const triggerShake = () => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 300);
  };

  // --- Snake Game State ---
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameState, setGameState] = useState<'IDLE' | 'PLAYING' | 'GAME_OVER'>('IDLE');

  const snake = useRef([{ x: 10, y: 10 }]);
  const food = useRef({ x: 15, y: 15 });
  const direction = useRef({ x: 1, y: 0 });
  const nextDirection = useRef({ x: 1, y: 0 });
  const lastRenderTime = useRef(0);
  const requestRef = useRef<number>();

  const resetGame = () => {
    snake.current = [{ x: 10, y: 10 }];
    food.current = { x: 15, y: 15 };
    direction.current = { x: 1, y: 0 };
    nextDirection.current = { x: 1, y: 0 };
    setScore(0);
    setGameState('PLAYING');
  };

  const update = useCallback(() => {
    direction.current = nextDirection.current;
    const head = { ...snake.current[0] };
    head.x += direction.current.x;
    head.y += direction.current.y;

    // Check collisions
    if (
      head.x < 0 || head.x >= GRID_SIZE ||
      head.y < 0 || head.y >= GRID_SIZE ||
      snake.current.some(segment => segment.x === head.x && segment.y === head.y)
    ) {
      setGameState('GAME_OVER');
      setHighScore(prev => Math.max(prev, score));
      triggerShake();
      return;
    }

    snake.current.unshift(head);

    // Food collision
    if (head.x === food.current.x && head.y === food.current.y) {
      setScore(s => s + 10);
      triggerShake();
      // Generate new food
      let newFood;
      while (true) {
        newFood = {
          x: Math.floor(Math.random() * GRID_SIZE),
          y: Math.floor(Math.random() * GRID_SIZE)
        };
        if (!snake.current.some(s => s.x === newFood.x && s.y === newFood.y)) {
          break;
        }
      }
      food.current = newFood;
    } else {
      snake.current.pop();
    }
  }, [score]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Draw Grid (subtle cyan)
    ctx.strokeStyle = '#003333';
    ctx.lineWidth = 1;
    for (let i = 0; i <= CANVAS_SIZE; i += CELL_SIZE) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, CANVAS_SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(CANVAS_SIZE, i);
      ctx.stroke();
    }

    // Draw Food (Magenta)
    ctx.fillStyle = '#FF00FF';
    ctx.fillRect(food.current.x * CELL_SIZE, food.current.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);

    // Draw Snake (Cyan)
    snake.current.forEach((segment, index) => {
      ctx.fillStyle = index === 0 ? '#FFFFFF' : '#00FFFF';
      ctx.fillRect(segment.x * CELL_SIZE, segment.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
      ctx.strokeStyle = '#000000';
      ctx.strokeRect(segment.x * CELL_SIZE, segment.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
    });
  }, []);

  const gameLoop = useCallback((time: number) => {
    if (gameState !== 'PLAYING') return;

    requestRef.current = requestAnimationFrame(gameLoop);

    const secondsSinceLastRender = (time - lastRenderTime.current) / 1000;
    if (secondsSinceLastRender < 1 / 10) return; // 10 FPS

    lastRenderTime.current = time;
    update();
    draw();
  }, [gameState, update, draw]);

  useEffect(() => {
    if (gameState === 'PLAYING') {
      requestRef.current = requestAnimationFrame(gameLoop);
    } else if (gameState === 'IDLE' || gameState === 'GAME_OVER') {
      draw(); // Draw initial or game over state
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameState, gameLoop, draw]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'w', 'a', 's', 'd'].includes(e.key)) {
        e.preventDefault();
      }

      if (gameState !== 'PLAYING') {
        if (e.key === ' ' || e.key === 'Enter') {
          resetGame();
        }
        return;
      }

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (direction.current.y !== 1) nextDirection.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (direction.current.y !== -1) nextDirection.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (direction.current.x !== 1) nextDirection.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (direction.current.x !== -1) nextDirection.current = { x: 1, y: 0 };
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState]);

  return (
    <div className={`min-h-screen bg-black text-cyan-400 font-mono relative crt-flicker flex flex-col ${isShaking ? 'shake' : ''}`}>
      <div className="scanlines"></div>
      <div className="static-noise"></div>
      
      <header className="relative z-10 border-b-4 border-fuchsia-500 p-4 flex justify-between items-center bg-black">
        <div>
          <h1 className="text-4xl font-bold text-cyan-400 glitch-text" data-text="SNAKE.EXE">SNAKE.EXE</h1>
          <div className="text-xs text-fuchsia-500 mt-1">v2.0.4 // SYSTEM_ONLINE</div>
        </div>
        <div className="text-right">
          <div className="text-xl">HI_SCORE: <span className="text-fuchsia-500">{highScore.toString().padStart(4, '0')}</span></div>
          <div className="text-xl">SCORE: <span className="text-white">{score.toString().padStart(4, '0')}</span></div>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center p-8 min-h-[600px]">
        <div className="brutal-border bg-black relative p-1">
          <canvas
            ref={canvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            className="block"
          />

          {gameState === 'IDLE' && (
            <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center border-2 border-cyan-400 m-1">
              <h2 className="text-3xl text-fuchsia-500 mb-4 glitch-text" data-text="AWAITING_INPUT">AWAITING_INPUT</h2>
              <p className="text-cyan-400 mb-8 animate-pulse">PRESS [SPACE] TO INITIATE</p>
              <button
                onClick={resetGame}
                className="brutal-border px-6 py-2 bg-cyan-400 text-black font-bold hover:bg-fuchsia-500 hover:text-white transition-colors text-xl"
              >
                EXECUTE
              </button>
            </div>
          )}

          {gameState === 'GAME_OVER' && (
            <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center border-2 border-fuchsia-500 m-1">
              <h2 className="text-4xl text-red-500 mb-2 glitch-text" data-text="FATAL_ERROR">FATAL_ERROR</h2>
              <p className="text-white mb-8">DATA_CORRUPTION DETECTED</p>
              <button
                onClick={resetGame}
                className="brutal-border px-6 py-2 bg-fuchsia-500 text-white font-bold hover:bg-cyan-400 hover:text-black transition-colors text-xl"
              >
                REBOOT_SYSTEM
              </button>
            </div>
          )}
        </div>
      </main>

      <footer className="relative z-10 border-t-4 border-cyan-400 p-4 bg-black flex justify-between items-center">
        <audio
          ref={audioRef}
          src={tracks[currentTrackIndex].url}
          onEnded={playNext}
          onPlay={() => setIsMusicPlaying(true)}
          onPause={() => setIsMusicPlaying(false)}
        />
        
        <div className="flex-1">
          <div className="text-fuchsia-500 text-sm">CURRENT_AUDIO_STREAM:</div>
          <div className="text-xl text-white truncate glitch-text" data-text={tracks[currentTrackIndex].title}>
            {tracks[currentTrackIndex].title}
          </div>
          <div className="text-sm text-cyan-600">SRC: {tracks[currentTrackIndex].artist}</div>
        </div>

        <div className="flex-1 flex flex-col items-center gap-4">
          <Visualizer isPlaying={isMusicPlaying} />
          <div className="flex gap-4">
            <button onClick={playPrev} className="brutal-border px-3 py-1 bg-black text-cyan-400 hover:bg-cyan-400 hover:text-black text-lg">[&lt;&lt;]</button>
            <button onClick={togglePlay} className="brutal-border px-4 py-1 bg-cyan-400 text-black hover:bg-fuchsia-500 hover:text-white text-lg">
              {isMusicPlaying ? '[ PAUSE ]' : '[ PLAY ]'}
            </button>
            <button onClick={playNext} className="brutal-border px-3 py-1 bg-black text-cyan-400 hover:bg-cyan-400 hover:text-black text-lg">[&gt;&gt;]</button>
          </div>
        </div>

        <div className="flex-1 flex justify-end items-center gap-4">
          <div className="text-fuchsia-500 text-lg">VOL:</div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className="w-32 h-2 bg-black border-2 border-cyan-400 appearance-none cursor-pointer"
          />
        </div>
      </footer>
    </div>
  );
}
