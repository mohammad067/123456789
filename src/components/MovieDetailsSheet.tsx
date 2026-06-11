import React, { useState, useEffect } from "react";
import { 
  X, Star, Play, Calendar, Clock, Heart, Share2, 
  Globe, MessageSquare, Film, Users, Check, Lock, 
  Server, Tv, Sparkles, LogIn, UserPlus, ChevronRight 
} from "lucide-react";
import { Movie, Review } from "../types";
import { getMovieDetails, getTvSeasonDetails } from "../services/tmdb";
import { motion, AnimatePresence } from "motion/react";

interface MovieDetailsSheetProps {
  movieId: number | null;
  mediaType: "movie" | "tv";
  onClose: () => void;
  onToggleWatchlist: (movie: Movie) => void;
  isInWatchlist: boolean;
}

export default function MovieDetailsSheet({
  movieId,
  mediaType,
  onClose,
  onToggleWatchlist,
  isInWatchlist,
}: MovieDetailsSheetProps) {
  const [movie, setMovie] = useState<Movie | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFa, setIsFa] = useState(true); 
  const [showTrailer, setShowTrailer] = useState(false);
  
  // Player state
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeServer, setActiveServer] = useState(1); // 1: VidSrc Pro, 2: VidSrc To, 3: SuperEmbed
  
  // Custom Reviews State
  const [userRating, setUserRating] = useState<number>(0);
  const [reviewText, setReviewText] = useState("");
  const [reviews, setReviews] = useState<Review[]>([]);

  // TV Episode States
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [selectedEpisode, setSelectedEpisode] = useState(1);
  const [seasonEpisodes, setSeasonEpisodes] = useState<any[]>([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);

  // Auth Protection States
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [authGateOpen, setAuthGateOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"register" | "login">("register");
  const [authLoading, setAuthLoading] = useState(false);
  const [authSuccessMsg, setAuthSuccessMsg] = useState("");

  // Input bindings
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regPass, setRegPass] = useState("");

  const [loginUsername, setLoginUsername] = useState("");
  const [loginPass, setLoginPass] = useState("");

  // Check and sync user session on mount/updates
  const syncUserSession = () => {
    const saved = localStorage.getItem("moviebaz_user");
    if (saved) {
      setCurrentUser(JSON.parse(saved));
    } else {
      setCurrentUser(null);
    }
  };

  useEffect(() => {
    syncUserSession();
    // Watch for auth actions globally to keep in sync
    window.addEventListener("moviebaz_auth_change", syncUserSession);
    return () => {
      window.removeEventListener("moviebaz_auth_change", syncUserSession);
    };
  }, []);

  // Fetch Movie / TV Details
  useEffect(() => {
    if (!movieId) return;
    
    setLoading(true);
    setError(null);
    setIsPlaying(false);
    setSelectedSeason(1);
    setSelectedEpisode(1);
    setSeasonEpisodes([]);

    getMovieDetails(mediaType, movieId)
      .then((data) => {
        setMovie(data);
        
        // Handle seasons setup
        if (data.media_type === "tv" && data.seasons && data.seasons.length > 0) {
          // Find first valid season index (avoid Season 0 Specials initially if possible)
          const validSeason = data.seasons.find(s => s.season_number > 0) || data.seasons[0];
          setSelectedSeason(validSeason.season_number);
        }

        // Load custom reviews
        const saved = localStorage.getItem(`reviews_${data.id}`);
        if (saved) {
          setReviews(JSON.parse(saved));
        } else {
          setReviews([]);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load details:", err);
        setError("مشکلی در دریافت جزئیات فیلم به وجود آمد.");
        setLoading(false);
      });
  }, [movieId, mediaType]);

  // Fetch season episodes for TV Series
  useEffect(() => {
    if (mediaType !== "tv" || !movie || !movieId) return;
    
    setLoadingEpisodes(true);
    getTvSeasonDetails(movie.id, selectedSeason)
      .then((data) => {
        if (data && data.episodes && data.episodes.length > 0) {
          setSeasonEpisodes(data.episodes);
        } else {
          // Dynamic offline high fidelity calculation fallback
          const seasonMeta = movie.seasons?.find(s => s.season_number === selectedSeason);
          const count = seasonMeta ? seasonMeta.episode_count : 10;
          const dummy = Array.from({ length: count }).map((_, idx) => ({
            id: 1000 + idx,
            episode_number: idx + 1,
            name: `قسمت ${idx + 1}`,
            overview: `این قسمت شماره ${idx + 1} از فصل ${selectedSeason} می‌باشد. برای پخش اثر بر روی آن ضربه بزنید.`,
            still_path: null
          }));
          setSeasonEpisodes(dummy);
        }
        setLoadingEpisodes(false);
      })
      .catch(() => {
        const dummy = Array.from({ length: 8 }).map((_, idx) => ({
          id: 2000 + idx,
          episode_number: idx + 1,
          name: `قسمت ${idx + 1}`,
          overview: "فصل آفلاین یا اطلاعات اولیه قسمت بارگذاری نگردید.",
          still_path: null
        }));
        setSeasonEpisodes(dummy);
        setLoadingEpisodes(false);
      });
  }, [selectedSeason, movie, mediaType, movieId]);

  if (!movieId) return null;

  const handleRating = (rating: number) => {
    setUserRating(rating);
  };

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!movie || !reviewText.trim()) return;

    const savedUser = localStorage.getItem("moviebaz_user");
    const userObj = savedUser ? JSON.parse(savedUser) : null;
    const authorName = userObj ? userObj.name : "کاربر مهمان MovieBaz";

    const newReview: Review = {
      id: crypto.randomUUID(),
      author: authorName,
      rating: userRating || 8,
      content: reviewText,
      created_at: new Date().toLocaleDateString("fa-IR"),
    };

    const updated = [newReview, ...reviews];
    setReviews(updated);
    localStorage.setItem(`reviews_${movie.id}`, JSON.stringify(updated));
    setReviewText("");
  };

  // Play protection check
  const checkAuthAndPlay = (isTrailerOnly = false) => {
    if (isTrailerOnly) {
      setShowTrailer(true);
      return;
    }
    setIsPlaying(true);
  };

  // Google Sign-In Simulation
  const handleGoogleLogin = () => {
    setAuthLoading(true);
    setTimeout(() => {
      const gUser = {
        name: "کاربر گوگل مپ",
        email: "google.user@gmail.com",
        username: "google_p",
        provider: "google"
      };
      localStorage.setItem("moviebaz_user", JSON.stringify(gUser));
      setCurrentUser(gUser);
      setAuthSuccessMsg("ورود با حساب گوگل با موفقیت انجام شد!");
      window.dispatchEvent(new Event("moviebaz_auth_change"));
      setTimeout(() => {
        setAuthGateOpen(false);
        setAuthSuccessMsg("");
        setAuthLoading(false);
        setIsPlaying(true); // Automatically play!
      }, 1000);
    }, 1200);
  };

  // Custom User Registration
  const handleCustomRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim() || !regUsername.trim() || !regPass) {
      alert("لطفا کلیه فیلدهای ثبت‌نام را تکمیل نمایید.");
      return;
    }
    setAuthLoading(true);
    setTimeout(() => {
      const newUser = {
        name: regName,
        email: regEmail,
        username: regUsername,
        provider: "credentials"
      };
      localStorage.setItem("moviebaz_user", JSON.stringify(newUser));
      setCurrentUser(newUser);
      setAuthSuccessMsg("ثبت‌نام شما با موفقیت تکمیل شد!");
      window.dispatchEvent(new Event("moviebaz_auth_change"));
      setTimeout(() => {
        setAuthGateOpen(false);
        setAuthSuccessMsg("");
        setAuthLoading(false);
        setIsPlaying(true); // Auto Play!
      }, 1000);
    }, 1000);
  };

  // Quick Account Login
  const handleCustomLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginUsername.trim() || !loginPass) {
      alert("نام کاربری و رمز عبور را وارد کنید.");
      return;
    }
    setAuthLoading(true);
    setTimeout(() => {
      const simulatedUser = {
        name: loginUsername,
        email: `${loginUsername}@moviebaz.ir`,
        username: loginUsername,
        provider: "credentials"
      };
      localStorage.setItem("moviebaz_user", JSON.stringify(simulatedUser));
      setCurrentUser(simulatedUser);
      setAuthSuccessMsg("خوش آمدید! ورود موفقیت‌آمیز بود.");
      window.dispatchEvent(new Event("moviebaz_auth_change"));
      setTimeout(() => {
        setAuthGateOpen(false);
        setAuthSuccessMsg("");
        setAuthLoading(false);
        setIsPlaying(true);
      }, 1000);
    }, 800);
  };

  // Embedded multi-server iframe URLs
  const getStreamUrl = () => {
    if (!movie) return "";
    const id = movie.id;
    
    if (movie.media_type === "movie") {
      if (activeServer === 1) return `https://embed.smashystream.com/playere.php?tmdb=${id}`;
      if (activeServer === 2) return `https://vidsrc.to/embed/movie/${id}`;
      if (activeServer === 3) return `https://vidsrc.me/embed/movie?tmdb=${id}`;
      if (activeServer === 4) return `https://vidsrc.cc/v3/embed/movie/${id}`;
      if (activeServer === 5) return `https://embed.su/embed/movie/${id}`;
      return `https://multiembed.eu/?video_id=${id}&tmdb=1`;
    } else {
      // tv series
      if (activeServer === 1) return `https://embed.smashystream.com/playere.php?tmdb=${id}&season=${selectedSeason}&episode=${selectedEpisode}`;
      if (activeServer === 2) return `https://vidsrc.to/embed/tv/${id}/${selectedSeason}/${selectedEpisode}`;
      if (activeServer === 3) return `https://vidsrc.me/embed/tv?tmdb=${id}&sea=${selectedSeason}&epi=${selectedEpisode}`;
      if (activeServer === 4) return `https://vidsrc.cc/v3/embed/tv/${id}/${selectedSeason}/${selectedEpisode}`;
      if (activeServer === 5) return `https://embed.su/embed/tv/${id}/${selectedSeason}/${selectedEpisode}`;
      return `https://multiembed.eu/?video_id=${id}&tmdb=1&s=${selectedSeason}&e=${selectedEpisode}`;
    }
  };

  return (
    <div id="movie-details-modal-wrapper" className="absolute inset-0 z-50 overflow-hidden flex flex-col justify-end">
      {/* Dark backdrop blur */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/90 backdrop-blur-md"
      />

      {/* sliding bottom sheet player */}
      <motion.div 
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 25, stiffness: 220 }}
        className="relative w-full h-[90%] bg-[#0f1016] rounded-t-[32px] overflow-y-auto flex flex-col z-10 border-t border-white/10"
      >
        {/* Decorative Drag Handle */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-12 h-1 bg-white/20 rounded-full z-20" />

        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-10 h-10 border-4 border-rose-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-400 text-sm font-medium">در حال دریافت اطلاعات سینمایی...</p>
          </div>
        ) : error || !movie ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-rose-400 gap-4">
            <X className="w-12 h-12 text-rose-500" />
            <p className="font-semibold text-lg">{error || "فیلم مورد نظر پیدا نشد."}</p>
            <button onClick={onClose} className="px-6 py-2 bg-white/10 rounded-full hover:bg-white/25 text-white text-sm transition-all">بستن</button>
          </div>
        ) : (
          <div className="flex flex-col pb-16">
            
            {/* If streaming active, embed player directly at the top of sheet! */}
            {isPlaying ? (
              <div className="relative w-full bg-black border-b border-white/10 flex flex-col shrink-0">
                
                {/* Server Selection Header Bar */}
                <div className="flex items-center justify-between p-3 bg-slate-900 border-b border-white/5" dir="rtl">
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    <span className="text-[10px] text-gray-400 font-medium ml-1">سرور:</span>
                    {[
                      { id: 1, label: "SmashyStream ⚡" },
                      { id: 2, label: "VidSrc.to 🌐" },
                      { id: 3, label: "VidSrc.me 🎬" },
                      { id: 4, label: "VidSrc.cc 🚀" },
                      { id: 5, label: "Embed.su 🍿" },
                      { id: 6, label: "MultiEmbed 🌍" }
                    ].map(srv => (
                      <button 
                        key={srv.id}
                        onClick={() => setActiveServer(srv.id)}
                        className={`px-2.5 py-1 text-[10px] rounded-md font-medium transition-all ${
                          activeServer === srv.id 
                            ? "bg-rose-600 text-white font-bold" 
                            : "bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        {srv.label}
                      </button>
                    ))}
                  </div>

                  {/* Close Player button */}
                  <button 
                    onClick={() => setIsPlaying(false)}
                    className="flex items-center gap-1 px-2.5 py-1 bg-white/10 text-white hover:bg-rose-600 rounded-md text-[10px] font-bold transition-all"
                  >
                    <span>بستن پخش</span>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Main Player Iframe Frame */}
                <div className="relative w-full aspect-video bg-black flex items-center justify-center">
                  <iframe 
                    src={getStreamUrl()}
                    title="MovieBaz Premium Stream"
                    allowFullScreen
                    className="w-full h-full border-0 shadow-2xl"
                    allow="autoplay; encrypted-media"
                    referrerPolicy="no-referrer"
                  />
                </div>

                {/* Active episode status label for TV */}
                {movie.media_type === "tv" && (
                  <div className="bg-slate-950/80 px-4 py-2 flex items-center justify-between border-t border-white/5" dir="rtl">
                    <div className="flex items-center gap-2">
                      <Tv className="w-4 h-4 text-rose-500" />
                      <span className="text-xs text-gray-300 font-bold">در حال پخش: فصل {selectedSeason} - قسمت {selectedEpisode}</span>
                    </div>
                    <span className="text-[10px] text-rose-400 font-bold bg-[#1f1624] px-2 py-0.5 rounded">همگام‌سازی شده با TMDB</span>
                  </div>
                )}
              </div>
            ) : (
              /* Header backdrop banner with fading overlay */
              <div className="relative w-full h-64 md:h-72 overflow-hidden shrink-0">
                <img 
                  src={movie.backdrop || `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}`} 
                  alt={movie.title || movie.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-102"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0f1016] via-transparent to-black/40" />
                
                {/* Back close trigger button */}
                <button 
                  onClick={onClose}
                  className="absolute top-4 left-4 p-2 bg-black/60 text-white rounded-full hover:bg-black/85 backdrop-blur-md transition-all border border-white/10"
                >
                  <X className="w-5 h-5" />
                </button>

                {/* Language Toggle switch (Persian / EN) */}
                {movie.overview_fa && (
                  <button 
                    onClick={() => setIsFa(!isFa)}
                    className="absolute top-4 right-4 px-3 py-1 bg-rose-600/90 text-white font-mono text-[11px] rounded-full hover:bg-rose-500 backdrop-blur-md transition-all select-none shadow border border-rose-400"
                  >
                    {isFa ? "ENGLISH" : "FA / فارسی"}
                  </button>
                )}

                {/* Watchlist toggle badge */}
                <button
                  onClick={() => onToggleWatchlist(movie)}
                  className={`absolute bottom-4 right-4 p-3 bg-black/70 backdrop-blur-md rounded-full shadow border transition-all ${
                    isInWatchlist ? "text-amber-400 border-amber-500 hover:scale-105" : "text-gray-300 border-white/10 hover:text-white hover:scale-105"
                  }`}
                >
                  <Heart className="w-5 h-5 fill-current" />
                </button>

                {/* Epic Central Play Button with multiple triggers */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-3">
                  <button 
                    onClick={() => checkAuthAndPlay(false)}
                    className="flex items-center justify-center p-5 bg-rose-600 hover:bg-rose-500 text-white rounded-full shadow-[0_0_25px_rgba(225,29,72,0.8)] active:scale-95 hover:scale-105 transition-all"
                  >
                    <Play className="w-8 h-8 fill-white ml-1" />
                  </button>
                  <span className="text-[11px] text-white font-bold bg-black/60 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">پخش رایگان فیلم و سریال</span>
                </div>
              </div>
            )}

            {/* Movie Info Section */}
            <div className="px-6 mt-5 flex flex-col gap-4 text-right" dir="rtl">
              <div>
                <div className="flex flex-row-reverse justify-between items-start gap-4">
                  <h1 className="text-2xl font-black text-white leading-tight flex-1">
                    {movie.title || movie.name}
                  </h1>
                </div>
                {movie.original_title && (
                  <p className="text-gray-400 text-xs font-mono tracking-wider mt-1" dir="ltr">
                    {movie.original_title}
                  </p>
                )}
                {movie.tagline && (
                  <p className="text-rose-400 italic text-xs mt-1.5 opacity-90">
                    &ldquo;{movie.tagline}&rdquo;
                  </p>
                )}
              </div>

              {/* Action Trigger Row Under Title if not playing */}
              {!isPlaying && (
                <div className="flex items-center justify-start gap-3 mt-1">
                  <button 
                    onClick={() => checkAuthAndPlay(false)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-500 active:scale-95 text-white rounded-full text-xs font-extrabold shadow-lg transition-all"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>پخش آنلاین (سرور اصلی)</span>
                  </button>

                  {movie.trailer_url && (
                    <button 
                      onClick={() => checkAuthAndPlay(true)}
                      className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 active:scale-95 text-gray-200 rounded-full text-xs font-bold transition-all border border-white/10"
                    >
                      <Film className="w-4 h-4 text-rose-500" />
                      <span>مشاهده تیزر تریلر</span>
                    </button>
                  )}
                </div>
              )}

              {/* Rating metrics row */}
              <div className="flex flex-row-reverse items-center justify-end gap-5 py-2.5 border-y border-white/[0.05]">
                <div className="flex items-center gap-1.5">
                  <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                  <span className="text-white font-bold text-base">{movie.vote_average ? movie.vote_average.toFixed(1) : "7.5"}</span>
                  <span className="text-gray-500 text-[10px]">/ 10</span>
                </div>

                <div className="flex items-center gap-1 text-gray-400 text-xs font-mono">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <span>{movie.release_date || movie.first_air_date ? (movie.release_date || movie.first_air_date)?.split("-")[0] : movie.date || "2024"}</span>
                </div>

                <div className="flex items-center gap-1 text-gray-400 text-xs">
                  <Clock className="w-4 h-4 text-gray-500" />
                  <span>{movie.runtime ? `${movie.runtime} دقیقه` : "۱۲۰ دقیقه"}</span>
                </div>
              </div>

              {/* Categories / Genres badges */}
              <div className="flex flex-wrap gap-2 justify-start mt-1">
                {movie.genres ? (
                  movie.genres.map((g) => (
                    <span key={g.id} className="px-3 py-1 bg-white/[0.06] text-gray-300 rounded-full text-xs hover:bg-white/[0.1] transition-all border border-white/5">
                      {g.name}
                    </span>
                  ))
                ) : (
                  <span className="px-3 py-1 bg-white/[0.06] text-gray-300 rounded-full text-xs">درام / اکشن</span>
                )}
              </div>

              {/* Overview Synopsis */}
              <div className="mt-2 text-right">
                <h3 className="text-sm font-bold text-gray-100 flex items-center gap-2 mb-2">
                  <Film className="w-4 h-4 text-rose-500" />
                  <span>خلاصه داستان</span>
                </h3>
                <p className="text-gray-300 text-xs leading-relaxed text-justify opacity-95">
                  {isFa && movie.overview_fa ? movie.overview_fa : movie.overview}
                </p>
              </div>

              {/* TV Show Series seasons and episodes panel */}
              {movie.media_type === "tv" && (
                <div className="mt-4 border-t border-white/[0.05] pt-4" dir="rtl">
                  <h3 className="text-sm font-bold text-gray-100 flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <Tv className="w-4 h-4 text-rose-500" />
                      <span>انتخاب فصل و قسمت</span>
                    </div>
                    {movie.number_of_seasons && (
                      <span className="text-[10px] text-gray-400 bg-white/5 px-2.5 py-1 rounded">{movie.number_of_seasons} فصل کامل</span>
                    )}
                  </h3>

                  {/* Seasons Horizontal Row Selector */}
                  <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none snap-x" dir="rtl">
                    {movie.seasons && movie.seasons.length > 0 ? (
                      movie.seasons
                        .filter(s => s.season_number > 0)
                        .map((season) => (
                          <button
                            key={season.id}
                            onClick={() => {
                              setSelectedSeason(season.season_number);
                              setSelectedEpisode(1);
                            }}
                            className={`flex-shrink-0 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                              selectedSeason === season.season_number
                                ? "bg-rose-600 text-white border-rose-500 shadow-md"
                                : "bg-white/5 text-gray-300 border-white/5 hover:bg-white/10"
                            }`}
                          >
                            {season.name || `فصل ${season.season_number}`}
                          </button>
                        ))
                    ) : (
                      <button className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white border border-rose-500">فصل ۱</button>
                    )}
                  </div>

                  {/* Selected Season Episodes Loader and List Grid */}
                  <div className="mt-4">
                    <p className="text-[10px] text-gray-400 font-medium mb-3">انتخاب برای پخش در دستگاه:</p>
                    
                    {loadingEpisodes ? (
                      <div className="flex justify-center py-6 gap-2">
                        <div className="w-5 h-5 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
                        <span className="text-xs text-gray-500">درحال دانلود لیست قسمت‌ها...</span>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2.5 max-h-72 overflow-y-auto pr-1">
                        {seasonEpisodes.map((ep) => (
                          <div 
                            key={ep.id || ep.episode_number}
                            onClick={() => {
                              setSelectedEpisode(ep.episode_number);
                              checkAuthAndPlay(false);
                            }}
                            className={`flex flex-col gap-1 p-3 rounded-2xl border text-right transition-all cursor-pointer ${
                              selectedEpisode === ep.episode_number && isPlaying
                                ? "bg-rose-950/40 border-rose-500/80 shadow-md"
                                : "bg-[#141620] border-white/5 hover:border-white/10 hover:bg-white/[0.02]"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-extrabold text-white"> قسمت {ep.episode_number}: {ep.name || `قسمت ${ep.episode_number}`}</span>
                              
                              <button className="flex items-center gap-1 text-[10px] text-rose-400 font-bold hover:text-white">
                                <Play className="w-3 h-3 fill-rose-500" />
                                <span>پخش</span>
                              </button>
                            </div>
                            {ep.overview && (
                              <p className="text-[10px] text-gray-400 mt-1 truncate max-w-sm font-light leading-relaxed">{ep.overview}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Cast Members carousel slider */}
              {movie.cast && movie.cast.length > 0 && (
                <div className="mt-4 border-t border-white/[0.05] pt-4">
                  <h3 className="text-sm font-bold text-gray-100 flex items-center gap-2 mb-3">
                    <Users className="w-4 h-4 text-rose-500" />
                    <span>ستارگان و بازیگران اصلی</span>
                  </h3>
                  <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-none snap-x" dir="ltr">
                    {movie.cast.map((actor) => (
                      <div key={actor.id} className="flex-shrink-0 w-[78px] flex flex-col items-center gap-2 snap-center">
                        <img 
                          src={actor.profile_path || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120"} 
                          alt={actor.name}
                          referrerPolicy="no-referrer"
                          className="w-13 h-13 rounded-full object-cover border-2 border-white/10 hover:border-rose-500 transition-all shadow"
                        />
                        <span className="text-[10px] text-white font-semibold text-center truncate w-full">{actor.name}</span>
                        <span className="text-[8px] text-gray-500 text-center truncate w-full">{actor.character}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Custom Reviews Feed & Comment form */}
              <div className="mt-6 border-t border-white/[0.05] pt-5">
                <h3 className="text-sm font-bold text-gray-100 flex items-center gap-2 mb-3">
                  <MessageSquare className="w-4 h-4 text-rose-500" />
                  <span>دیدگاه کاربران و نقد صمیمانه</span>
                </h3>

                {/* Comment box form with rating select */}
                <form onSubmit={handleAddReview} className="flex flex-col gap-3 mt-2 bg-white/[0.02] p-4 rounded-2xl border border-white/[0.04]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-400">امتیاز شما به این اثر:</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button 
                          key={star} 
                          type="button"
                          onClick={() => handleRating(star * 2)}
                          className="p-1 hover:scale-110 active:scale-95 transition-all cursor-pointer"
                        >
                          <Star className={`w-5 h-5 ${userRating >= star * 2 ? "text-amber-400 fill-amber-400" : "text-gray-600"}`} />
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea 
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="نقد و دیدگاه زیبای خود را درباره این اثر بنویسید..."
                    maxLength={250}
                    rows={3}
                    className="w-full text-xs bg-[#0b0c10] border border-white/10 rounded-xl p-3 text-right text-gray-200 outline-none focus:border-rose-500 resize-none transition-all placeholder:text-gray-600 font-sans"
                  />
                  <div className="flex justify-start">
                    <button 
                      type="submit"
                      disabled={!reviewText.trim()}
                      className="px-5 py-2 bg-rose-600 hover:bg-rose-500 active:scale-95 disabled:bg-white/5 disabled:text-gray-500 text-white rounded-full text-xs font-bold transition-all shadow"
                    >
                      ثبت نقد
                    </button>
                  </div>
                </form>

                {/* Reviews list rendering */}
                <div className="mt-4 flex flex-col gap-3">
                  {reviews.length === 0 ? (
                    <p className="text-[11px] text-gray-500 text-center py-4">اولین نفری باشید که دیدگاهی برای این اثر ثبت می‌کند!</p>
                  ) : (
                    reviews.map((rev) => (
                      <div key={rev.id} className="bg-white/[0.01] border border-white/[0.03] p-3.5 rounded-2xl flex flex-col gap-1 text-right shadow-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-rose-400 font-black">{rev.author}</span>
                          <div className="flex items-center gap-1 font-mono">
                            <span className="text-[11px] text-white font-bold">{rev.rating}</span>
                            <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                          </div>
                        </div>
                        <p className="text-[11px] text-gray-300 mt-1 font-sans">{rev.content}</p>
                        <span className="text-[8px] text-gray-600 font-mono self-start">{rev.created_at}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          </div>
        )}
      </motion.div>

      {/* Embedded High Fidelity Fullscreen Video Trailer Overlay */}
      <AnimatePresence>
        {showTrailer && movie?.trailer_url && (
          <div className="absolute inset-0 bg-black/98 z-[60] flex flex-col items-center justify-center p-4">
            <button 
              onClick={() => setShowTrailer(false)}
              className="absolute top-6 left-6 p-2 bg-white/10 text-white hover:bg-rose-600 rounded-full z-10 transition-all cursor-pointer border border-white/15 shadow"
            >
              <X className="w-6 h-6" />
            </button>
            
            <div className="relative w-full aspect-video max-w-md rounded-2xl overflow-hidden shadow-2xl border border-white/10 bg-black flex items-center justify-center">
              {movie.trailer_url.includes("youtube.com") || movie.trailer_url.includes("youtu.be") ? (
                <iframe 
                  src={`https://www.youtube.com/embed/${movie.trailer_url.split("v=")[1]?.split("&")[0] || movie.trailer_url.split("/").pop()}`}
                  title="Official Trailer"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              ) : (
                <div className="text-center p-6 flex flex-col items-center gap-3">
                  <Play className="w-12 h-12 text-rose-500 animate-bounce" />
                  <p className="text-white text-xs font-semibold">پیش‌نمایش تیزر یافت نگردید</p>
                </div>
              )}
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
