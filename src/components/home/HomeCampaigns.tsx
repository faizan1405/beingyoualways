import { Link } from '@tanstack/react-router';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useSiteContent } from '@/hooks/use-demo-store';
import { useLiveProducts } from '@/hooks/use-live-products';
import type { Product } from '@/lib/types';
import { isUnconfirmed } from '@/lib/variants';
import { campaignFilm, campaignCreative } from '@/services/contentService';
import { adjacentCampaign, afterVideoEvent, campaignDelay } from './campaign-playback';

export function HomeCampaigns({ products }: { products: Product[] }) {
  const c = useSiteContent();
  const all = useLiveProducts(products);
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [failed, setFailed] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const region = useRef<HTMLElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const stop = paused || hovered || focused || hidden || !visible || reduced;
  const banners = c.homeBanners;
  const film = banners?.video || campaignFilm.video;
  const poster = banners?.poster || campaignFilm.poster;
  const serum = all.find(p => p.slug === 'face-serum' && p.status === 'active');
  const oil = all.find(p => p.slug === 'hair-oil' && p.status === 'active');
  const go = (next: number) => { setSlide(next); setBlocked(false); };

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => setReduced(media.matches);
    const visibility = () => setHidden(document.hidden);
    motion(); visibility();
    media.addEventListener('change', motion);
    document.addEventListener('visibilitychange', visibility);
    const observer = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), { threshold: 0.15 });
    if (region.current) observer.observe(region.current);
    return () => { observer.disconnect(); media.removeEventListener('change', motion); document.removeEventListener('visibilitychange', visibility); };
  }, []);
  useEffect(() => { setFailed(false); }, [film]);
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (slide !== 0) { el.pause(); el.currentTime = 0; return; }
    if (stop || failed) { el.pause(); return; }
    if (el.ended) { setSlide(1); return; }
    let cancelled = false;
    void el.play().then(() => { if (cancelled) el.pause(); else setBlocked(false); }).catch(() => { if (!cancelled) setBlocked(true); });
    return () => { cancelled = true; el.pause(); };
  }, [slide, stop, failed, film]);
  useEffect(() => {
    const delay = campaignDelay(slide, stop);
    if (delay === null) return;
    const timer = window.setTimeout(() => go(adjacentCampaign(slide, 1)), delay);
    return () => window.clearTimeout(timer);
  }, [slide, stop]);

  const creatives = [null, campaignCreative('serum', banners?.serumImage, banners?.serumMobileImage), campaignCreative('oil', banners?.oilImage, banners?.oilMobileImage)];
  return <section ref={region} aria-label="Homepage campaigns" aria-roledescription="carousel" data-slide={slide} className="relative isolate overflow-hidden bg-page"
    onMouseEnter={e => { if (window.matchMedia('(hover: hover)').matches && e.buttons === 0) setHovered(true); }} onMouseLeave={() => setHovered(false)}
    onFocusCapture={() => setFocused(true)} onBlurCapture={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}
    onTouchStart={e => { const p = e.touches[0]; if (p) { touch.current = { x: p.clientX, y: p.clientY }; setHovered(true); } }}
    onTouchEnd={e => { const p = e.changedTouches[0], start = touch.current; setHovered(false); touch.current = null; if (p && start && Math.abs(p.clientX - start.x) > 50 && Math.abs(p.clientX - start.x) > Math.abs(p.clientY - start.y)) go(adjacentCampaign(slide, p.clientX < start.x ? 1 : -1)); }} onTouchCancel={() => { touch.current = null; setHovered(false); }}>
    <div className="campaign-track flex h-[calc(100svh-100px)] min-h-[560px] md:h-[min(620px,76svh)] md:min-h-[460px]" data-active={slide}>
      {[0, 1, 2].map(index => {
        const p = index === 1 ? serum : index === 2 ? oil : undefined;
        const ingredients = p?.keyIngredients?.filter(i => !isUnconfirmed(i)) ?? [];
        const benefits = p?.benefits?.filter(i => !isUnconfirmed(i)) ?? [];
        return <div key={index} role="group" aria-roledescription="slide" aria-label={`${index + 1} of 3: ${index === 0 ? 'Plant-based beauty' : index === 1 ? 'Face Serum' : 'Hair Oil'}`} aria-hidden={slide !== index} inert={slide !== index} className={`relative flex w-full shrink-0 flex-col ${index === 0 ? 'justify-center' : 'justify-end'}`}>
          <picture>
            {creatives[index] && <source media="(max-width: 767px)" srcSet={creatives[index]?.mobile} />}
            <img src={creatives[index]?.desktop ?? poster} alt={index === 2 ? 'Woman applying hair oil with original Being You Hair Oil bottle and box on a stone pedestal' : 'Woman applying serum with original Being You Face Serum bottle and box on a stone pedestal'} className="absolute inset-0 h-full w-full object-cover object-center" loading={index === 0 ? 'eager' : 'lazy'} />
          </picture>
          {index === 0 && !failed && <video ref={video} src={film} poster={poster} muted playsInline autoPlay={!reduced} preload="auto" className="absolute inset-0 h-full w-full object-cover" onEnded={() => setSlide(current => afterVideoEvent(current, stop))} onError={() => { setFailed(true); setBlocked(false); }} />}
          <div className={`${index === 0 ? 'pb-28 md:pb-28' : 'bg-gradient-to-t from-background/90 via-background/60 to-transparent pb-20 md:pb-20'} relative px-5 pt-20 md:px-16 md:pt-24`}>
            {index === 0 && <h1 className="text-3xl text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)] md:text-4xl">India's Plant-Based Skin &amp; Hair Care</h1>}
            {index > 0 && <><h2 className="text-3xl">{index === 1 ? (p?.name.split(' – ')[0] ?? 'Face Serum') : 'Are you also facing hair fall? Try Being You – Always Hair Oil.'}</h2>{ingredients.length > 0 && <p className="mt-2 text-sm text-primary">{ingredients.join(' · ')}</p>}{benefits.length > 0 && <p className="mt-1 text-sm text-muted-foreground">{benefits.join(' · ')}</p>}</>}
            {index === 0 && failed && <p role="status" className="mt-2 text-xs text-muted-foreground">Video unavailable</p>}
            {index === 0 && blocked && <Button variant="luxOutline" className="mt-3" onClick={() => { setPaused(false); setReduced(false); setFocused(false); setHovered(false); const el = video.current; if (el) void el.play().then(() => setBlocked(false)).catch(() => setBlocked(true)); }}><Play /> Play film</Button>}
            <Button variant="lux" asChild className="mt-3">{p ? <Link to="/product/$slug" params={{ slug: p.slug }}>Shop Now <ArrowRight /></Link> : <Link to="/shop">Shop Collection <ArrowRight /></Link>}</Button>
          </div>
        </div>;
      })}
    </div>
    <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-3 text-foreground">
      <Button variant="ghost" size="icon" aria-label="Previous banner" title="Previous banner" onClick={() => go(adjacentCampaign(slide, -1))}><ChevronLeft /></Button>
      {[0, 1, 2].map(i => <Button key={i} variant="ghost" size="icon" aria-label={`Show banner ${i + 1}`} aria-current={slide === i ? 'true' : undefined} onClick={() => go(i)}><span className={`size-2 rounded-full ${slide === i ? 'bg-primary' : 'bg-muted-foreground/40'}`} /></Button>)}
      <Button variant="ghost" size="icon" aria-label="Next banner" title="Next banner" onClick={() => go(adjacentCampaign(slide, 1))}><ChevronRight /></Button>
      <Button variant="ghost" size="icon" aria-label={paused || reduced ? 'Resume banners' : 'Pause banners'} title={paused || reduced ? 'Resume banners' : 'Pause banners'} onClick={() => { setPaused(!(paused || reduced)); setReduced(false); setFocused(false); setHovered(false); }}>{paused || reduced ? <Play /> : <Pause />}</Button>
    </div>
  </section>;
}
