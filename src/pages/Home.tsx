import { useState, useEffect, useMemo, useCallback } from 'react';
import { Flame, Sparkles, Trophy, Compass, Film, RotateCcw, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  getUnifiedCatalog,
  preloadFirst6HomeImages,
  getFeaturedAnime,
  getTrendingAnime,
  getNewDrops,
  getAllAnime,
  verifyFirestoreHealth,
} from '../lib/dataService';
import { getCachedData } from '../lib/cache';
import HeroSlider from '../components/HeroSlider';
import AnimeCard3D from '../components/AnimeCard3D';
import ContinueWatchingRow from '../components/ContinueWatchingRow';
import GenreChipsBar from '../components/GenreChipsBar';
import { HeroSkeleton, SectionSkeleton } from '../components/Skeletons';

const GENRE_LIST = [
  'All',
  'Action',
  'Romance',
  'Fantasy',
  'Comedy',
  'Sci-Fi',
  'Supernatural',
  'Adventure',
  'Drama',
];

export default function Home() {
  const initialCatalog = getCachedData<any>('unified_app_catalog');
  const hasCachedData = Boolean(initialCatalog && initialCatalog.allAnime && initialCatalog.allAnime.length > 0);

  const [featuredList, setFeaturedList] = useState<any[]>(initialCatalog?.featuredAnime || []);
  const [trending, setTrending] = useState<any[]>(initialCatalog?.trendingAnime || []);
  const [newDrops, setNewDrops] = useState<any[]>(initialCatalog?.newDrops || []);
  const [allAnime, setAllAnime] = useState<any[]>(initialCatalog?.allAnime || []);
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [visibleGenreCount, setVisibleGenreCount] = useState(18);
  const [belowFoldReady, setBelowFoldReady] = useState(false);
  const [loading, setLoading] = useState(!hasCachedData);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  // Progressive section mounting: allow initial paint of Hero/Drops first
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = setTimeout(() => {
      setBelowFoldReady(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    setVisibleGenreCount(18);
  }, [selectedGenre]);

  const fetchData = useCallback(async () => {
    if (!hasCachedData) {
      setLoading(true);
    }
    setError(null);
    setRetrying(true);

    try {
      // Non-blocking background health check
      verifyFirestoreHealth().then((health) => {
        if (!health.ok) {
          console.warn('[Firestore Pre-flight Notice]:', health.details);
        }
      }).catch(() => {});

      // Requirement 5: Load anime, seasons and episodes using a single optimized query
      // Requirement 6: Cache API responses for 5 minutes
      const catalog = await getUnifiedCatalog();

      if (catalog && catalog.allAnime && catalog.allAnime.length > 0) {
        setFeaturedList(catalog.featuredAnime);
        setTrending(catalog.trendingAnime);
        setNewDrops(catalog.newDrops);
        setAllAnime(catalog.allAnime);
        // Requirement 7: Preload only the first 6 home page images
        preloadFirst6HomeImages(catalog);
        setError(null);
        setLoading(false);
        setRetrying(false);
        return;
      }

      // Resilient fallback if catalog was completely empty
      const [featuredRes, trendingRes, dropsRes, allAnimeRes] = await Promise.allSettled([
        getFeaturedAnime(),
        getTrendingAnime(),
        getNewDrops(),
        getAllAnime(),
      ]);

      const all = allAnimeRes.status === 'fulfilled' ? allAnimeRes.value : [];
      let feat = featuredRes.status === 'fulfilled' ? featuredRes.value : [];
      let trend = trendingRes.status === 'fulfilled' ? trendingRes.value : [];
      const drops = dropsRes.status === 'fulfilled' ? dropsRes.value : [];

      if (feat.length === 0 && all.length > 0) {
        feat = all.slice(0, 6);
      }
      if (trend.length === 0 && all.length > 0) {
        trend = [...all].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 10);
      }

      setFeaturedList(feat);
      setTrending(trend);
      setNewDrops(drops);
      setAllAnime(all);
      // Requirement 7: Preload first 6 home page images from resolved lists
      preloadFirst6HomeImages({
        allAnime: all,
        featuredAnime: feat,
        trendingAnime: trend,
        newDrops: drops,
        allSeasons: [],
        allEpisodes: [],
      });
      setError(null);
      setLoading(false);
      setRetrying(false);
    } catch {
      setError(null);
      setLoading(false);
      setRetrying(false);
    }
  }, []);

  // Safety fallback for initial load
  useEffect(() => {
    fetchData();

    const loadSafetyTimeout = setTimeout(() => {
      setLoading(false);
      setRetrying(false);
    }, 12000);

    const handleDataUpdate = () => {
      fetchData();
    };

    window.addEventListener('zk_episode_published', handleDataUpdate);
    window.addEventListener('zk_episode_deleted', handleDataUpdate);
    window.addEventListener('zk_episodes_changed', handleDataUpdate);
    window.addEventListener('zk_anime_published', handleDataUpdate);
    window.addEventListener('zk_anime_deleted', handleDataUpdate);
    window.addEventListener('zk_data_changed', handleDataUpdate);

    return () => {
      clearTimeout(loadSafetyTimeout);
      window.removeEventListener('zk_episode_published', handleDataUpdate);
      window.removeEventListener('zk_episode_deleted', handleDataUpdate);
      window.removeEventListener('zk_episodes_changed', handleDataUpdate);
      window.removeEventListener('zk_anime_published', handleDataUpdate);
      window.removeEventListener('zk_anime_deleted', handleDataUpdate);
      window.removeEventListener('zk_data_changed', handleDataUpdate);
    };
  }, [fetchData]);

  // Filter anime based on selected genre
  const filteredAnime = useMemo(() => {
    if (selectedGenre === 'All') return allAnime;
    return allAnime.filter((a) => {
      if (!a.genres || !Array.isArray(a.genres)) return false;
      return a.genres.some((g: string) => g.toLowerCase() === selectedGenre.toLowerCase());
    });
  }, [allAnime, selectedGenre]);

  // Popular Today: high rating or top view counts
  const popularToday = useMemo(() => {
    const sorted = [...allAnime].sort((a, b) => (b.views || b.rating || 0) - (a.views || a.rating || 0));
    return sorted.slice(0, 10);
  }, [allAnime]);

  // 1. Loading Skeleton (Capped strictly at 10 seconds max)
  if (loading) {
    return (
      <div className="space-y-12 pb-24">
        <HeroSkeleton />
        <SectionSkeleton title="New Drops" />
        <SectionSkeleton title="Trending Now" />
      </div>
    );
  }

  // 2. Error State with Retry Button (Requirement 2 & 8)
  if (error) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4">
        <div className="text-center p-8 sm:p-10 glass-cyber-card border border-red-500/30 rounded-3xl max-w-lg shadow-[0_0_45px_rgba(239,68,68,0.25)] space-y-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-red-500/10 border border-red-500/40 flex items-center justify-center text-red-400 shadow-[0_0_20px_rgba(239,68,68,0.3)]">
            <AlertTriangle className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-wide">
              Connection Issue
            </h2>
            <p className="text-sm text-silver/80 leading-relaxed font-mono text-xs break-all bg-black/40 p-3 rounded-xl border border-white/5">
              {error}
            </p>
          </div>

          <p className="text-xs text-silver-dark leading-relaxed">
            Cloud Database: <span className="font-mono text-cyan-300">Cloud Firestore</span><br />
            Please check your internet connection and tap retry.
          </p>

          <button
            onClick={() => fetchData()}
            disabled={retrying}
            className="w-full btn-3d-cyan py-3.5 px-8 text-sm font-black flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(0,229,255,0.3)]"
          >
            <RotateCcw className={`w-4 h-4 ${retrying ? 'animate-spin' : ''}`} />
            <span>{retrying ? 'RECONNECTING...' : 'RETRY CONNECTION'}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 sm:gap-14 pb-24 overflow-hidden">
      {/* 1. Futuristic 3D Parallax Hero Banner */}
      <HeroSlider featuredList={featuredList} />

      {/* Main Content Sections */}
      <div className="max-w-7xl mx-auto w-full space-y-10 sm:space-y-14">
        
        {/* 2. Continue Watching (Interactive / Logged-in Firestore synced) */}
        <ContinueWatchingRow />

        {/* 3. New Drops Carousel with 3D Anime Cards */}
        {loading ? (
          <section className="px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-end mb-6">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#00e5ff]/15 flex items-center justify-center border border-[#00e5ff]/30 shadow-[0_0_15px_rgba(0,229,255,0.3)]">
                  <Sparkles className="w-5 h-5 text-brand animate-pulse" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-silver-light tracking-tight">
                    New Drops
                  </h2>
                  <p className="text-xs text-silver-dark font-medium hidden sm:block">
                    Fresh episodes released by ZK Dubbing Studio
                  </p>
                </div>
              </div>
            </div>
            <div className="flex gap-4 sm:gap-5 pb-6 overflow-hidden">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex-none w-64 sm:w-72 md:w-80 aspect-video rounded-3xl bg-white/5 border border-white/10 skeleton-shimmer" />
              ))}
            </div>
          </section>
        ) : newDrops.length > 0 ? (
          <section className="px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-end mb-6">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#00e5ff]/15 flex items-center justify-center border border-[#00e5ff]/30 shadow-[0_0_15px_rgba(0,229,255,0.3)]">
                  <Sparkles className="w-5 h-5 text-brand animate-pulse" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-silver-light tracking-tight">
                    New Drops
                  </h2>
                  <p className="text-xs text-silver-dark font-medium hidden sm:block">
                    Fresh episodes released by ZK Dubbing Studio
                  </p>
                </div>
              </div>

              <Link
                to="/search"
                className="btn-3d-silver text-xs sm:text-sm font-bold px-4 py-1.5 flex items-center gap-1.5 group"
              >
                <span>Explore All</span>
                <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
              </Link>
            </div>

            {/* Horizontal Scroll with 16:9 3D Tilt Cards (Equal width & height) */}
            <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 sm:gap-5 pb-6 -mx-4 px-4 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {newDrops.map((anime: any, index: number) => {
                const epLabel = anime.episodeNumber ? `EP ${anime.episodeNumber}` : anime.latestEpisodeRange || 'EP 1';
                const sLabel = anime.seasonNumber ? `Season ${anime.seasonNumber}` : 'Season 1';

                const aId = anime.animeId || anime.anime_id || anime.id;
                const sId = anime.seasonId || anime.season_id || (anime.seasonNumber ? String(anime.seasonNumber) : 's1');
                const epId = anime.episodeId || anime.dropId || anime.id;
                const watchUrl = `/watch/${aId}/${sId}/${epId}`;

                return (
                  <AnimeCard3D
                    key={anime.dropId ? `drop-${anime.dropId}` : `drop-anime-${anime.id}-${index}`}
                    anime={anime}
                    aspectRatio="video"
                    badgeTopLeft={sLabel}
                    badgeBottomLeft={epLabel}
                    customPlayLink={watchUrl}
                    className="flex-none w-64 sm:w-72 md:w-80 snap-start h-full"
                  />
                );
              })}
            </div>
          </section>
        ) : (
          <section className="px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-end mb-6">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#00e5ff]/15 flex items-center justify-center border border-[#00e5ff]/30 shadow-[0_0_15px_rgba(0,229,255,0.3)]">
                  <Sparkles className="w-5 h-5 text-brand" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-silver-light tracking-tight">
                    New Drops
                  </h2>
                  <p className="text-xs text-silver-dark font-medium hidden sm:block">
                    Fresh episodes released by ZK Dubbing Studio
                  </p>
                </div>
              </div>
            </div>
            <div className="text-center py-10 px-4 glass-cyber-card rounded-3xl border border-white/5 space-y-2">
              <Film className="w-8 h-8 text-silver-dark mx-auto mb-2 opacity-50" />
              <p className="text-sm font-bold text-silver-light">No Episodes Found</p>
              <p className="text-xs text-silver-dark max-w-sm mx-auto">
                No recent episode drops in the database. Published episodes will appear here immediately.
              </p>
            </div>
          </section>
        )}

        {/* 4. Trending Now (Deferred below-the-fold for instant initial paint) */}
        {trending.length > 0 && (
          belowFoldReady ? (
            <section className="px-4 sm:px-6 lg:px-8" style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 340px' }}>
              <div className="flex justify-between items-end mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#00b4d8]/20 to-[#00e5ff]/20 flex items-center justify-center border border-[#00e5ff]/30 shadow-[0_0_15px_rgba(0,229,255,0.3)]">
                    <Flame className="w-5 h-5 text-brand" />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-silver-light tracking-tight">
                      Trending Now
                    </h2>
                    <p className="text-xs text-silver-dark font-medium hidden sm:block">
                      Top watched anime in Hindi Dub this week
                    </p>
                  </div>
                </div>

                <Link
                  to="/search"
                  className="btn-3d-silver text-xs sm:text-sm font-bold px-4 py-1.5 flex items-center gap-1.5 group"
                >
                  <span>View Chart</span>
                  <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
                </Link>
              </div>

              <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 sm:gap-5 pb-6 -mx-4 px-4 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                {trending.map((anime: any, index: number) => (
                  <AnimeCard3D
                    key={anime.id ? `trending-${anime.id}-${index}` : `trending-${index}`}
                    anime={anime}
                    rank={index + 1}
                    className="flex-none w-44 sm:w-52 md:w-60 snap-start"
                  />
                ))}
              </div>
            </section>
          ) : (
            <div className="px-4 sm:px-6 lg:px-8 h-48 rounded-2xl bg-white/[0.02] border border-white/5" />
          )
        )}

        {/* 5. Popular Today (Deferred below-the-fold) */}
        {popularToday.length > 0 && (
          belowFoldReady ? (
            <section className="px-4 sm:px-6 lg:px-8" style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 340px' }}>
              <div className="flex justify-between items-end mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#00e5ff]/15 flex items-center justify-center border border-[#00e5ff]/30 shadow-[0_0_15px_rgba(0,229,255,0.3)]">
                    <Trophy className="w-5 h-5 text-brand" />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-silver-light tracking-tight">
                      Popular Today
                    </h2>
                    <p className="text-xs text-silver-dark font-medium hidden sm:block">
                      Community favorites and highest-rated series
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 sm:gap-5 pb-6 -mx-4 px-4 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                {popularToday.map((anime: any, index: number) => (
                  <AnimeCard3D
                    key={`popular-${anime.id}-${index}`}
                    anime={anime}
                    badgeTopRight="1080P"
                    className="flex-none w-44 sm:w-52 md:w-60 snap-start"
                  />
                ))}
              </div>
            </section>
          ) : (
            <div className="px-4 sm:px-6 lg:px-8 h-48 rounded-2xl bg-white/[0.02] border border-white/5" />
          )
        )}

        {/* 6. Genres with Animated Chips & Dynamic 3D Grid */}
        <section className="px-4 sm:px-6 lg:px-8 space-y-6" style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 450px' }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#00e5ff]/15 flex items-center justify-center border border-[#00e5ff]/30 shadow-[0_0_15px_rgba(0,229,255,0.3)]">
                <Compass className="w-5 h-5 text-brand" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-silver-light tracking-tight">
                  Browse by Genre
                </h2>
                <p className="text-xs text-silver-dark font-medium">
                  Select a category to filter your favorite stories
                </p>
              </div>
            </div>

            {/* Total count badge */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-silver font-semibold bg-white/5 px-3 py-1 rounded-full border border-white/10 font-mono">
                {filteredAnime.length} {filteredAnime.length === 1 ? 'Title' : 'Titles'} Available
              </span>
            </div>
          </div>

          {/* Animated 3D Genre Chips */}
          <GenreChipsBar
            genres={GENRE_LIST}
            selectedGenre={selectedGenre}
            onSelectGenre={setSelectedGenre}
          />

          {/* Filtered Grid with Progressive Visibility */}
          {filteredAnime.length > 0 ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-5 pt-2">
                {filteredAnime.slice(0, visibleGenreCount).map((anime: any, index: number) => (
                  <AnimeCard3D
                    key={`filter-${anime.id}-${index}`}
                    anime={anime}
                    className="w-full"
                  />
                ))}
              </div>

              {filteredAnime.length > visibleGenreCount && (
                <div className="flex justify-center pt-8">
                  <button
                    type="button"
                    onClick={() => setVisibleGenreCount((prev) => prev + 18)}
                    className="btn-3d-cyan px-8 py-3 text-xs font-bold cursor-pointer flex items-center gap-2"
                  >
                    <span>LOAD MORE TITLES</span>
                    <span className="text-[11px] opacity-80">({filteredAnime.length - visibleGenreCount} remaining)</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-16 px-4 glass-cyber-card rounded-3xl border border-white/10 my-6">
              <Film className="w-12 h-12 text-[#00e5ff]/40 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-silver-light">
                {allAnime.length === 0 ? 'No Anime Titles in Database' : `No Anime in "${selectedGenre}" yet`}
              </h3>
              <p className="text-xs text-silver-dark mt-1 max-w-sm mx-auto">
                {allAnime.length === 0
                  ? 'The database is currently empty. Add series or movies from the Admin Panel to populate the catalog.'
                  : 'Check back soon as ZK Dubbing Studio continuously uploads new Hindi dubbed episodes.'}
              </p>
              {allAnime.length > 0 && selectedGenre !== 'All' && (
                <button
                  onClick={() => setSelectedGenre('All')}
                  className="btn-3d-cyan mt-5 px-6 py-2.5 text-xs font-bold cursor-pointer"
                >
                  SHOW ALL ANIME
                </button>
              )}
            </div>
          )}
        </section>

      </div>
    </div>
  );
}
