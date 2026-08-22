import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, FastForward, SkipBack, SkipForward, Clock, MapPin } from 'lucide-react';

export function RouteController({
  totalSteps,
  currentStep,
  onStepChange,
  currentTimestamp,
  currentLocationName,
  isPlaying,
  setIsPlaying,
  playbackSpeed,
  setPlaybackSpeed
}) {
  useEffect(() => {
    let interval = null;
    if (isPlaying) {
      interval = setInterval(() => {
        onStepChange((prev) => {
          if (prev >= totalSteps - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 1500 / playbackSpeed);
    }
    return () => clearInterval(interval);
  }, [isPlaying, totalSteps, playbackSpeed, onStepChange, setIsPlaying]);

  if (totalSteps <= 0) return null;

  return (
    <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-[1000] w-[92%] max-w-2xl cyber-card-glow rounded-2xl p-3.5 border border-police-cyan/50 shadow-2xl backdrop-blur-xl animate-fadeIn text-slate-100">
      
      {/* Top Details: Location & Time */}
      <div className="flex items-center justify-between text-xs mb-2 pb-2 border-b border-police-700/80">
        <div className="flex items-center space-x-2 truncate">
          <MapPin className="w-3.5 h-3.5 text-police-cyan flex-shrink-0 animate-bounce" />
          <span className="font-semibold text-white truncate">
            {currentLocationName || 'Trajectory Waypoint'}
          </span>
        </div>

        <div className="flex items-center space-x-2 font-mono text-police-cyan text-[11px] flex-shrink-0">
          <Clock className="w-3 h-3 text-police-cyan" />
          <span>{currentTimestamp || 'Timestamp'}</span>
          <span className="px-1.5 py-0.2 rounded bg-police-800 text-slate-300 font-bold">
            Step {currentStep + 1} / {totalSteps}
          </span>
        </div>
      </div>

      {/* Progress Slider */}
      <div className="relative mb-3">
        <input
          type="range"
          min="0"
          max={totalSteps - 1}
          value={currentStep}
          onChange={(e) => {
            onStepChange(Number(e.target.value));
            if (isPlaying) setIsPlaying(false);
          }}
          className="w-full h-2 bg-police-800 rounded-lg appearance-none cursor-pointer accent-police-cyan"
        />
      </div>

      {/* Playback Controls */}
      <div className="flex items-center justify-between">
        
        {/* Reset / Rewind */}
        <button
          onClick={() => {
            onStepChange(0);
            setIsPlaying(false);
          }}
          title="Reset to Start"
          className="p-1.5 rounded-lg bg-police-800 hover:bg-police-700 text-slate-300 hover:text-white transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Center Control Group */}
        <div className="flex items-center space-x-2">
          
          {/* Step Back */}
          <button
            onClick={() => {
              onStepChange(Math.max(0, currentStep - 1));
              setIsPlaying(false);
            }}
            disabled={currentStep === 0}
            className="p-2 rounded-lg bg-police-800 hover:bg-police-700 text-slate-300 disabled:opacity-30 transition-colors"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          {/* Main Play/Pause Button */}
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="flex items-center justify-center w-10 h-10 rounded-full bg-police-cyan text-police-950 hover:bg-cyan-300 transition-transform hover:scale-105 shadow-glow-cyan"
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-police-950 stroke-[2.5]" />
            ) : (
              <Play className="w-5 h-5 fill-police-950 stroke-[2.5] ml-0.5" />
            )}
          </button>

          {/* Step Forward */}
          <button
            onClick={() => {
              onStepChange(Math.min(totalSteps - 1, currentStep + 1));
              setIsPlaying(false);
            }}
            disabled={currentStep >= totalSteps - 1}
            className="p-2 rounded-lg bg-police-800 hover:bg-police-700 text-slate-300 disabled:opacity-30 transition-colors"
          >
            <SkipForward className="w-4 h-4" />
          </button>

        </div>

        {/* Speed Selector */}
        <div className="flex items-center space-x-1 font-mono text-xs">
          {[1, 2, 5].map((speed) => (
            <button
              key={speed}
              onClick={() => setPlaybackSpeed(speed)}
              className={`px-2 py-1 rounded text-[11px] font-bold transition-all ${
                playbackSpeed === speed
                  ? 'bg-police-cyan text-police-950 shadow-glow-cyan'
                  : 'bg-police-800 text-slate-400 hover:text-white'
              }`}
            >
              {speed}x
            </button>
          ))}
        </div>

      </div>

    </div>
  );
}
