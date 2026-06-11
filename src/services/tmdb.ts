import { Movie, CastMember } from "../types";
import { mockMovies } from "../data/mockMovies";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";

// Helper to get active TMDB key if saved in environment or from default key
export function getTMDBKey(): string | null {
  const envKey = (import.meta as any).env?.VITE_TMDB_API_KEY;
  if (envKey && envKey.trim().length > 5) return envKey;
  // Permanent default key provided by user in agent instructions
  return "a3d44b2acb39d1b4f30324868c024972";
}

// Convert TMDB record to standardized state
function normalizeTMDBItem(item: any, forceType?: "movie" | "tv"): Movie {
  const isMovie = forceType === "movie" || item.title !== undefined || item.media_type === "movie";
  const title = isMovie ? (item.title || item.original_title) : (item.name || item.original_name || "Unknown title");
  
  return {
    id: item.id,
    title: isMovie ? title : "",
    name: !isMovie ? title : undefined,
    original_title: item.original_title || item.original_name,
    overview: item.overview || "No synopsis available.",
    overview_fa: item.overview_fa || undefined,
    poster_path: item.poster_path,
    backdrop_path: item.backdrop_path,
    release_date: item.release_date,
    first_air_date: item.first_air_date,
    vote_average: item.vote_average || 0,
    vote_count: item.vote_count || 0,
    popularity: item.popularity || 0,
    media_type: isMovie ? "movie" : "tv",
    runtime: item.runtime || 120,
    tagline: item.tagline || "",
    poster: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=500",
    backdrop: item.backdrop_path ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}` : "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1200",
    date: item.release_date || item.first_air_date || "N/A"
  };
}

export async function getTrendingMovies(timeWindow: "day" | "week" = "week"): Promise<Movie[]> {
  const apiKey = getTMDBKey();
  if (!apiKey) {
    // Return mock trends
    return mockMovies.map(m => normalizeTMDBItem(m));
  }

  try {
    const res = await fetch(`${TMDB_BASE_URL}/trending/all/${timeWindow}?api_key=${apiKey}&language=en-US`);
    if (!res.ok) throw new Error("TMDB HTTP error");
    const data = await res.json();
    return (data.results || [])
      .filter((item: any) => item.media_type === "movie" || item.media_type === "tv")
      .map((item: any) => normalizeTMDBItem(item));
  } catch (err) {
    console.warn("Falling back to local data due to trend retrieval error:", err);
    return mockMovies;
  }
}

export async function getPopularMovies(): Promise<Movie[]> {
  const apiKey = getTMDBKey();
  if (!apiKey) {
    return mockMovies.filter(m => m.media_type === "movie");
  }

  try {
    const res = await fetch(`${TMDB_BASE_URL}/movie/popular?api_key=${apiKey}&language=en-US&page=1`);
    if (!res.ok) throw new Error("TMDB HTTP error");
    const data = await res.json();
    return (data.results || []).map((item: any) => normalizeTMDBItem(item, "movie"));
  } catch (err) {
    return mockMovies.filter(m => m.media_type === "movie");
  }
}

export async function getNowPlayingMovies(): Promise<Movie[]> {
  const apiKey = getTMDBKey();
  if (!apiKey) {
    return mockMovies;
  }

  try {
    const [movRes, tvRes] = await Promise.all([
      fetch(`${TMDB_BASE_URL}/movie/now_playing?api_key=${apiKey}&language=en-US`),
      fetch(`${TMDB_BASE_URL}/tv/on_the_air?api_key=${apiKey}&language=en-US`)
    ]);

    const movies = movRes.ok ? (await movRes.json()).results || [] : [];
    const tvs = tvRes.ok ? (await tvRes.json()).results || [] : [];
    
    const normalizedMovies = movies.map((item: any) => normalizeTMDBItem(item, "movie"));
    const normalizedTvs = tvs.map((item: any) => normalizeTMDBItem(item, "tv"));

    return [...normalizedMovies, ...normalizedTvs].sort((a, b) => b.popularity - a.popularity);
  } catch (err) {
    return mockMovies;
  }
}

export async function getMoviesGrid(page = 1, genreId?: number): Promise<Movie[]> {
  const apiKey = getTMDBKey();
  if (!apiKey) {
    let list = mockMovies.filter(m => m.media_type === "movie");
    if (genreId) {
      list = list.filter(m => m.genres?.some(g => g.id === genreId) || m.genre_ids?.includes(genreId));
    }
    return list;
  }

  try {
    let url = `${TMDB_BASE_URL}/discover/movie?api_key=${apiKey}&language=en-US&sort_by=popularity.desc&page=${page}`;
    if (genreId) {
      url += `&with_genres=${genreId}`;
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error("TMDB Error");
    const data = await res.json();
    return (data.results || []).map((item: any) => normalizeTMDBItem(item, "movie"));
  } catch (err) {
    return mockMovies.filter(m => m.media_type === "movie");
  }
}

export async function getTvGrid(page = 1, genreId?: number): Promise<Movie[]> {
  const apiKey = getTMDBKey();
  if (!apiKey) {
    let list = mockMovies.filter(m => m.media_type === "tv");
    if (genreId) {
      list = list.filter(m => m.genres?.some(g => g.id === genreId) || m.genre_ids?.includes(genreId));
    }
    return list;
  }

  try {
    let url = `${TMDB_BASE_URL}/discover/tv?api_key=${apiKey}&language=en-US&sort_by=popularity.desc&page=${page}`;
    if (genreId) {
      url += `&with_genres=${genreId}`;
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error("TMDB Error");
    const data = await res.json();
    return (data.results || []).map((item: any) => normalizeTMDBItem(item, "tv"));
  } catch (err) {
    return mockMovies.filter(m => m.media_type === "tv");
  }
}

export async function searchMovies(query: string): Promise<Movie[]> {
  if (!query || query.trim() === "") return [];
  const apiKey = getTMDBKey();
  if (!apiKey) {
    const q = query.toLowerCase().trim();
    return mockMovies.filter(
      m => 
        (m.title && m.title.toLowerCase().includes(q)) ||
        (m.name && m.name.toLowerCase().includes(q)) ||
        m.overview.toLowerCase().includes(q) ||
        (m.overview_fa && m.overview_fa.toLowerCase().includes(q))
    ).map(m => normalizeTMDBItem(m));
  }

  try {
    const res = await fetch(`${TMDB_BASE_URL}/search/multi?api_key=${apiKey}&query=${encodeURIComponent(query)}&language=en-US&page=1`);
    if (!res.ok) throw new Error();
    const data = await res.json();
    return (data.results || [])
      .filter((m: any) => m.media_type === "movie" || m.media_type === "tv")
      .map((m: any) => normalizeTMDBItem(m));
  } catch (err) {
    const q = query.toLowerCase().trim();
    return mockMovies.filter(
      m => 
        (m.title && m.title.toLowerCase().includes(q)) ||
        (m.name && m.name.toLowerCase().includes(q))
    ).map(m => normalizeTMDBItem(m));
  }
}

export async function getMovieDetails(type: "movie" | "tv", id: number): Promise<Movie> {
  const apiKey = getTMDBKey();
  if (!apiKey) {
    const found = mockMovies.find(m => m.id === id && m.media_type === type);
    if (found) return found;
    // fallback empty state
    return {
      id,
      title: type === "movie" ? "Fallback Title" : "",
      name: type === "tv" ? "Fallback Series" : undefined,
      overview: "No further overview is available in offline mode without TMDB developer key integration.",
      poster_path: null,
      backdrop_path: null,
      vote_average: 7.0,
      vote_count: 100,
      popularity: 50,
      media_type: type
    };
  }

  try {
    const res = await fetch(`${TMDB_BASE_URL}/${type}/${id}?api_key=${apiKey}&language=en-US&append_to_response=credits,videos,similar`);
    if (!res.ok) throw new Error("Status failed from TMDB detail api");
    const json = await res.json();
    
    const standard = normalizeTMDBItem(json, type);
    
    // Process cast
    if (json.credits && json.credits.cast) {
      standard.cast = json.credits.cast.slice(0, 10).map((actor: any) => ({
        id: actor.id,
        name: actor.name,
        character: actor.character,
        profile_path: actor.profile_path ? `https://image.tmdb.org/t/p/w185${actor.profile_path}` : null
      }));
    }

    // Process trailer
    if (json.videos && json.videos.results) {
      const trailer = json.videos.results.find((v: any) => v.type === "Trailer" && v.site === "YouTube");
      if (trailer) {
        standard.trailer_url = `https://www.youtube.com/watch?v=${trailer.key}`;
      }
    }

    // Process similar
    if (json.similar && json.similar.results) {
      standard.similar = json.similar.results.slice(0, 6).map((item: any) => normalizeTMDBItem(item, type));
    }

    if (type === "tv") {
      standard.seasons = json.seasons || [];
      standard.number_of_seasons = json.number_of_seasons || 1;
      standard.number_of_episodes = json.number_of_episodes || 1;
    }

    return standard;
  } catch (err) {
    const found = mockMovies.find(m => m.id === id && m.media_type === type);
    if (found) return found;
    throw err;
  }
}

export async function getTvSeasonDetails(tvId: number, seasonNumber: number): Promise<any> {
  const apiKey = getTMDBKey();
  if (!apiKey) return null;
  try {
    const res = await fetch(`${TMDB_BASE_URL}/tv/${tvId}/season/${seasonNumber}?api_key=${apiKey}&language=fa-IR`);
    if (!res.ok) {
      // Try English fallback
      const fallback = await fetch(`${TMDB_BASE_URL}/tv/${tvId}/season/${seasonNumber}?api_key=${apiKey}&language=en-US`);
      if (fallback.ok) return await fallback.json();
      return null;
    }
    return await res.json();
  } catch (err) {
    console.warn("Failed to load season details:", err);
    return null;
  }
}
