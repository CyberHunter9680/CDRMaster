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
    <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-[1000] w-[92%] max-w-2xl bg-slate-900/95 rounded-xl p-3.5 border border-slate-700 shadow-xl backdrop-blur-md animate-fadeIn text-slate-100">
      
      {/* Top Details: Location & Time */}
      <div className="flex items-center justify-between text-xs mb-2 pb-2 border-b border-slate-800">
        <div className="flex items-center space-x-2 truncate">
          <MapPin className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
          <span className="font-medium text-white truncate">
            {currentLocationName || 'Waypoint'}
          </span>
        </div>

        <div className="flex items-center space-x-2 text-slate-300 text-[11px] flex-shrink-0">
          <Clock className="w-3 h-3 text-slate-400" />
          <span>{currentTimestamp || 'Timestamp'}</span>
          <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 font-medium">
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
          className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-600"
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
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white transition-colors"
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
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 disabled:opacity-30 transition-colors"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          {/* Main Play/Pause Button */}
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="flex items-center justify-center w-9 h-9 rounded-full bg-blue-600 text-white hover:bg-blue-500 transition-colors shadow-sm"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-white stroke-[2.5]" />
            ) : (
              <Play className="w-4 h-4 fill-white stroke-[2.5] ml-0.5" />
            )}
          </button>

          {/* Step Forward */}
          <button
            onClick={() => {
              onStepChange(Math.min(totalSteps - 1, currentStep + 1));
              setIsPlaying(false);
            }}
            disabled={currentStep >= totalSteps - 1}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 disabled:opacity-30 transition-colors"
          >
            <SkipForward className="w-4 h-4" />
          </button>

        </div>

        {/* Speed Selector */}
        <div className="flex items-center space-x-1 text-xs">
          {[1, 2, 5].map((speed) => (
            <button
              key={speed}
              onClick={() => setPlaybackSpeed(speed)}
              className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                playbackSpeed === speed
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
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
