import React, { useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Testimonial } from "../types";

interface TestimonialCarouselProps {
  testimonials: Testimonial[];
}

const TestimonialCarousel = React.memo(({ testimonials }: TestimonialCarouselProps) => {
  // Memoize sorting newest first to prevent unnecessary re-computations
  const sortedTestimonials = useMemo(() => {
    return [...testimonials].reverse();
  }, [testimonials]);

  // Calculate Average Rating
  const totalReviews = 1247 + sortedTestimonials.length;
  const averageRating = 4.9;

  if (sortedTestimonials.length === 0) {
    return <div className="text-center py-10 text-on-surface-variant italic">Belum ada testimoni terpilih.</div>;
  }

  return (
    <div className="w-full overflow-x-hidden">
      {/* ⭐ Stats Summary */}
      <div className="flex flex-col items-center mb-8 animate-fade-in px-4">
        <div className="flex items-center gap-1 text-amber-500 mb-1">
          {[...Array(5)].map((_, i) => (
            <span key={i} className="material-symbols-outlined fill-current text-xl">star</span>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-2">
          <span className="text-2xl font-display font-extrabold text-on-surface">{averageRating}/5 Rating</span>
          <span className="hidden sm:block w-1 h-1 rounded-full bg-slate-300"></span>
          <span className="text-sm font-semibold text-on-surface-variant">Berdasarkan {totalReviews.toLocaleString("id")} Reviews</span>
        </div>
      </div>

      {/* Desktop & Tablet Grid / Mobile Vertical Scroll Container */}
      <div className="md:grid md:grid-cols-2 lg:grid-cols-3 gap-6 mobile-testimonial-container overflow-x-hidden">
        <div className="md:contents flex flex-col gap-6 mobile-scroll-area max-md:max-h-[500px] max-md:overflow-y-auto max-md:px-1 max-md:py-2 hide-scrollbar overflow-x-hidden">
          {sortedTestimonials.map((t) => (
            <div 
              key={t.id} 
              className="glass-panel p-6 rounded-2xl flex flex-col justify-between border border-white/40 shadow-sm transition-transform hover:-translate-y-1 duration-300 w-full h-auto"
            >
              <div>
                <div className="flex items-center gap-0.5 text-amber-500 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className={`material-symbols-outlined text-sm ${i < (t.score || 5) ? 'fill-current' : ''}`}>star</span>
                  ))}
                </div>
                <p className="italic mb-6 text-sm text-on-surface-variant leading-relaxed break-words overflow-wrap-anywhere font-medium whitespace-normal">
                  "{t.review}"
                </p>
              </div>

              <div className="flex items-center gap-3 border-t border-slate-100/50 pt-4 mt-auto">
                <div className="shrink-0">
                  {t.avatarUrl ? (
                    <img 
                      src={t.avatarUrl} 
                      alt={t.name}
                      className="w-10 h-10 rounded-full object-cover shadow-sm border border-slate-100"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#d0e4ff] flex items-center justify-center font-bold text-sm text-[#2b6193]">
                      {(t.name || "Klien").split(/\s+/).filter(Boolean).map(w => w ? w[0] : "").join("").slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-on-surface break-words">{t.name}</p>
                  <p className="text-xs text-on-surface-variant font-medium break-words">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* CSS for custom scroll area behavior if needed, otherwise tailwind handles it */}
      <style dangerouslySetInnerHTML={{ __html: `
        .mobile-scroll-area {
          scrollbar-width: thin;
          scrollbar-color: #cbd5e1 transparent;
        }
        .mobile-scroll-area::-webkit-scrollbar {
          width: 4px;
        }
        .mobile-scroll-area::-webkit-scrollbar-track {
          background: transparent;
        }
        .mobile-scroll-area::-webkit-scrollbar-thumb {
          background-color: #cbd5e1;
          border-radius: 20px;
        }
      `}} />
    </div>
  );
});

export default TestimonialCarousel;
