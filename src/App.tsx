import React, { useState, useEffect } from "react";
import { 
  Home as HomeIcon, 
  Search as SearchIcon, 
  Heart as HeartIcon, 
  Sparkles as SparklesIcon, 
  User as UserIcon, 
  Plus, 
  ChevronLeft, 
  Play, 
  Star, 
  Film, 
  Tv, 
  Info, 
  Github, 
  Check, 
  Key,
  X,
  Lock,
  LogIn,
  UserPlus
} from "lucide-react";
import AndroidFrame from "./components/AndroidFrame";
import MovieDetailsSheet from "./components/MovieDetailsSheet";
import MovieBuddy from "./components/MovieBuddy";
import { Movie } from "./types";
import { 
  getPopularMovies, 
  getNowPlayingMovies, 
  getMoviesGrid, 
  getTvGrid, 
  searchMovies,
  getTMDBKey 
} from "./services/tmdb";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  const [activeTab, setActiveTab] = useState<"home" | "explore" | "watchlist" | "ai" | "profile">("home");
  
  // Custom User Auth Session
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [profileAuthMode, setProfileAuthMode] = useState<"register" | "login">("register");
  
  // Registration Form Bindings
  const [pRegName, setPRegName] = useState("");
  const [pRegEmail, setPRegEmail] = useState("");
  const [pRegUsername, setPRegUsername] = useState("");
  const [pRegPass, setPRegPass] = useState("");

  // Login Form Bindings
  const [pLoginUser, setPLoginUser] = useState("");
  const [pLoginPass, setPLoginPass] = useState("");

  const syncAppUser = () => {
    const saved = localStorage.getItem("moviebaz_user");
    if (saved) {
      setCurrentUser(JSON.parse(saved));
    } else {
      setCurrentUser(null);
    }
  };

  useEffect(() => {
    syncAppUser();
    window.addEventListener("moviebaz_auth_change", syncAppUser);
    return () => {
      window.removeEventListener("moviebaz_auth_change", syncAppUser);
    };
  }, []);

  // Categorized movie datasets list
  const [nowPlaying, setNowPlaying] = useState<Movie[]>([]);
  const [popular, setPopular] = useState<Movie[]>([]);
  const [allMovies, setAllMovies] = useState<Movie[]>([]);
  const [allSeries, setAllSeries] = useState<Movie[]>([]);
  
  // Tab states inside home tab: "all", "movies", "tv"
  const [homeSubTab, setHomeSubTab] = useState<"all" | "movies" | "tv">("all");
  
  // Search & Filters parameters
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Movie[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null);

  // Detail Modal tracking
  const [viewMovie, setViewMovie] = useState<{ id: number; type: "movie" | "tv" } | null>(null);

  // Watchlist synchronizer
  const [watchlist, setWatchlist] = useState<Movie[]>([]);

  // TMDB custom key config modal state
  const [customKeyInput, setCustomKeyInput] = useState("");
  const [hasCustomKey, setHasCustomKey] = useState(false);

  // Load baseline assets
  useEffect(() => {
    // Sync watchlist
    const saved = localStorage.getItem("moviebaz_watchlist");
    if (saved) {
      setWatchlist(JSON.parse(saved));
    }

    // Checking TMDB key state
    const key = getTMDBKey();
    setHasCustomKey(!!key);
    if (key) {
      setCustomKeyInput(key);
    }

    // Loading collections
    refreshAllData();
  }, []);

  const refreshAllData = () => {
    getNowPlayingMovies().then(setNowPlaying);
    getPopularMovies().then(setPopular);
    getMoviesGrid(1).then(setAllMovies);
    getTvGrid(1).then(setAllSeries);
  };

  // Live search handler
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    const timeout = setTimeout(() => {
      searchMovies(searchQuery)
        .then((res) => {
          setSearchResults(res);
          setSearching(false);
        })
        .catch(() => setSearching(false));
    }, 400);

    return () => clearTimeout(timeout);
  }, [searchQuery]);

  // Watchlist toggle mechanic
  const handleToggleWatchlist = (movie: Movie) => {
    const exists = watchlist.some((m) => m.id === movie.id);
    let updated: Movie[] = [];
    if (exists) {
      updated = watchlist.filter((m) => m.id !== movie.id);
    } else {
      updated = [movie, ...watchlist];
    }
    setWatchlist(updated);
    localStorage.setItem("moviebaz_watchlist", JSON.stringify(updated));
  };

  // Genre metadata for offline filter triggers
  const genres = [
    { id: 28, name: "اکشن" },
    { id: 12, name: "ماجراجویی" },
    { id: 35, name: "کمدی" },
    { id: 18, name: "درام" },
    { id: 878, name: "علمی تخیلی" }
  ];

  const handleSaveCustomKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (customKeyInput.trim()) {
      localStorage.setItem("moviebaz_tmdb_key", customKeyInput.trim());
      setHasCustomKey(true);
    } else {
      localStorage.removeItem("moviebaz_tmdb_key");
      setHasCustomKey(false);
    }
    refreshAllData();
  };

  const handleProfileRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pRegName.trim() || !pRegEmail.trim() || !pRegUsername.trim()) {
      alert("لطفا ابتدا کلیه فیلدهای ثبت نام را تکمیل فرمایید.");
      return;
    }
    const newUser = {
      name: pRegName,
      email: pRegEmail,
      username: pRegUsername,
      provider: "credentials"
    };
    localStorage.setItem("moviebaz_user", JSON.stringify(newUser));
    setCurrentUser(newUser);
    window.dispatchEvent(new Event("moviebaz_auth_change"));
  };

  const handleProfileLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pLoginUser.trim() || !pLoginPass) {
      alert("نام کاربری و رمز عبور الزامی است.");
      return;
    }
    const simulatedUser = {
      name: pLoginUser,
      email: `${pLoginUser}@moviebaz.ir`,
      username: pLoginUser,
      provider: "credentials"
    };
    localStorage.setItem("moviebaz_user", JSON.stringify(simulatedUser));
    setCurrentUser(simulatedUser);
    window.dispatchEvent(new Event("moviebaz_auth_change"));
  };

  const handleProfileGoogleLogin = () => {
    const gUser = {
      name: "محمد محمدی",
      email: "Mohammad.176732@gmail.com",
      username: "mohammad067",
      provider: "google"
    };
    localStorage.setItem("moviebaz_user", JSON.stringify(gUser));
    setCurrentUser(gUser);
    window.dispatchEvent(new Event("moviebaz_auth_change"));
  };

  // Main Carousell spotlight item derived from active data
  const spotlightMovie = popular[0] || nowPlaying[0] || null;

  return (
    <AndroidFrame>
      <div id="app-router-wrapper" className="flex-1 flex flex-col h-full bg-[#090a10] text-[#f2f3f8] overflow-hidden">
        
        {/* Multi-Screen conditional switch panels */}
        <div id="main-content-panel" className="flex-1 overflow-y-auto pb-4">
          
          <AnimatePresence mode="wait">
            {/* 1. HOME TAB VIEW */}
            {activeTab === "home" && (
              <motion.div 
                key="home-tab"
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 15 }}
                className="flex flex-col"
              >
                {/* Branding Top App Bar */}
                <header className="px-6 py-4 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent sticky top-0 z-30">
                  <div className="flex items-center gap-1">
                    <img 
                      src="https://placehold.co/100x100/e11d48/ffffff?text=MB" 
                      alt="Logo" 
                      className="w-7 h-7 rounded-lg shadow-md shadow-rose-600/30"
                    />
                    <span className="font-extrabold text-white tracking-widest text-sm font-mono ml-1">MOVIEBAZ</span>
                  </div>
                  
                  {/* Persian subtitle marker */}
                  <span className="text-[10px] text-gray-400 font-medium px-2.5 py-1 bg-white/[0.04] border border-white/[0.05] rounded-full" dir="rtl">
                    پروژه دانشگاهی
                  </span>
                </header>

                {/* Sub category filter tabs: All, Movies, TV */}
                <div className="px-6 flex gap-2 mb-4" dir="rtl">
                  <button 
                    onClick={() => setHomeSubTab("all")}
                    className={`px-4.5 py-1.5 rounded-full text-[10.5px] font-semibold transition-all cursor-pointer ${
                      homeSubTab === "all" ? "bg-rose-600 text-white shadow-lg shadow-rose-600/20" : "bg-white/[0.04] text-gray-400 border border-white/[0.02]"
                    }`}
                  >
                    همه آثار
                  </button>
                  <button 
                    onClick={() => setHomeSubTab("movies")}
                    className={`px-4.5 py-1.5 rounded-full text-[10.5px] font-semibold transition-all cursor-pointer ${
                      homeSubTab === "movies" ? "bg-rose-600 text-white shadow-lg shadow-rose-600/20" : "bg-white/[0.04] text-gray-400 border border-white/[0.02]"
                    }`}
                  >
                    فیلم‌ها
                  </button>
                  <button 
                    onClick={() => setHomeSubTab("tv")}
                    className={`px-4.5 py-1.5 rounded-full text-[10.5px] font-semibold transition-all cursor-pointer ${
                      homeSubTab === "tv" ? "bg-rose-600 text-white shadow-lg shadow-rose-600/20" : "bg-white/[0.04] text-gray-400 border border-white/[0.02]"
                    }`}
                  >
                    سریال‌ها
                  </button>
                </div>

                {/* Big Immersive Spotlight Banner */}
                {spotlightMovie && homeSubTab === "all" && (
                  <div 
                    onClick={() => setViewMovie({ id: spotlightMovie.id, type: spotlightMovie.media_type })}
                    className="mx-6 mb-6 rounded-3xl overflow-hidden aspect-[16/10] relative shadow-2xl border border-white/[0.05] cursor-pointer group hover:scale-[1.01] transition-all"
                  >
                    <img 
                      src={spotlightMovie.backdrop || `https://image.tmdb.org/t/p/w1280${spotlightMovie.backdrop_path}`} 
                      alt={spotlightMovie.title || spotlightMovie.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-all duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                    
                    <div className="absolute bottom-5 left-5 right-5 text-right" dir="rtl">
                      <div className="flex items-center gap-1.5 self-start bg-rose-600 text-white px-2.5 py-0.5 rounded-full text-[8.5px] font-bold w-max mb-2 uppercase tracking-wide">
                        <SparklesIcon className="w-2.5 h-2.5" />
                        <span>پیشنهاد ویژه</span>
                      </div>
                      
                      <h2 className="text-lg font-black text-white leading-tight">
                        {spotlightMovie.title || spotlightMovie.name}
                      </h2>
                      
                      <div className="flex items-center gap-3 mt-1.5 text-xs justify-end">
                        <span className="text-gray-400 font-mono">{spotlightMovie.release_date || spotlightMovie.first_air_date ? (spotlightMovie.release_date || spotlightMovie.first_air_date)?.split("-")[0] : spotlightMovie.date}</span>
                        <span className="text-gray-500">•</span>
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                          <span className="text-white font-bold">{spotlightMovie.vote_average ? spotlightMovie.vote_average.toFixed(1) : spotlightMovie.rating}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Vertical lists or carousels based on sub-tabs */}
                {homeSubTab === "all" && (
                  <>
                    {/* Carousel Row 1: Now Playing (اکنون روی پرده) */}
                    <div className="mb-6">
                      <h3 className="px-6 mb-3 text-xs font-black text-white flex justify-between items-center" dir="rtl">
                        <span>اکنون روی پرده</span>
                        <span className="text-[10px] text-rose-500 font-bold opacity-80 cursor-pointer">مشاهده همه</span>
                      </h3>
                      <div className="flex gap-4 overflow-x-auto px-6 pb-2 scrollbar-none snap-x" dir="ltr">
                        {nowPlaying.slice(0, 8).map((movie) => (
                          <div 
                            key={movie.id} 
                            onClick={() => setViewMovie({ id: movie.id, type: movie.media_type })}
                            className="flex-shrink-0 w-28 scroll-snap-align-start cursor-pointer transition-all hover:scale-[1.02]"
                          >
                            <div className="relative aspect-[2/3] rounded-2xl overflow-hidden shadow-lg border border-white/[0.05]">
                              <img 
                                src={movie.poster || `https://image.tmdb.org/t/p/w500${movie.poster_path}`} 
                                alt={movie.title || movie.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute top-2 right-2 px-1.5 py-0.5 bg-black/70 backdrop-blur-md rounded-lg text-[9px] font-bold text-amber-400 flex items-center gap-0.5 font-mono">
                                <Star className="w-2.5 h-2.5 fill-current" />
                                <span>{movie.vote_average ? movie.vote_average.toFixed(1) : movie.rating}</span>
                              </div>
                            </div>
                            <h4 className="text-[10px] font-bold text-gray-200 mt-2 truncate text-right">
                              {movie.title || movie.name}
                            </h4>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Carousel Row 2: Popular Movies (محبوب‌ترین فیلم‌ها) */}
                    <div>
                      <h3 className="px-6 mb-3 text-xs font-black text-white flex justify-between items-center" dir="rtl">
                        <span>محبوب‌ترین فیلم‌ها</span>
                        <span className="text-[10px] text-rose-500 font-bold opacity-80 cursor-pointer">مشاهده همه</span>
                      </h3>
                      <div className="flex gap-4 overflow-x-auto px-6 pb-2 scrollbar-none snap-x" dir="ltr">
                        {popular.slice(1, 9).map((movie) => (
                          <div 
                            key={movie.id} 
                            onClick={() => setViewMovie({ id: movie.id, type: movie.media_type })}
                            className="flex-shrink-0 w-28 scroll-snap-align-start cursor-pointer transition-all hover:scale-[1.02]"
                          >
                            <div className="relative aspect-[2/3] rounded-2xl overflow-hidden shadow-lg border border-white/[0.05]">
                              <img 
                                src={movie.poster || `https://image.tmdb.org/t/p/w500${movie.poster_path}`} 
                                alt={movie.title || movie.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute top-2 right-2 px-1.5 py-0.5 bg-black/70 backdrop-blur-md rounded-lg text-[9px] font-bold text-amber-500 flex items-center gap-0.5 font-mono">
                                <Star className="w-2.5 h-2.5 fill-current" />
                                <span>{movie.vote_average ? movie.vote_average.toFixed(1) : movie.rating}</span>
                              </div>
                            </div>
                            <h4 className="text-[10px] font-bold text-gray-200 mt-2 truncate text-right">
                              {movie.title || movie.name}
                            </h4>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Sub Tab: Movies grid lists */}
                {homeSubTab === "movies" && (
                  <div className="px-6">
                    <h3 className="mb-4 text-xs font-black text-white text-right" dir="rtl">آرشیو فیلم‌های سینمایی</h3>
                    <div className="grid grid-cols-2 gap-4">
                      {allMovies.map((movie) => (
                        <div 
                          key={movie.id} 
                          onClick={() => setViewMovie({ id: movie.id, type: "movie" })}
                          className="cursor-pointer transition-all hover:scale-[1.01]"
                        >
                          <div className="relative aspect-[2/3] rounded-2xl overflow-hidden shadow-lg border border-white/[0.05]">
                            <img 
                              src={movie.poster || `https://image.tmdb.org/t/p/w500${movie.poster_path}`} 
                              alt={movie.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute top-2 right-2 px-1.5 py-0.5 bg-black/60 backdrop-blur-md rounded-lg text-[9px] font-bold text-amber-400 flex items-center gap-0.5 font-mono">
                              <Star className="w-2.5 h-2.5 fill-current" />
                              <span>{movie.vote_average ? movie.vote_average.toFixed(1) : movie.rating}</span>
                            </div>
                          </div>
                          <h4 className="text-[10px] font-bold text-gray-200 mt-2 truncate text-right">{movie.title}</h4>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sub Tab: Series grid lists */}
                {homeSubTab === "tv" && (
                  <div className="px-6">
                    <h3 className="mb-4 text-xs font-black text-white text-right" dir="rtl">آرشیو سریال‌های تلویزیونی</h3>
                    <div className="grid grid-cols-2 gap-4">
                      {allSeries.map((series) => (
                        <div 
                          key={series.id} 
                          onClick={() => setViewMovie({ id: series.id, type: "tv" })}
                          className="cursor-pointer transition-all hover:scale-[1.01]"
                        >
                          <div className="relative aspect-[2/3] rounded-2xl overflow-hidden shadow-lg border border-white/[0.05]">
                            <img 
                              src={series.poster || `https://image.tmdb.org/t/p/w500${series.poster_path}`} 
                              alt={series.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute top-2 right-2 px-1.5 py-0.5 bg-black/60 backdrop-blur-md rounded-lg text-[9px] font-bold text-amber-400 flex items-center gap-0.5 font-mono">
                              <Star className="w-2.5 h-2.5 fill-current" />
                              <span>{series.vote_average ? series.vote_average.toFixed(1) : series.rating}</span>
                            </div>
                          </div>
                          <h4 className="text-[10px] font-bold text-gray-200 mt-2 truncate text-right">{series.name}</h4>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* 2. EXPLORE VIEW */}
            {activeTab === "explore" && (
              <motion.div 
                key="explore-tab"
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 15 }}
                className="px-6 pt-5"
              >
                <h2 className="text-xl font-extrabold text-white mb-4 text-right" dir="rtl">جستجو در MovieBaz</h2>
                
                {/* Visual Integrated Search Field */}
                <div className="relative w-full mb-5" dir="rtl">
                  <input 
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="نام فیلم، سریال یا کلمات کلیدی..."
                    className="w-full bg-white/[0.04] border border-white/5 rounded-2xl p-3 px-11 text-xs text-right text-gray-200 outline-none focus:border-rose-600 transition-all placeholder:text-gray-500"
                  />
                  <SearchIcon className="absolute right-4 top-3.5 w-4.5 h-4.5 text-gray-500" />
                  {searchQuery && (
                    <button 
                      onClick={() => setSearchQuery("")}
                      className="absolute left-4 top-3 text-[11px] text-gray-500 hover:text-white"
                    >
                      لغو
                    </button>
                  )}
                </div>

                {searching ? (
                  <div className="flex flex-col items-center justify-center py-10 gap-2">
                    <div className="w-6 h-6 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
                    <span className="text-[11px] text-gray-500">در حال جستجو...</span>
                  </div>
                ) : searchQuery ? (
                  /* Search Results grid lists */
                  <div>
                    <h3 className="text-xs text-gray-400 mb-3 text-right" dir="rtl">نتایج یافت شده ({searchResults.length})</h3>
                    {searchResults.length === 0 ? (
                      <p className="text-xs text-gray-500 py-10 text-center">فیلم یا سریالی با این مشخصات پیدا نشد.</p>
                    ) : (
                      <div className="grid grid-cols-2 gap-4">
                        {searchResults.map((m) => (
                          <div 
                            key={m.id} 
                            onClick={() => setViewMovie({ id: m.id, type: m.media_type })}
                            className="cursor-pointer transition-all hover:scale-[1.01]"
                          >
                            <div className="relative aspect-[2/3] rounded-2xl overflow-hidden shadow-lg border border-white/[0.05]">
                              <img 
                                src={m.poster || `https://image.tmdb.org/t/p/w500${m.poster_path}`} 
                                alt={m.title || m.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <h4 className="text-[10px] font-bold text-gray-200 mt-2 truncate text-right">{m.title || m.name}</h4>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  /* Standard Categories row lists */
                  <div>
                    <h3 className="text-xs font-bold text-white mb-3 text-right" dir="rtl">ژانرهای محبوب</h3>
                    <div className="grid grid-cols-2 gap-3 mb-6" dir="rtl">
                      {genres.map((g) => (
                        <button 
                          key={g.id}
                          onClick={() => {
                            setSelectedGenre(g.id);
                            // search by genre name natively
                            setSearchQuery(g.name);
                          }}
                          className="p-3 bg-white/[0.03] hover:bg-rose-950/20 active:scale-95 border border-white/[0.04] text-center rounded-2xl text-[11px] font-bold text-gray-300 hover:text-white transition-all cursor-pointer"
                        >
                          {g.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* 3. WATCHLIST VIEW */}
            {activeTab === "watchlist" && (
              <motion.div 
                key="watchlist-tab"
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 15 }}
                className="px-6 pt-5"
              >
                <h2 className="text-xl font-extrabold text-white mb-4 text-right" dir="rtl">لیست تماشای شما</h2>

                {watchlist.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-center text-gray-500 gap-3">
                    <HeartIcon className="w-10 h-10 text-gray-600 animate-pulse" />
                    <p className="text-xs">هیچ فیلمی در لیست تماشا قرار نگرفته است.</p>
                    <button 
                      onClick={() => setActiveTab("home")}
                      className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold rounded-full mt-2 transition-all shadow-md"
                    >
                      کشف فیلم‌های جدید
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {watchlist.map((movie) => (
                      <div 
                        key={movie.id} 
                        className="bg-[#121319] border border-white/[0.04] p-3 rounded-2xl flex flex-row-reverse items-center justify-between gap-3 text-right cursor-pointer hover:bg-white/[0.02]"
                        dir="rtl"
                      >
                        {/* Poster thumbnail */}
                        <img 
                          onClick={() => setViewMovie({ id: movie.id, type: movie.media_type })}
                          src={movie.poster || `https://image.tmdb.org/t/p/w185${movie.poster_path}`} 
                          alt={movie.title || movie.name}
                          className="w-14 aspect-[2/3] object-cover rounded-xl border border-white/10 flex-shrink-0"
                        />
                        
                        {/* Film titles */}
                        <div 
                          onClick={() => setViewMovie({ id: movie.id, type: movie.media_type })}
                          className="flex-1 min-w-0"
                        >
                          <h4 className="text-xs font-bold text-white truncate leading-tight">{movie.title || movie.name}</h4>
                          <span className="text-[9px] text-gray-500 font-mono block mt-1 tracking-wider uppercase">{movie.media_type === "movie" ? "سینمایی" : "سریال تلویزیونی"}</span>
                          <span className="text-[10px] text-amber-500 font-bold block mt-1">★ {movie.vote_average ? movie.vote_average.toFixed(1) : movie.rating}</span>
                        </div>

                        {/* Quick remove button */}
                        <button 
                          onClick={() => handleToggleWatchlist(movie)}
                          className="p-2 bg-white/[0.04] hover:bg-rose-950/20 text-gray-400 hover:text-rose-500 rounded-xl transition-all border border-white/[0.03]"
                          title="حذف از لیست"
                        >
                          <X className="w-4 h-4 cursor-pointer" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* 4. AI CHAT TAB VIEW */}
            {activeTab === "ai" && (
              <motion.div 
                key="ai-tab"
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 15 }}
                className="h-full flex flex-col"
              >
                <MovieBuddy />
              </motion.div>
            )}

            {/* 5. USER PROFILE & SETTINGS VIEW */}
            {activeTab === "profile" && (
              <motion.div 
                key="profile-tab"
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 15 }}
                className="px-6 pt-5"
              >
                {currentUser ? (
                  /* User is Logged In - Show Personalized Profile Dashboard */
                  <div className="flex flex-col gap-4">
                    {/* User profile details header */}
                    <div className="flex flex-col items-center text-center gap-2.5 py-5 bg-[#12131b] border border-white/[0.05] rounded-3xl relative overflow-hidden" dir="rtl">
                      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-rose-600 to-rose-400" />
                      <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-rose-600 to-rose-400 border border-white/20 shadow-xl shadow-rose-600/15 flex items-center justify-center font-black text-white text-xl uppercase">
                        {currentUser.name ? currentUser.name.charAt(0) : "U"}
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-white">{currentUser.name}</h3>
                        <p className="text-[10px] text-gray-500 font-mono mt-0.5">{currentUser.email || `${currentUser.username}@moviebaz.ir`}</p>
                      </div>

                      <button 
                        onClick={() => {
                          localStorage.removeItem("moviebaz_user");
                          setCurrentUser(null);
                          window.dispatchEvent(new Event("moviebaz_auth_change"));
                        }}
                        className="mt-2.5 px-4 py-1.5 bg-white/5 hover:bg-rose-600 hover:text-white text-gray-400 text-[10px] font-bold rounded-lg transition-all"
                      >
                        خروج از حساب کاربری
                      </button>
                    </div>

                    {/* Simple account status status */}
                    <div className="p-4 bg-emerald-950/20 border border-emerald-500/20 rounded-2xl text-right flex items-center justify-between" dir="rtl">
                      <div className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span className="text-xs text-emerald-400 font-bold">اتصال ایمن برقرار است</span>
                      </div>
                      <span className="text-[10px] text-gray-500 font-mono">حساب مووی‌باز فعال</span>
                    </div>
                  </div>
                ) : (
                  /* User is Logged Out - Show Auth Block with Register and Login Option */
                  <div className="flex flex-col gap-4 text-right" dir="rtl">
                    <div className="text-center py-2 flex flex-col items-center gap-1.5">
                      <Lock className="w-10 h-10 text-rose-500 bg-rose-500/10 p-2.5 rounded-full mb-1" />
                      <h3 className="text-sm font-black text-white">اتصال به شبکه ایمن مووی‌باز</h3>
                      <p className="text-[10px] text-gray-400 leading-relaxed max-w-xs">
                        برای شخصی‌سازی و دریافت نامه‌ها، نقدها و باز کردن قفل پخش آنلاین اثر، ابتدا ثبت نام کنید یا وارد حساب کاربری خود شوید.
                      </p>
                    </div>

                    {/* Mode selector */}
                    <div className="flex bg-white/5 p-1 rounded-xl">
                      <button 
                        onClick={() => setProfileAuthMode("register")}
                        className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all ${
                          profileAuthMode === "register" ? "bg-rose-600 text-white shadow" : "text-gray-400 hover:text-white"
                        }`}
                      >
                        ثبت‌نام جدید
                      </button>
                      <button 
                        onClick={() => setProfileAuthMode("login")}
                        className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all ${
                          profileAuthMode === "login" ? "bg-rose-600 text-white shadow" : "text-gray-400 hover:text-white"
                        }`}
                      >
                        ورود سریع
                      </button>
                    </div>

                    {profileAuthMode === "register" ? (
                      /* Register Sub-form */
                      <form onSubmit={handleProfileRegister} className="flex flex-col gap-3 mt-1.5">
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] text-gray-400 font-bold">نام و نام خانوادگی:</label>
                          <input 
                            type="text" 
                            required
                            value={pRegName}
                            onChange={(e) => setPRegName(e.target.value)}
                            placeholder="مثلا: محمد کریمی" 
                            className="text-xs bg-black/60 border border-white/10 p-3 rounded-xl text-white outline-none focus:border-rose-500"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="flex flex-col gap-1">
                            <label className="text-[10px] text-gray-400 font-bold">نام کاربری:</label>
                            <input 
                              type="text" 
                              required
                              value={pRegUsername}
                              onChange={(e) => setPRegUsername(e.target.value)}
                              placeholder="m_karimi" 
                              className="text-xs bg-black/60 border border-white/10 p-3 rounded-xl text-white outline-none focus:border-rose-500 font-sans"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-[10px] text-gray-400 font-bold">ایمیل مستقل:</label>
                            <input 
                              type="email" 
                              required
                              value={pRegEmail}
                              onChange={(e) => setPRegEmail(e.target.value)}
                              placeholder="m@gmail.com" 
                              className="text-xs bg-black/60 border border-white/10 p-3 rounded-xl text-white outline-none focus:border-rose-500 font-sans"
                            />
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] text-gray-400 font-bold">رمز عبور حساب مستقل:</label>
                          <input 
                            type="password" 
                            required
                            value={pRegPass}
                            onChange={(e) => setPRegPass(e.target.value)}
                            placeholder="••••••••" 
                            className="text-xs bg-black/60 border border-white/10 p-3 rounded-xl text-white outline-none focus:border-rose-500 font-sans"
                          />
                        </div>

                        <button 
                          type="submit"
                          className="w-full mt-2 py-3 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all shadow flex items-center justify-center gap-1"
                        >
                          <UserPlus className="w-4 h-4" />
                          <span>ثبت‌نام مستقل و ورود سریع</span>
                        </button>
                      </form>
                    ) : (
                      /* Login Sub-form */
                      <form onSubmit={handleProfileLogin} className="flex flex-col gap-3 mt-1.5">
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] text-gray-400 font-bold">نام کاربری مستقل:</label>
                          <input 
                            type="text" 
                            required
                            value={pLoginUser}
                            onChange={(e) => setPLoginUser(e.target.value)}
                            placeholder="نام کاربری مستقل انتخابی خود را بنویسید" 
                            className="text-xs bg-black/60 border border-white/10 p-3 rounded-xl text-white outline-none focus:border-rose-500 font-sans"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] text-gray-400 font-bold">رمز عبور حساب:</label>
                          <input 
                            type="password" 
                            required
                            value={pLoginPass}
                            onChange={(e) => setPLoginPass(e.target.value)}
                            placeholder="••••••••" 
                            className="text-xs bg-black/60 border border-white/10 p-3 rounded-xl text-white outline-none focus:border-rose-500 font-sans"
                          />
                        </div>

                        <button 
                          type="submit"
                          className="w-full mt-2 py-3 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all shadow flex items-center justify-center gap-1"
                        >
                          <LogIn className="w-4 h-4" />
                          <span>ورود به حساب مستقل</span>
                        </button>
                      </form>
                    )}

                    {/* Quick simulated google flow */}
                    <div className="flex items-center gap-2 my-2">
                      <div className="flex-1 h-px bg-white/10" />
                      <span className="text-[8px] text-gray-500 font-bold">یا</span>
                      <div className="flex-1 h-px bg-white/10" />
                    </div>

                    <button 
                      onClick={handleProfileGoogleLogin}
                      className="w-full py-2.5 bg-white hover:bg-gray-100 text-gray-900 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all border border-gray-100"
                    >
                      <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <path fill="#EA4335" d="M12.24 10.285V14.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.579-7.859-8s3.53-8 7.859-8c2.46 0 4.105 1.025 5.047 1.926l3.258-3.133C18.423 1.921 15.559 1 12.24 1c-6.076 0-11 4.924-11 11s4.924 11 11 11c6.345 0 10.555-4.453 10.555-10.741 0-.726-.077-1.281-.174-1.97H12.24z"/>
                      </svg>
                      <span>ورود امن و سریع با گوگل</span>
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Dynamic Nav Bottom Bar (Physical smartphone style bottom tab trigger) */}
        <nav 
          id="android-bottom-navbar" 
          className="h-16 bg-[#0f1016] border-t border-white/[0.04] grid grid-cols-5 items-center px-2 shrink-0 z-40 select-none"
        >
          {/* PROFILE */}
          <button 
            onClick={() => setActiveTab("profile")}
            className={`flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              activeTab === "profile" ? "text-rose-500 scale-105" : "text-gray-500 hover:text-gray-300"
            }`}
          >
            <UserIcon className="w-4.5 h-4.5" />
            <span className="text-[9px] font-semibold leading-none">پروفایل</span>
          </button>

          {/* AI CHAT */}
          <button 
            onClick={() => setActiveTab("ai")}
            className={`flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              activeTab === "ai" ? "text-rose-500 scale-105" : "text-gray-500 hover:text-gray-300"
            }`}
          >
            <SparklesIcon className="w-4.5 h-4.5 animate-pulse" />
            <span className="text-[9px] font-semibold leading-none">یاور هوش</span>
          </button>

          {/* WATCHLIST */}
          <button 
            onClick={() => setActiveTab("watchlist")}
            className={`flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              activeTab === "watchlist" ? "text-rose-500 scale-105" : "text-gray-500 hover:text-gray-300"
            }`}
          >
            <div className="relative">
              <HeartIcon className="w-4.5 h-4.5" />
              {watchlist.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-600 text-white font-mono text-[8px] leading-none w-3.5 h-3.5 rounded-full flex items-center justify-center shadow-md">
                  {watchlist.length}
                </span>
              )}
            </div>
            <span className="text-[9px] font-semibold leading-none">علاقه‌مندی</span>
          </button>

          {/* EXPLORE */}
          <button 
            onClick={() => setActiveTab("explore")}
            className={`flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              activeTab === "explore" ? "text-rose-500 scale-105" : "text-gray-500 hover:text-gray-300"
            }`}
          >
            <SearchIcon className="w-4.5 h-4.5" />
            <span className="text-[9px] font-semibold leading-none">جستجو</span>
          </button>

          {/* HOME */}
          <button 
            onClick={() => setActiveTab("home")}
            className={`flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              activeTab === "home" ? "text-rose-500 scale-105" : "text-gray-500 hover:text-gray-300"
            }`}
          >
            <HomeIcon className="w-4.5 h-4.5" />
            <span className="text-[9px] font-semibold leading-none">خانه</span>
          </button>
        </nav>

        {/* Sliding Bottom Details Sheet Modal panel */}
        <AnimatePresence>
          {viewMovie && (
            <MovieDetailsSheet 
              movieId={viewMovie.id}
              mediaType={viewMovie.type}
              onClose={() => setViewMovie(null)}
              onToggleWatchlist={handleToggleWatchlist}
              isInWatchlist={watchlist.some((m) => m.id === viewMovie.id)}
            />
          )}
        </AnimatePresence>
      </div>
    </AndroidFrame>
  );
}
