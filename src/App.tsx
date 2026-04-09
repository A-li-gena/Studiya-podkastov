import { FormEvent, SVGProps, useEffect, useMemo, useRef, useState } from "react";

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").trim().replace(/\/$/, "");
const IS_DEMO_MODE = API_BASE.length === 0;
const ACCENT = "#FF5C3C";

type AuthMode = "login" | "register";
type ActiveSection = "favorites" | "tracks";
type RepeatMode = "off" | "all" | "one";

interface ApiTrack {
  id: string;
  title?: string;
  artist?: string;
  album?: string;
  duration?: number | string;
  audioUrl?: string;
  fileUrl?: string;
  url?: string;
  coverUrl?: string;
  image?: string;
  thumbnail?: string;
  createdAt?: string;
  addedAt?: string;
  dateAdded?: string;
}

interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSeconds: number;
  coverUrl: string;
  audioUrl: string;
  addedLabel: string;
}

const demoAudio = [
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3",
  "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3",
];

const demoCover = [
  "https://i.ibb.co/wNKzWyrn/Rectangle-10-1.png",
  "https://i.ibb.co/wF1kKGtC/Rectangle-10-2.png",
  "https://i.ibb.co/qY9YvGR5/image-1.png",
  "https://i.ibb.co/3YjYLgKn/Rectangle-10-3.png",
  "https://i.ibb.co/qY9YvGR5/image-1.png",
  "https://i.ibb.co/RkzvndbK/Rectangle-10-4.png",
  "https://i.ibb.co/ns9sqG6L/Rectangle-10-5.png",
  "https://i.ibb.co/v4MBGW88/Rectangle-10-6.png",
];

const fallbackTracks: Track[] = [
  { id: "1", title: "In Bloom", artist: "Nirvana", album: "Nirvana", durationSeconds: 335, coverUrl: demoCover[0], audioUrl: demoAudio[0], addedLabel: "6 дней назад" },
  { id: "2", title: "Gangsta's Paradise", artist: "Coolio, L.V.", album: "Gangsta's Paradise", durationSeconds: 335, coverUrl: demoCover[1], audioUrl: demoAudio[1], addedLabel: "7 дней назад" },
  { id: "3", title: "Разговоры о животных", artist: "Подкаст-студия Константина Петрова", album: "-", durationSeconds: 335, coverUrl: demoCover[2], audioUrl: demoAudio[2], addedLabel: "7 дней назад" },
  { id: "4", title: "Animal I Have Become", artist: "Three Days Grace", album: "One-X", durationSeconds: 335, coverUrl: demoCover[3], audioUrl: demoAudio[3], addedLabel: "7 дней назад" },
  { id: "5", title: "Comic news", artist: "Команда КВП Плохие новости", album: "-", durationSeconds: 335, coverUrl: demoCover[4], audioUrl: demoAudio[4], addedLabel: "8 дней назад" },
  { id: "6", title: "To The Skies From A Hillside", artist: "Maybeshewill", album: "To The Skies From A Hillside", durationSeconds: 335, coverUrl: demoCover[5], audioUrl: demoAudio[5], addedLabel: "9 дней назад" },
  { id: "7", title: "Co-Conspirators", artist: "Maybeshewill", album: "Sing The Word Hope In Four-Part Harmony", durationSeconds: 335, coverUrl: demoCover[6], audioUrl: demoAudio[6], addedLabel: "9 дней назад" },
  { id: "8", title: "Surrounded By Spies", artist: "Placebo", album: "Surrounded By Spies", durationSeconds: 335, coverUrl: demoCover[7], audioUrl: demoAudio[7], addedLabel: "10 дней назад" },
];

function formatTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return "0:00";
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function parseDuration(value: number | string | undefined): number {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.includes(":")) {
    const [minutes, seconds] = value.split(":").map((part) => Number(part));
    if (Number.isFinite(minutes) && Number.isFinite(seconds)) {
      return minutes * 60 + seconds;
    }
  }
  if (typeof value === "string") {
    const seconds = Number(value);
    if (Number.isFinite(seconds)) return seconds;
  }
  return 335;
}

function toAddedLabel(rawDate: string | undefined, index: number): string {
  if (!rawDate) return `${6 + index} дней назад`;
  const date = new Date(rawDate);
  if (Number.isNaN(date.getTime())) return `${6 + index} дней назад`;
  const diff = Math.max(1, Math.round((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24)));
  return `${diff} дней назад`;
}

