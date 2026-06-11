import React, { useState, useEffect } from "react";
import { Battery, Wifi, Signal, Lock, Unlock, Moon, Sun, Volume2 } from "lucide-react";

interface AndroidFrameProps {
  children: React.ReactNode;
}

export default function AndroidFrame({ children }: AndroidFrameProps) {
  const [time, setTime] = useState("");
  const [isLocked, setIsLocked] = useState(false);
  const [brightness, setBrightness] = useState(100);
  const [volumeShow, setVolumeShow] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      let minutes = now.getMinutes().toString().padStart(2, "0");
      setTime(`${hours}:${minutes}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  const toggleLock = () => {
    setIsLocked(!isLocked);
  };

  const handleVolumeBtn = () => {
    setVolumeShow(true);
    const timeout = setTimeout(() => setVolumeShow(false), 2000);
    return () => clearTimeout(timeout);
  };

  return (
    <div id="android-device-outer" className="min-h-screen bg-[#060608] flex items-center justify-center p-0 md:p-8 overflow-x-hidden select-none font-sans antialiased text-gray-200">
      {/* Surrounding background ambient cinematic shadows */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(225,29,72,0.06)_0%,transparent_70%)] pointer-events-none" />

      {/* Main Physical Phone Wrapper - Responsive: vanishes frame container on small outputs */}
      <div 
        id="physical-phone-body" 
        className="relative w-full h-[100vh] md:w-[412px] md:h-[846px] bg-[#12131a] rounded-none md:rounded-[52px] shadow-[0_0_0_12px_#272935,0_20px_50px_rgba(0,0,0,0.8),0_0_0_2px_#3f4255] md:border-4 md:border-[#1a1b24] overflow-hidden flex flex-col transition-all duration-500 ease-out"
      >
        {/* Physical Camera Notch (Android style pill punch-hole) */}
        <div id="camera-notch" className="hidden md:flex absolute top-3 left-1/2 -translate-x-1/2 w-28 h-6 bg-black rounded-full z-50 items-center justify-between px-3 text-[10px] text-white/40">
          <div className="w-2.5 h-2.5 bg-gray-950 rounded-full border border-gray-900 flex-shrink-0" />
          <span className="text-[9px] font-semibold text-emerald-500 tracking-wider">MOVIEBAZ</span>
          <div className="w-1.5 h-1.5 bg-blue-900 rounded-full flex-shrink-0" />
        </div>

        {/* Dynamic Locked Overlay Screen */}
        {isLocked && (
          <div 
            id="lockscreen-shield" 
            onClick={toggleLock}
            className="absolute inset-0 bg-[#06070a]/95 backdrop-blur-md z-50 flex flex-col items-center justify-between py-16 text-center animate-fade-in cursor-pointer"
          >
            <div className="flex flex-col items-center mt-12 gap-2">
              <Lock className="w-12 h-12 text-rose-500 animate-pulse" />
              <p className="text-gray-400 text-sm mt-4">ضربه بزنید تا باز شود</p>
            </div>
            
            <div className="flex flex-col items-center gap-1">
              <span className="text-5xl font-extrabold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-amber-300">
                {time}
              </span>
              <p className="text-xs text-gray-500 uppercase tracking-widest mt-2 font-mono">
                {new Date().toLocaleDateString("fa-IR", { weekday: 'long', day: 'numeric', month: 'long' })}
              </p>
            </div>

            <div className="w-32 h-1 bg-white/20 rounded-full shrink-0" />
          </div>
        )}

        {/* Simulation: Side Hardware Controls (Floating beside container on desktop) */}
        <div className="hidden md:flex absolute right-[-17px] top-[140px] flex-col gap-5 z-40">
          {/* Volume Key Up */}
          <button 
            type="button"
            onClick={handleVolumeBtn}
            className="w-[5px] h-12 bg-gradient-to-l from-[#3f4255] to-[#272935] hover:brightness-110 active:translate-x-[2px] transition-all rounded-r-md cursor-pointer border-r border-[#616582]"
          />
          {/* Power Lock Key */}
          <button 
            type="button"
            onClick={toggleLock}
            className="w-[5px] h-16 bg-gradient-to-l from-[#e11d48] to-[#9f1239] hover:brightness-110 active:translate-x-[2px] transition-all rounded-r-md cursor-pointer border-r border-rose-300"
          />
        </div>

        {/* Real-time Status Bar (Android System Panel) */}
        <div 
          id="android-statusbar" 
          className="w-full h-11 bg-[#090a0f] px-6 md:px-7 flex justify-between items-center text-xs font-semibold z-40 select-none select-none select-none text-white/90 border-b border-white/[0.03]"
        >
          {/* Time on left side */}
          <div className="font-mono text-[11px] tracking-wide mt-0.5">{time || "12:00"}</div>
          
          {/* Android Notch Spacer on Desktop */}
          <div className="hidden md:block w-32 h-5" />

          {/* Icons on right side */}
          <div className="flex items-center gap-1.5 text-[11.5px] opacity-90">
            <Signal className="w-3.5 h-3.5 text-gray-200 shrink-0" />
            <span className="text-[10px] font-mono tracking-tighter text-emerald-500">5G</span>
            <Wifi className="w-3.5 h-3.5 text-gray-200 shrink-0" />
            <Battery className="w-4 h-4 text-rose-500 ml-0.5" />
          </div>
        </div>

        {/* Internal Application Viewport */}
        <main id="app-viewport" className="relative flex-1 w-full overflow-hidden bg-[#090a10] flex flex-col">
          {children}
        </main>

        {/* Interactive Virtual Volume Bar Indicator */}
        {volumeShow && (
          <div className="absolute right-4 top-[170px] w-5 h-24 bg-black/60 backdrop-blur-md rounded-full z-50 flex flex-col items-center justify-between py-2 border border-white/10 animate-fade-in">
            <Volume2 className="w-3 h-3 text-rose-500" />
            <div className="w-1.5 flex-1 bg-white/20 round-full mx-1 my-2 relative rounded overflow-hidden">
              <div className="absolute bottom-0 left-0 right-0 h-2/3 bg-rose-500 rounded" />
            </div>
          </div>
        )}

        {/* Physical Navigation Pill (Android Style Gestures) */}
        <div id="android-nav-gesture-bar" className="w-full h-5 bg-[#090a10] flex items-center justify-center z-40 pb-2.5">
          <div className="w-32 h-1.5 bg-white/25 rounded-full hover:bg-white/40 active:bg-white/60 transition-all cursor-pointer" onClick={toggleLock} />
        </div>
      </div>
    </div>
  );
}
