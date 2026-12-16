'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { SITE_CONFIG } from '@/config/site';
import { FaInstagram, FaYoutube, FaFacebook, FaPlay } from 'react-icons/fa';
import { FiArrowRight, FiExternalLink, FiX } from 'react-icons/fi';

export const SocialVideosSection: React.FC = () => {
  const [playMainStory, setPlayMainStory] = useState(false);
  const [activeShortId, setActiveShortId] = useState<string | null>(null);
  const [activeShortTitle, setActiveShortTitle] = useState<string>('');

  const { instagram, instagramHandle, youtube, youtubeHandle, facebook, mainStoryVideo, shorts } = SITE_CONFIG.social;

  return (
    <section className="py-16 sm:py-24 bg-[#FAF8F3] border-y border-[#E8E0D0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header + Social Follow CTAs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B8860B]">
              Our Story, Shorts &amp; Live Mill Reels
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-5xl text-[#0E2A47] leading-tight">
              Watch our Kolhu in action
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#5A5248] font-light">
              Watch our brand story and daily cold-press extraction shorts directly from our Delhi NCR units.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 px-5 py-3 rounded-full bg-gradient-to-r from-[#833AB4] via-[#FD1D1D] to-[#F77737] text-white text-xs sm:text-sm font-semibold shadow-sm hover:opacity-95 transition-all hover:-translate-y-0.5"
            >
              <FaInstagram className="w-4 h-4" />
              <span>Instagram ({instagramHandle})</span>
              <FiExternalLink className="w-3.5 h-3.5 opacity-80" />
            </a>

            <a
              href={youtube}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 px-5 py-3 rounded-full bg-[#FF0000] hover:bg-[#d90000] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all hover:-translate-y-0.5"
            >
              <FaYoutube className="w-4 h-4" />
              <span>YouTube ({youtubeHandle})</span>
              <FiExternalLink className="w-3.5 h-3.5 opacity-80" />
            </a>

            <a
              href={facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 px-5 py-3 rounded-full bg-[#1877F2] hover:bg-[#1465d1] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all hover:-translate-y-0.5"
            >
              <FaFacebook className="w-4 h-4" />
              <span>Facebook</span>
              <FiExternalLink className="w-3.5 h-3.5 opacity-80" />
            </a>
          </div>
        </div>

        {/* Main Brand Story Video Spotlight */}
        <div className="bg-[#0E2A47] text-white rounded-3xl overflow-hidden shadow-xl border border-[#1E4E80]/40 grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 relative aspect-video bg-[#08192B]">
            {playMainStory ? (
              <iframe
                src={`https://www.youtube.com/embed/${mainStoryVideo.youtubeId}?autoplay=1&rel=0`}
                title={mainStoryVideo.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            ) : (
              <button
                type="button"
                onClick={() => setPlayMainStory(true)}
                className="group relative w-full h-full block cursor-pointer text-left"
                aria-label={`Play ${mainStoryVideo.title}`}
              >
                <Image
                  src={mainStoryVideo.thumbnail}
                  alt={mainStoryVideo.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-[#08192B]/35 group-hover:bg-[#08192B]/20 transition-colors flex items-center justify-center">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#F2B705] text-[#0E2A47] flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform">
                    <FaPlay className="w-6 h-6 sm:w-7 sm:h-7 ml-1" />
                  </div>
                </div>
                <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/70 backdrop-blur-sm text-white text-[11px] font-semibold">
                  <FaYoutube className="w-3.5 h-3.5 text-red-500" />
                  Main Story Film
                </span>
              </button>
            )}
          </div>

          <div className="lg:col-span-5 p-6 sm:p-10 space-y-5">
            <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-[#F2B705]">
              {mainStoryVideo.subtitle}
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl text-white leading-snug">
              {mainStoryVideo.title}
            </h3>
            <p className="text-sm text-[#C8D7E6] leading-relaxed font-light">
              {mainStoryVideo.description}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {!playMainStory && (
                <button
                  type="button"
                  onClick={() => setPlayMainStory(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F2B705] hover:bg-[#d9a304] text-[#0E2A47] font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  <FaPlay className="w-3 h-3" />
                  <span>Play Story Video</span>
                </button>
              )}
              <a
                href={mainStoryVideo.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition-colors"
              >
                <span>Watch on YouTube</span>
                <FiExternalLink className="w-3.5 h-3.5" />
              </a>
              <Link
                href="/about"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#F5E6B0] hover:underline ml-1"
              >
                <span>Read Our Story</span>
                <FiArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Shorts & Reels (9:16 Vertical Cards with Actual Thumbnails) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#0E2A47]">
              Shorts &amp; Reels from @rameshkolhuwale
            </h3>
            <a
              href={SITE_CONFIG.social.youtubeShorts}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-[#B8860B] hover:text-[#0E2A47] inline-flex items-center gap-1"
            >
              View all Shorts <FiExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {shorts.map((short) => {
              const hasEmbed = Boolean(short.youtubeId);
              const cardContent = (
                <>
                  <Image
                    src={short.thumbnail}
                    alt={short.title}
                    fill
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#08192B]/90 via-[#08192B]/20 to-transparent" />

                  {/* Platform Tag */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-sm text-white text-[10px] font-semibold">
                      {short.platform.includes('Instagram') ? (
                        <FaInstagram className="w-3 h-3 text-pink-400" />
                      ) : (
                        <FaYoutube className="w-3 h-3 text-red-500" />
                      )}
                      {short.platform}
                    </span>
                  </div>

                  {/* Center Play Button */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#F2B705] text-[#0E2A47] flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                      <FaPlay className="w-4 h-4 sm:w-5 sm:h-5 ml-0.5" />
                    </div>
                  </div>

                  {/* Caption */}
                  <div className="absolute bottom-3 left-3 right-3 text-left">
                    <p className="font-serif text-sm sm:text-base font-semibold text-white leading-snug line-clamp-2">
                      {short.title}
                    </p>
                    <p className="text-[11px] text-[#EBF2F8]/85 mt-1 line-clamp-2">
                      {short.subtitle}
                    </p>
                  </div>
                </>
              );

              if (hasEmbed) {
                return (
                  <button
                    key={short.id}
                    type="button"
                    onClick={() => {
                      setActiveShortId(short.youtubeId);
                      setActiveShortTitle(short.title);
                    }}
                    className="group relative aspect-[9/16] rounded-2xl overflow-hidden border border-[#E8E0D0] shadow-sm hover:shadow-xl transition-all cursor-pointer w-full"
                  >
                    {cardContent}
                  </button>
                );
              }

              return (
                <a
                  key={short.id}
                  href={short.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative aspect-[9/16] rounded-2xl overflow-hidden border border-[#E8E0D0] shadow-sm hover:shadow-xl transition-all block"
                >
                  {cardContent}
                </a>
              );
            })}
          </div>
        </div>
      </div>

      {/* Inline 9:16 Shorts Player Modal */}
      {activeShortId && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveShortId(null)}
        >
          <div
            className="relative w-full max-w-sm bg-black rounded-2xl overflow-hidden shadow-2xl border border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-2.5 bg-[#0E2A47] text-white">
              <span className="text-xs font-semibold truncate pr-2">{activeShortTitle}</span>
              <button
                type="button"
                onClick={() => setActiveShortId(null)}
                className="p-1 rounded-full hover:bg-white/10 cursor-pointer"
                aria-label="Close video"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-[9/16] w-full">
              <iframe
                src={`https://www.youtube.com/embed/${activeShortId}?autoplay=1&rel=0`}
                title={activeShortTitle}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