function normalizeTrack(track: ApiTrack, index: number): Track {
  return {
    id: String(track.id),
    title: track.title ?? `Трек ${index + 1}`,
    artist: track.artist ?? "Неизвестный исполнитель",
    album: track.album ?? "-",
    durationSeconds: parseDuration(track.duration),
    coverUrl: track.coverUrl ?? track.image ?? track.thumbnail ?? demoCover[index % demoCover.length],
    audioUrl: track.audioUrl ?? track.fileUrl ?? track.url ?? demoAudio[index % demoAudio.length],
    addedLabel: toAddedLabel(track.createdAt ?? track.addedAt ?? track.dateAdded, index),
  };
}

function IconNote(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
      <path d="M9 18.5a2.5 2.5 0 1 1-5 0c0-1.38 1.12-2.5 2.5-2.5.83 0 1.56.4 2.02 1.02V5l12-2v12.5a2.5 2.5 0 1 1-2-2.44V7.2L9 8.8v9.7Z" />
    </svg>
  );
}

function IconSearch(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function IconHeart({ filled, ...props }: SVGProps<SVGSVGElement> & { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" {...props}>
      <path d="M12 20.8C4.2 15.3 2 12.4 2 8.9A4.9 4.9 0 0 1 6.9 4 5.1 5.1 0 0 1 12 6.9 5.1 5.1 0 0 1 17.1 4 4.9 4.9 0 0 1 22 8.9c0 3.5-2.2 6.4-10 11.9Z" />
    </svg>
  );
}

function IconDots(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <circle cx="5" cy="12" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="19" cy="12" r="1.8" />
    </svg>
  );
}

function IconPrevious(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M7 5h2v14H7zM10 12l9 7V5z" />
    </svg>
  );
}

function IconNext(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M15 5h2v14h-2zM14 12 5 5v14z" />
    </svg>
  );
}

function IconPlay(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="m8 5 11 7-11 7z" />
    </svg>
  );
}

function IconPause(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
    </svg>
  );
}

function IconShuffle(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
      <path d="M16 4h4v4" />
      <path d="m20 4-5.4 5.4" />
      <path d="M4 7h3a5 5 0 0 1 3.5 1.5l9.5 9.5" />
      <path d="M16 20h4v-4" />
      <path d="m20 20-5.4-5.4" />
      <path d="M4 17h3a5 5 0 0 0 3.5-1.5l1.7-1.7" />
    </svg>
  );
}

function IconRepeat(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
      <path d="M3 12a4 4 0 0 1 4-4h11" />
      <path d="m15 4 3 4-3 4" />
      <path d="M21 12a4 4 0 0 1-4 4H6" />
      <path d="m9 20-3-4 3-4" />
    </svg>
  );
}

function IconVolume(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
      <path d="M4 10h4l5-4v12l-5-4H4z" />
      <path d="M17 9a4 4 0 0 1 0 6" />
      <path d="M19.5 6.5a7.5 7.5 0 0 1 0 11" />
    </svg>
  );
}

function IconQueue(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h10" />
      <circle cx="18" cy="18" r="2" />
    </svg>
  );
}

