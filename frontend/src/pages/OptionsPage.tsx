import React, { useEffect, useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAudio } from "../context/AudioContext.js";

const DEFAULT_AUDIO = {
  master: 70,
  music: 60,
  sfx: 80,
};

const CONTROL_HINTS = [
  { keys: "↑ / ↓  or  W / S", action: "Navigate menu options" },
  { keys: "← / →  or  A / D", action: "Cycle characters & saves" },
  { keys: "ENTER / SPACE", action: "Confirm selection" },
  { keys: "BACKSPACE", action: "Return to main menu" },
];

export const OptionsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    masterVolume,
    musicVolume,
    sfxVolume,
    isMuted,
    setMasterVolume,
    setMusicVolume,
    setSfxVolume,
    toggleMute,
    playSfx,
  } = useAudio();

  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    () => Boolean(typeof document !== "undefined" && document.fullscreenElement)
  );

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
      playSfx("/assets/audio/sfx/menu_select.wav");
    } catch (err) {
      console.error("Failed to toggle fullscreen:", err);
    }
  };

  const handleBack = useCallback(() => {
    playSfx("/assets/audio/sfx/menu_select.wav");
    navigate("/");
  }, [navigate, playSfx]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Backspace") {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") {
          return;
        }
        e.preventDefault();
        handleBack();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleBack]);

  const handleResetDefaults = () => {
    setMasterVolume(DEFAULT_AUDIO.master);
    setMusicVolume(DEFAULT_AUDIO.music);
    setSfxVolume(DEFAULT_AUDIO.sfx);
    if (isMuted) {
      toggleMute();
    }
    playSfx("/assets/audio/sfx/menu_select.wav");
  };

  const volumeChannels = [
    {
      id: "master",
      label: "Master Volume",
      hint: "Controls overall output across all audio channels.",
      value: masterVolume,
      onChange: setMasterVolume,
    },
    {
      id: "music",
      label: "Music Volume",
      hint: "Menu themes, sewer ambience, and boss encounters.",
      value: musicVolume,
      onChange: setMusicVolume,
    },
    {
      id: "sfx",
      label: "SFX Volume",
      hint: "Combat hits, card drafts, and menu clicks.",
      value: sfxVolume,
      onChange: setSfxVolume,
    },
  ];

  return (
    <div
      className="min-h-screen bg-[#070c0a] text-[#b6c7b5] flex flex-col justify-between p-6 md:p-10 select-none overflow-x-hidden"
      style={{ fontFamily: `'Courier New', Courier, monospace, 'Press Start 2P'` }}
    >
      {/* Background Atmosphere Layer */}
      <div
        className="fixed inset-0 pointer-events-none opacity-20 bg-cover bg-center"
        style={{
          backgroundImage: `url("/assets/backgrounds/mainmenu_background.jpg")`,
          backgroundColor: "#070c0a",
        }}
      />

      {/* CRT scanlines effect */}
      <div
        className="fixed inset-0 pointer-events-none opacity-25"
        style={{
          background:
            "linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.4) 50%)",
          backgroundSize: "100% 4px",
        }}
      />

      {/* Header: [ ESC ] Back & Tag */}
      <header className="relative z-10 flex justify-between items-center text-xs tracking-widest uppercase">
        <button
          type="button"
          onClick={handleBack}
          className="flex items-center gap-2 px-3 py-1.5 bg-black/60 border border-[#2b3a2a] text-[#789077] hover:text-[#b9f046] hover:border-[#b9f046] transition-colors"
        >
          <span>[ BACKSPACE ]</span>
          <span>BACK</span>
        </button>

        <div className="flex items-center gap-2 text-[#789077] bg-black/60 px-3 py-1.5 border border-[#2b3a2a]">
          <span className="inline-block w-2 h-2 rounded-full bg-[#b9f046] animate-pulse" />
          <span>OPTIONS</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center max-w-2xl mx-auto w-full my-6 space-y-6">
        {/* Page Header Titles */}
        <section className="text-center">
          <h1 className="text-3xl md:text-5xl font-black tracking-wider text-[#b9f046] uppercase drop-shadow-[0_2px_10px_rgba(185,240,70,0.3)]">
            Options & Settings
          </h1>
          <p className="text-xs md:text-sm text-[#789077] mt-2 tracking-widest uppercase">
            Tune your burrow experience.
          </p>
        </section>

        {/* Audio Settings Card */}
        <section className="w-full bg-[#0c1613]/90 border-2 border-[#22352d] shadow-[0_0_25px_rgba(0,0,0,0.6)] p-6 md:p-8 relative space-y-5">
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-[#b9f046] text-black font-bold text-[10px] tracking-widest uppercase">
            ★ AUDIO MATRIX ★
          </div>

          <div className="space-y-4">
            {volumeChannels.map((channel) => (
              <div
                key={channel.id}
                className="bg-[#08100e]/70 border border-[#182620] p-4 space-y-2.5"
              >
                <div className="flex justify-between items-center gap-4">
                  <div>
                    <label
                      htmlFor={`volume-${channel.id}`}
                      className="text-xs font-bold uppercase tracking-widest text-white block"
                    >
                      {channel.label}
                    </label>
                    <span className="text-[11px] text-[#789077] block mt-0.5">
                      {channel.hint}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 bg-[#14201c] border border-[#293d33] text-[#b9f046] font-bold text-xs min-w-[3.25rem] text-center">
                    {isMuted ? "MUTE" : `${channel.value}%`}
                  </span>
                </div>

                <input
                  id={`volume-${channel.id}`}
                  type="range"
                  min="0"
                  max="100"
                  value={channel.value}
                  disabled={isMuted}
                  onChange={(e) => channel.onChange(Number(e.target.value))}
                  className="w-full accent-[#b9f046] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                />
              </div>
            ))}
          </div>

          {/* Audio Actions */}
          <div className="pt-4 border-t border-[#1b2b23] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={toggleMute}
              className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider border transition-colors ${
                isMuted
                  ? "bg-red-950/70 text-red-200 border-red-600 hover:bg-red-900/70"
                  : "bg-[#14201c] text-[#b9f046] border-[#293d33] hover:border-[#b9f046]"
              }`}
            >
              {isMuted ? "🔇 AUDIO MUTED" : "🔊 AUDIO ENABLED"}
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-4 py-2.5 bg-[#111917] text-[#9cb19e] border border-[#22352d] hover:border-[#4d6b5e] hover:text-white text-xs font-bold uppercase tracking-wider transition-colors"
              >
                RESET DEFAULTS
              </button>

              <button
                type="button"
                onClick={() => playSfx("/assets/audio/sfx/menu_select.wav")}
                className="px-5 py-2.5 bg-[#b9f046] text-black text-xs font-bold uppercase tracking-wider hover:bg-[#d2ff6b] shadow-[0_0_15px_rgba(185,240,70,0.25)] transition-colors"
              >
                TEST SFX ▶
              </button>
            </div>
          </div>
        </section>

        {/* Display Mode Card */}
        <section className="w-full bg-[#0c1613]/90 border-2 border-[#22352d] shadow-[0_0_25px_rgba(0,0,0,0.6)] p-6 md:p-8 relative">
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-[#b9f046] text-black font-bold text-[10px] tracking-widest uppercase">
            ★ DISPLAY MODE ★
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 bg-[#08100e]/70 border border-[#182620] p-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-white">
                Fullscreen Mode
              </div>
              <div className="text-[11px] text-[#789077] mt-0.5">
                Expand the burrow viewport across your entire screen.
              </div>
            </div>

            <button
              type="button"
              onClick={toggleFullscreen}
              className={`px-5 py-2.5 text-xs font-bold uppercase tracking-wider border transition-colors ${
                isFullscreen
                  ? "bg-[#b9f046] text-black border-[#e0ff88] hover:bg-[#d2ff6b] shadow-[0_0_15px_rgba(185,240,70,0.25)]"
                  : "bg-[#14201c] text-[#b9f046] border-[#293d33] hover:border-[#b9f046]"
              }`}
            >
              {isFullscreen ? "⛶ EXIT FULLSCREEN" : "⛶ ENTER FULLSCREEN"}
            </button>
          </div>
        </section>

        {/* Controls Reference Card */}
        <section className="w-full bg-[#0c1613]/80 border border-[#22352d] p-5 space-y-3">
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#8ba28a] border-b border-[#182620] pb-2">
            CONTROLS & NAVIGATION
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {CONTROL_HINTS.map((item) => (
              <div
                key={item.keys}
                className="flex items-center justify-between gap-3 bg-[#08100e]/60 border border-[#182620] px-3 py-2"
              >
                <span className="text-[#b9f046] font-bold tracking-wider">
                  {item.keys}
                </span>
                <span className="text-[#789077] text-right">{item.action}</span>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Bottom Footer */}
      <footer className="relative z-10 flex justify-between items-center text-[10px] text-[#556b5a] tracking-widest uppercase">
        <span>[ BACKSPACE ] RETURN TO MENU</span>
        <span>ONE SEWER. ONE CROWN.</span>
      </footer>
    </div>
  );
};

export default OptionsPage;
