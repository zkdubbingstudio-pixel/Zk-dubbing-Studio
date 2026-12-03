import React, { useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Play, Sparkles, Star } from 'lucide-react';
import SmartImage from './SmartImage';
import { resolveEpisodeImage } from '../lib/imageUtils';

interface AnimeCard3DProps {
  key?: React.Key;
  anime: any;
  rank?: number;
  badgeTopLeft?: string;
  badgeTopRight?: string;
  badgeBottomLeft?: string;
  className?: string;
  aspectRatio?: 'poster' | 'video';
  customPlayLink?: string;
  priority?: boolean;
}

function AnimeCard3D({
  anime,
  rank,
  badgeTopLeft,
  badgeTopRight,
  badgeBottomLeft,
  className = '',
  aspectRatio = 'poster',
  customPlayLink,
  priority = false,
}: AnimeCard3DProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const playOverlayRef = useRef<HTMLDivElement>(null);
  const rafId = useRef<number | null>(null);

  // Check if pointer supports fine hover (desktop)
  const isFinePointer = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isFinePointer || !containerRef.current) return;
    if (rafId.current) return; // Throttle to browser refresh rate

    const clientX = e.clientX;
    const clientY = e.clientY;

    rafId.current = requestAnimationFrame(() => {
      rafId.current = null;
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      // Smooth tilt: max 8 deg to prevent composite layer thrashing
      const rotX = -((y - centerY) / centerY) * 8;
      const rotY = ((x - centerX) / centerX) * 8;

      containerRef.current.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.03, 1.03, 1) translateZ(0)`;

      if (glareRef.current) {
        const gx = ((x / rect.width) * 100).toFixed(1);
        const gy = ((y / rect.height) * 100).toFixed(1);
        glareRef.current.style.background = `radial-gradient(circle at ${gx}% ${gy}%, rgba(255, 255, 255, 0.25), transparent 60%)`;
      }
    });
  };

  const handleMouseEnter = () => {
    if (!isFinePointer || !containerRef.current) return;
    containerRef.current.style.willChange = 'transform';
    containerRef.current.style.transform = `perspective(1000px) scale3d(1.03, 1.03, 1) translateZ(0)`;
    if (playOverlayRef.current) {
      playOverlayRef.current.style.opacity = '1';
      playOverlayRef.current.style.transform = 'translateZ(30px) scale(1)';
    }
  };

  const handleMouseLeave = () => {
    if (rafId.current) {
      cancelAnimationFrame(rafId.current);
      rafId.current = null;
    }
    if (containerRef.current) {
      containerRef.current.style.willChange = 'auto';
      containerRef.current.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1) translateZ(0)';
    }
    if (glareRef.current) {
      glareRef.current.style.background = 'none';
    }
    if (playOverlayRef.current) {
      playOverlayRef.current.style.opacity = '0';
      playOverlayRef.current.style.transform = 'translateZ(10px) scale(0.7)';
    }
  };

  useEffect(() => {
    return () => {
      if (rafId.current) cancelAnimationFrame(rafId.current);
    };
  }, []);

  // Priority for video/episode cards: episode.thumbnail -> episode.poster -> anime.poster (Requirement 3)
  // For standard anime cards: anime.poster -> anime.banner (Requirement 2)
  const posterImg = aspectRatio === 'video'
    ? resolveEpisodeImage(anime, anime)
    : (anime.poster_url || anime.posterUrl || anime.poster || anime.banner_url || anime.bannerUrl || '');

  const fallbackImg = aspectRatio === 'video'
    ? (anime.poster_url || anime.posterUrl || anime.poster || '')
    : (anime.banner_url || anime.bannerUrl || '');

  const title = anime.animeTitle || anime.title || anime.episodeTitle || 'Untitled Anime';
  const isMovie = Boolean(anime.type === 'Movie' || anime.contentType === 'Movie' || anime.isMovie);
  const seasonInfo =
    badgeTopLeft ||
    (isMovie
      ? 'Movie'
      : anime.SeasonNumber
      ? `Season ${anime.SeasonNumber}`
      : anime.seasonNumber
      ? `Season ${anime.seasonNumber}`
      : anime.latestSeason || 'Season 1');

  const targetAnimeId = anime.animeId || anime.anime_id || anime.id;
  const destination = customPlayLink || `/anime/${targetAnimeId}`;

  return (
    <div
      ref={cardRef}
      className={`relative perspective-1000 group flex flex-col h-full select-none ${className}`}
      style={{ contentVisibility: 'auto', containIntrinsicSize: '200px 320px' }}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <Link
        to={destination}
        state={{ anime: { ...anime, id: targetAnimeId }, fromNewDrops: Boolean(customPlayLink) }}
        className="block w-full h-full outline-none focus:ring-2 focus:ring-brand rounded-2xl flex flex-col"
      >
        {/* 3D Container with GPU-accelerated physical tilt */}
        <div
          ref={containerRef}
          className="relative preserve-3d transition-transform duration-200 ease-out rounded-2xl overflow-hidden glass-cyber-card border border-white/10 group-hover:border-[#00e5ff]/60 shadow-[0_10px_30px_rgba(0,0,0,0.8)] group-hover:shadow-[0_20px_40px_rgba(0,229,255,0.25)] flex flex-col h-full w-full"
          style={{
            transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1) translateZ(0)',
            WebkitMaskImage: '-webkit-radial-gradient(white, black)',
            isolation: 'isolate',
          }}
        >
          {/* Animated Neon Rim Glow on Hover */}
          <div
            className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-[#00e5ff] via-[#cbd5e1] to-[#00b4d8] opacity-0 group-hover:opacity-40 blur-sm transition-opacity duration-300 pointer-events-none"
          />

          {/* Aspect Ratio Poster Wrapper: 2:3 for anime posters, 16:9 for episode video cards (Requirements 2 & 3) */}
          <div
            className={`relative w-full ${
              aspectRatio === 'video' ? 'aspect-[16/9]' : 'aspect-[2/3]'
            } overflow-hidden bg-[#0a0e17] shrink-0 rounded-t-2xl`}
            style={{
              WebkitMaskImage: '-webkit-radial-gradient(white, black)',
              isolation: 'isolate',
            }}
          >
            <SmartImage
              src={posterImg}
              fallbackUrl={fallbackImg}
              alt={title}
              type={aspectRatio === 'video' ? 'thumbnail' : 'poster'}
              loading={priority ? 'eager' : 'lazy'}
              priority={priority}
              titleFallback={title}
              className="w-full h-full transition-transform duration-500 ease-out group-hover:scale-105 opacity-95 group-hover:opacity-100"
              style={{ objectFit: 'cover', objectPosition: 'center center' }}
            />

            {/* Cinematic Gradient Overlays */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#05070b] via-[#05070b]/30 to-transparent opacity-80 group-hover:opacity-60 transition-opacity duration-300 pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-tr from-[#00e5ff]/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

            {/* Dynamic 3D Glare Light Reflection (direct DOM for 60 FPS) */}
            <div
              ref={glareRef}
              className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            />

            {/* Trending Ranking Number */}
            {rank !== undefined && (
              <div
                className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 pointer-events-none select-none z-10 flex items-center justify-start"
              >
                <span
                  className="text-[70px] sm:text-[80px] md:text-[88px] font-black italic tracking-tighter leading-none text-white/30 drop-shadow-[0_0_15px_rgba(0,229,255,0.45)]"
                  style={{ transform: 'translateZ(15px)' }}
                >
                  {rank}
                </span>
              </div>
            )}

            {/* Top Left Badge (Season / Movie Status) */}
            <div
              className="absolute top-2.5 left-2.5 z-20 transition-transform duration-300 group-hover:translate-z-[25px]"
            >
              <span className={`inline-flex items-center gap-1 ${
                isMovie
                  ? 'bg-[#00e5ff] text-black font-black shadow-[0_0_12px_rgba(0,229,255,0.6)]'
                  : 'bg-[#05070b]/80 backdrop-blur-md text-white font-bold border border-white/10 shadow-lg'
              } text-[10px] sm:text-xs px-2.5 py-1 rounded-lg`}>
                <Sparkles className={`w-3 h-3 ${isMovie ? 'text-black fill-current' : 'text-[#00e5ff]'}`} />
                {seasonInfo}
              </span>
            </div>

            {/* Top Right Badge (Audio / Hindi Dub / Quality) */}
            <div
              className="absolute top-2.5 right-2.5 z-20 transition-transform duration-300 group-hover:translate-z-[25px]"
            >
              {badgeTopRight ? (
                <span className="bg-[#00e5ff] text-black text-[10px] sm:text-xs font-extrabold px-2.5 py-0.5 rounded-md shadow-[0_0_12px_rgba(0,229,255,0.6)]">
                  {badgeTopRight}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 bg-[#00e5ff]/90 backdrop-blur text-black text-[10px] font-black px-2 py-0.5 rounded shadow-[0_0_10px_rgba(0,229,255,0.5)] border border-[#00e5ff]">
                  HINDI DUB
                </span>
              )}
            </div>

            {/* Bottom Left Badge (Episode Count / Range) */}
            {badgeBottomLeft && (
              <div
                className="absolute bottom-2.5 left-2.5 z-20 transition-transform duration-300 group-hover:translate-z-[20px]"
              >
                <span className="bg-black/80 backdrop-blur-md text-silver-light text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded border border-white/10">
                  {badgeBottomLeft}
                </span>
              </div>
            )}

            {/* Rating Tag if available */}
            {anime.rating && (
              <div
                className="absolute bottom-2.5 right-2.5 z-20 transition-transform duration-300 group-hover:translate-z-[20px]"
              >
                <span className="inline-flex items-center gap-1 bg-black/80 backdrop-blur text-yellow-400 text-[10px] font-bold px-2 py-0.5 rounded border border-yellow-500/20">
                  <Star className="w-2.5 h-2.5 fill-yellow-400" />
                  {anime.rating}
                </span>
              </div>
            )}

            {/* 3D Play Button Overlay */}
            <div
              ref={playOverlayRef}
              className="absolute inset-0 flex items-center justify-center pointer-events-none transition-all duration-300 ease-out z-30 opacity-0"
              style={{
                transform: 'translateZ(10px) scale(0.7)',
              }}
            >
              <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-gradient-to-tr from-[#00b4d8] to-[#00f0ff] flex items-center justify-center text-black shadow-[0_0_30px_rgba(0,229,255,0.8),inset_0_1px_2px_rgba(255,255,255,0.8)] border border-white/40">
                <Play className="w-6 h-6 fill-current ml-0.5" />
              </div>
            </div>
          </div>

          {/* Bottom Content Area */}
          <div className="p-3 sm:p-3.5 bg-gradient-to-b from-[#0a0e17]/80 to-[#05070b]/95 backdrop-blur-md border-t border-white/5 flex-1 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-silver-light text-xs sm:text-sm md:text-base leading-snug line-clamp-1 group-hover:text-brand transition-colors duration-200">
                {title}
              </h3>
              {aspectRatio === 'video' && anime.episodeTitle && anime.episodeTitle !== title && (
                <p className="text-[11px] text-silver-dark line-clamp-1 mt-0.5">
                  {anime.episodeTitle}
                </p>
              )}
            </div>
            <div className="flex items-center justify-between mt-1.5 text-[11px] text-silver-dark font-medium">
              <span>{anime.releaseYear || anime.release_year || 'Latest'}</span>
              <span className="text-[#00e5ff]/90 font-semibold text-[10px] tracking-wider uppercase">
                {anime.type || anime.contentType || 'TV Series'}
              </span>
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}

export default React.memo(AnimeCard3D, (prev, next) => {
  return (
    (prev.anime?.id || prev.anime?.dropId) === (next.anime?.id || next.anime?.dropId) &&
    prev.anime?.title === next.anime?.title &&
    prev.anime?.poster_url === next.anime?.poster_url &&
    prev.anime?.banner_url === next.anime?.banner_url &&
    prev.anime?.rating === next.anime?.rating &&
    prev.rank === next.rank &&
    prev.badgeTopLeft === next.badgeTopLeft &&
    prev.badgeTopRight === next.badgeTopRight &&
    prev.badgeBottomLeft === next.badgeBottomLeft &&
    prev.aspectRatio === next.aspectRatio &&
    prev.priority === next.priority &&
    prev.className === next.className
  );
});