export default function App() {
  const [token, setToken] = useState<string>(() => localStorage.getItem("vibecast_token") ?? (IS_DEMO_MODE ? "demo-token" : ""));
  const [username, setUsername] = useState<string>(() => localStorage.getItem("vibecast_username") ?? (IS_DEMO_MODE ? "username" : "username"));
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [authName, setAuthName] = useState<string>("");
  const [authPassword, setAuthPassword] = useState<string>("");
  const [authError, setAuthError] = useState<string>("");
  const [authLoading, setAuthLoading] = useState<boolean>(false);

  const [tracks, setTracks] = useState<Track[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [section, setSection] = useState<ActiveSection>("tracks");
  const [search, setSearch] = useState<string>("");
  const [loadingTracks, setLoadingTracks] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string>("");

  const [currentTrackId, setCurrentTrackId] = useState<string>("");
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [shuffle, setShuffle] = useState<boolean>(false);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [volume, setVolume] = useState<number>(0.8);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const currentTrack = useMemo(() => tracks.find((track) => track.id === currentTrackId) ?? null, [currentTrackId, tracks]);

  const visibleTracks = useMemo(() => {
    const loweredSearch = search.trim().toLowerCase();
    return tracks.filter((track) => {
      if (section === "favorites" && !favoriteIds.has(track.id)) return false;
      if (!loweredSearch) return true;
      return [track.title, track.artist, track.album].some((item) => item.toLowerCase().includes(loweredSearch));
    });
  }, [favoriteIds, search, section, tracks]);

  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    if (IS_DEMO_MODE) {
      throw new Error("API отключено: укажите VITE_API_BASE_URL в .env");
    }

    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
    });
    const payload = (await response.json().catch(() => ({}))) as { message?: string } & T;
    if (!response.ok) {
      throw new Error(payload.message ?? "Ошибка запроса");
    }
    return payload;
  }

  async function loadMusicData() {
    if (!token) return;

    if (IS_DEMO_MODE) {
      setDataError("");
      setTracks(fallbackTracks);
      setFavoriteIds(new Set(["1", "2", "3", "4", "5", "6", "7", "8"]));
      if (!currentTrackId) {
        setCurrentTrackId(fallbackTracks[0].id);
      }
      return;
    }

    setLoadingTracks(true);
    setDataError("");
    try {
      const [apiTracks, favorites] = await Promise.all([
        request<ApiTrack[]>("/tracks", { method: "GET" }),
        request<Array<{ id?: string; trackId?: string }>>("/favorites", { method: "GET" }),
      ]);

      const preparedTracks = (apiTracks.length ? apiTracks : fallbackTracks).map((track, index) => {
        if ("durationSeconds" in track) return track as Track;
        return normalizeTrack(track as ApiTrack, index);
      });
      setTracks(preparedTracks);
      setFavoriteIds(new Set(favorites.map((item) => String(item.trackId ?? item.id ?? "")).filter(Boolean)));
      if (!currentTrackId && preparedTracks[0]) {
        setCurrentTrackId(preparedTracks[0].id);
      }
    } catch (error) {
      setTracks(fallbackTracks);
      setFavoriteIds(new Set(["1", "2", "3", "4", "5", "6", "7", "8"]));
      if (!currentTrackId) {
        setCurrentTrackId(fallbackTracks[0].id);
      }
      const message = error instanceof Error ? error.message : "Не удалось загрузить композиции";
      const safeMessage = /Failed to fetch/i.test(message)
        ? "Сервер недоступен. Показаны демонстрационные данные."
        : `${message}. Показаны демонстрационные данные.`;
      setDataError(safeMessage);
    } finally {
      setLoadingTracks(false);
    }
  }

  useEffect(() => {
    void loadMusicData();
  }, [token]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    audio.src = currentTrack.audioUrl;
    audio.load();
    setCurrentTime(0);
    setDuration(currentTrack.durationSeconds);
    if (isPlaying) {
      void audio.play().catch(() => setIsPlaying(false));
    }
  }, [currentTrack]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      void audio.play().catch(() => setIsPlaying(false));
      return;
    }
    audio.pause();
  }, [isPlaying]);

  function findCurrentIndex(): number {
    return tracks.findIndex((track) => track.id === currentTrackId);
  }

  function goToNeighbor(direction: "next" | "prev") {
    if (!tracks.length) return;
    if (shuffle && direction === "next") {
      const randomIndex = Math.floor(Math.random() * tracks.length);
      setCurrentTrackId(tracks[randomIndex].id);
      return;
    }
    const currentIndex = findCurrentIndex();
    const safeIndex = currentIndex === -1 ? 0 : currentIndex;
    const delta = direction === "next" ? 1 : -1;
    const nextIndex = (safeIndex + delta + tracks.length) % tracks.length;
    setCurrentTrackId(tracks[nextIndex].id);
  }

  function onTrackEnd() {
    if (repeat === "one") {
      const audio = audioRef.current;
      if (!audio) return;
      audio.currentTime = 0;
      void audio.play();
      return;
    }
    if (repeat === "all" || shuffle || findCurrentIndex() < tracks.length - 1) {
      goToNeighbor("next");
      setIsPlaying(true);
      return;
    }
    setIsPlaying(false);
  }

  async function handleToggleFavorite(trackId: string) {
    const alreadyFavorite = favoriteIds.has(trackId);
    const nextFavorites = new Set(favoriteIds);
    if (alreadyFavorite) {
      nextFavorites.delete(trackId);
    } else {
      nextFavorites.add(trackId);
    }
    setFavoriteIds(nextFavorites);

    if (IS_DEMO_MODE) {
      return;
    }

    try {
      await request<{ message: string }>("/favorites", {
        method: alreadyFavorite ? "DELETE" : "POST",
        body: JSON.stringify({ trackId }),
      });
    } catch {
      setFavoriteIds(favoriteIds);
    }
  }

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError("");

    if (IS_DEMO_MODE) {
      const nextUsername = authName.trim() || "username";
      localStorage.setItem("vibecast_token", "demo-token");
      localStorage.setItem("vibecast_username", nextUsername);
      setToken("demo-token");
      setUsername(nextUsername);
      setAuthName("");
      setAuthPassword("");
      return;
    }

    setAuthLoading(true);
    try {
      if (authMode === "register") {
        await request<{ message: string }>("/register", {
          method: "POST",
          body: JSON.stringify({ username: authName, password: authPassword }),
        });
        setAuthMode("login");
        setAuthError("Регистрация успешна. Теперь войдите в аккаунт.");
        return;
      }

      const response = await request<{ token: string }>("/login", {
        method: "POST",
        body: JSON.stringify({ username: authName, password: authPassword }),
      });

      localStorage.setItem("vibecast_token", response.token);
      localStorage.setItem("vibecast_username", authName);
      setToken(response.token);
      setUsername(authName);
      setAuthName("");
      setAuthPassword("");
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Ошибка авторизации");
    } finally {
      setAuthLoading(false);
    }
  }

  function togglePlay() {
    if (!currentTrack && tracks[0]) {
      setCurrentTrackId(tracks[0].id);
      setIsPlaying(true);
      return;
    }
    setIsPlaying((prev) => !prev);
  }

  function logout() {
    localStorage.removeItem("vibecast_token");
    localStorage.removeItem("vibecast_username");
    setToken("");
    setTracks([]);
    setFavoriteIds(new Set());
    setCurrentTrackId("");
    setIsPlaying(false);
  }

  if (!token) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F4F4F4] p-6 text-[#15233F]">
        <section className="w-full max-w-md rounded-3xl border border-[#E7E7E7] bg-white p-8">
          <div className="mb-8 flex items-center gap-3 text-2xl font-bold">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#FFE7E1] text-[#FF5C3C]">~</span>
            <h1>VibeCast Studio</h1>
          </div>

          {IS_DEMO_MODE ? <p className="mb-5 text-sm text-[#6E7580]">Демо-режим без API. Введите любой логин и пароль.</p> : null}

          <div className="mb-5 flex gap-2 text-sm">
            <button
              type="button"
              className={`rounded-full px-4 py-2 transition ${authMode === "login" ? "bg-[#FF5C3C] text-white" : "bg-[#F2F2F2] text-[#556070]"}`}
              onClick={() => setAuthMode("login")}
            >
              Вход
            </button>
            <button
              type="button"
              className={`rounded-full px-4 py-2 transition ${authMode === "register" ? "bg-[#FF5C3C] text-white" : "bg-[#F2F2F2] text-[#556070]"}`}
              onClick={() => setAuthMode("register")}
            >
              Регистрация
            </button>
          </div>

          <form className="space-y-4" onSubmit={handleAuthSubmit}>
            <label className="block space-y-2">
              <span className="text-sm text-[#6E7580]">Логин</span>
              <input
                className="w-full rounded-2xl border border-[#E5E8ED] px-4 py-3 outline-none transition focus:border-[#FF5C3C]"
                value={authName}
                onChange={(event) => setAuthName(event.target.value)}
                required
              />
            </label>
            <label className="block space-y-2">
              <span className="text-sm text-[#6E7580]">Пароль</span>
              <input
                className="w-full rounded-2xl border border-[#E5E8ED] px-4 py-3 outline-none transition focus:border-[#FF5C3C]"
                value={authPassword}
                onChange={(event) => setAuthPassword(event.target.value)}
                type="password"
                required
              />
            </label>

            {authError ? <p className="text-sm text-[#FF5C3C]">{authError}</p> : null}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-2xl bg-[#FF5C3C] px-4 py-3 font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {authLoading ? "Подождите..." : authMode === "login" ? "Войти" : "Создать аккаунт"}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white text-[#1E2E4A]">
      <div className="flex min-h-screen flex-col pb-32">
        {/* Header */}
        <header className="border-b border-[#EDEDED] bg-white px-9 py-4">
          <div className="mx-auto flex max-w-full items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FFE6DE] text-lg font-bold text-[#FF5C3C]">~</span>
              <p className="text-lg font-black lowercase leading-none">vibecast studio</p>
            </div>

            <label className="flex w-full max-w-[500px] items-center gap-3 rounded-full border border-[#EBEBEB] bg-[#F8F8F8] px-5 py-3 text-[#A0A5AE]">
              <IconSearch className="h-5 w-5" />
              <input
                className="w-full bg-transparent text-sm outline-none placeholder:text-[#B5B9C0]"
                placeholder="Что будем искать?"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <button onClick={logout} className="flex items-center gap-3 rounded-full border border-[#EBEBEB] bg-[#F7F7F7] py-2 pl-2 pr-4 transition hover:bg-[#EFEFEF]">
              
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ff5c3c] text-sm font-bold text-white">
                {username ? username[0].toUpperCase() : 'U'}
                </div>
               <span className="text-sm text-[#465266]">{username}</span>
              
              <span className="text-sm text-[#465266]">{username}</span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <aside className="w-[200px] border-r border-[#E7E7E7] bg-white">
            <nav className="pt-6">
              <button
                className={`group flex w-full items-center gap-3 px-6 py-3 text-left transition ${section === "favorites" ? "bg-[#FAFAFA] font-semibold text-[#1A2942]" : "text-[#425067] hover:bg-[#F8F8F8]"}`}
                onClick={() => setSection("favorites")}
              >
                <IconNote className="h-5 w-5 text-[#FF5C3C]" />
                <span className="text-sm">Избранное</span>
              </button>
              <button
                className={`group flex w-full items-center gap-3 px-6 py-3 text-left transition ${section === "tracks" ? "bg-[#FAFAFA] font-semibold text-[#1A2942]" : "text-[#425067] hover:bg-[#F8F8F8]"}`}
                onClick={() => setSection("tracks")}
              >
                <IconNote className="h-5 w-5 text-[#FF5C3C]" />
                <span className="text-sm">Аудиокомпозиции</span>
              </button>
            </nav>
          </aside>

          {/* Tracks Section */}
          <section className="flex-1 overflow-auto">
            <div className="px-9 py-8">
              <h2 className="mb-8 text-3xl font-semibold">Аудиофайлы и треки</h2>

              {loadingTracks ? <p className="py-8 text-base">Загрузка треков...</p> : null}
              {dataError ? <p className="py-4 text-sm text-[#FF5C3C]">{dataError}</p> : null}

              <div className="space-y-2">
                {visibleTracks.map((track, index) => {
                  const isCurrent = track.id === currentTrackId;
                  const isFavorite = favoriteIds.has(track.id);
                  return (
                    <button
                      key={track.id}
                      onClick={() => {
                        setCurrentTrackId(track.id);
                        setIsPlaying(true);
                      }}
                      className={`grid w-full grid-cols-[50px_1fr_150px_80px_50px_50px] items-center gap-4 rounded-lg px-4 py-3 text-left transition ${
                        isCurrent ? "bg-[#F5F5F5]" : "hover:bg-[#F8F8F8]"
                      }`}
                    >
                      <span className="text-sm font-semibold text-[#8E949D]">{index + 1}</span>

                      <div className="flex items-center gap-3 min-w-0">
                        <img src={track.coverUrl} alt={track.title} className="h-10 w-10 rounded object-cover" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#1F2A38]">{track.title}</p>
                          <p className="truncate text-xs text-[#8E949D]">{track.artist}</p>
                        </div>
                      </div>

                      <p className="truncate text-sm text-[#6D7480]">{track.album}</p>
                      <p className="text-xs text-[#9CA1A9]">{track.addedLabel}</p>

                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          void handleToggleFavorite(track.id);
                        }}
                        className="flex justify-center"
                      >
                        <IconHeart className="h-5 w-5 text-[#FF5C3C] transition hover:scale-110" filled={isFavorite} />
                      </button>

                      <p className="text-xs text-[#717782] text-center">{formatTime(track.durationSeconds)}</p>
                    </button>
                  );
                })}

                {!loadingTracks && visibleTracks.length === 0 ? <p className="py-8 text-center text-lg">Ничего не найдено.</p> : null}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Footer Player */}
      <footer className="fixed inset-x-0 bottom-0 border-t border-[#E9E9E9] bg-white px-9 py-5">
        <div className="mx-auto flex max-w-full items-center gap-6">
          {/* Current Track Info */}
          <div className="flex min-w-[280px] items-center gap-3">
            <img
              src={currentTrack?.coverUrl ?? demoCover[0]}
              alt={currentTrack?.title ?? "Текущий трек"}
              className="h-12 w-12 rounded object-cover"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#1F2A38]">{currentTrack?.title ?? "Выберите трек"}</p>
              <p className="truncate text-xs text-[#8B929D]">{currentTrack?.artist ?? "Исполнитель"}</p>
            </div>
            <button
              onClick={() => currentTrack && void handleToggleFavorite(currentTrack.id)}
              className="ml-2 text-[#FF5C3C] transition hover:scale-110"
            >
              <IconHeart className="h-5 w-5" filled={Boolean(currentTrack && favoriteIds.has(currentTrack.id))} />
            </button>
          </div>

          {/* Player Controls */}
          <div className="flex flex-1 flex-col items-center gap-2">
            <div className="flex items-center gap-4 text-[#9A9FA8]">
              <button
                onClick={() => setShuffle((prev) => !prev)}
                className={`transition ${shuffle ? "text-[#FF5C3C]" : "hover:text-[#525A66]"}`}
              >
                <IconShuffle className="h-4 w-4" />
              </button>
              <button onClick={() => goToNeighbor("prev")} className="transition hover:text-[#525A66]">
                <IconPrevious className="h-4 w-4" />
              </button>
              <button
                onClick={togglePlay}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#FF5C3C] text-white transition hover:brightness-95"
              >
                {isPlaying ? <IconPause className="h-4 w-4" /> : <IconPlay className="h-4 w-4" />}
              </button>
              <button onClick={() => goToNeighbor("next")} className="transition hover:text-[#525A66]">
                <IconNext className="h-4 w-4" />
              </button>
              <button
                onClick={() => setRepeat((prev) => (prev === "off" ? "all" : prev === "all" ? "one" : "off"))}
                className={`relative transition ${repeat !== "off" ? "text-[#FF5C3C]" : "hover:text-[#525A66]"}`}
              >
                <IconRepeat className="h-4 w-4" />
                {repeat === "one" ? <span className="absolute -right-1 -top-2 text-[8px] font-bold">1</span> : null}
              </button>
            </div>

            <div className="flex w-full max-w-[400px] items-center gap-2 text-xs text-[#A2A7AF]">
              <span className="w-8 text-right">{formatTime(currentTime)}</span>
              <input
                type="range"
                min={0}
                max={Math.max(duration, 1)}
                value={Math.min(currentTime, Math.max(duration, 1))}
                onChange={(event) => {
                  const nextTime = Number(event.target.value);
                  setCurrentTime(nextTime);
                  if (audioRef.current) {
                    audioRef.current.currentTime = nextTime;
                  }
                }}
                className="player-range h-0.5 w-full"
                style={{
                  background: `linear-gradient(to right, ${ACCENT} ${(currentTime / Math.max(duration, 1)) * 100}%, #E5E6EB ${(currentTime / Math.max(duration, 1)) * 100}%)`,
                }}
              />
              <span className="w-8">{formatTime(duration)}</span>
            </div>
          </div>

          {/* Volume Controls */}
          <div className="flex min-w-[150px] items-center justify-end gap-3">
            <IconVolume className="h-4 w-4 text-[#A1A6AE]" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={(event) => setVolume(Number(event.target.value))}
              className="player-range h-0.5 w-16"
              style={{
                background: `linear-gradient(to right, ${ACCENT} ${volume * 100}%, #E5E6EB ${volume * 100}%)`,
              }}
            />
            <IconQueue className="h-4 w-4 text-[#A1A6AE]" />
          </div>
        </div>
      </footer>

      <audio
        ref={audioRef}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || currentTrack?.durationSeconds || 0)}
        onEnded={onTrackEnd}
      />
    </main>
  );
}
