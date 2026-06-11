export interface CastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  content: string;
  created_at: string;
}

export interface Movie {
  id: number;
  title: string;
  original_title?: string;
  name?: string; // for TV shows
  overview: string;
  overview_fa?: string; // Persian synopsis option
  poster_path: string | null;
  backdrop_path: string | null;
  release_date?: string;
  first_air_date?: string; // for TV shows
  vote_average: number;
  vote_count: number;
  popularity: number;
  genres?: { id: number; name: string }[];
  genre_ids?: number[];
  runtime?: number;
  media_type: "movie" | "tv";
  slug?: string;
  rating?: string;
  poster?: string;
  backdrop?: string;
  date?: string;
  tagline?: string;
  trailer_url?: string;
  cast?: CastMember[];
  similar?: Movie[];
  seasons?: {
    id: number;
    name: string;
    overview: string;
    poster_path: string | null;
    season_number: number;
    episode_count: number;
  }[];
  number_of_seasons?: number;
  number_of_episodes?: number;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: Date;
  suggestedMovies?: Movie[];
}
