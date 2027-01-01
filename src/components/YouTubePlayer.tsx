import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

export type VideoQualityPref = 'auto' | 'medium' | 'large' | 'hd720' | 'hd1080';

export interface YouTubePlayerHandle {
  seekTo: (sec: number, autoplay?: boolean) => void;
  pauseVideo: () => void;
  getCurrentTime: () => number | null;
  getDuration: () => number | null;
}

interface YouTubePlayerProps {
  videoId: string;
  title: string;
  startSec?: number;
  autoplay?: boolean;
  defaultPlaybackRate?: number;
  defaultVideoQuality?: VideoQualityPref;
  onReady?: () => void;
  onEnded?: () => void;
  onPause?: (currentTime: number, duration: number) => void;
  onProgress?: (currentTime: number, duration: number) => void;
  onError?: (reason: 'error' | 'timeout') => void;
}

interface YTPlayerInstance {
  destroy: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  playVideo: () => void;
  pauseVideo?: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  getAvailablePlaybackRates: () => number[];
  setPlaybackRate: (suggestedRate: number) => void;
  setPlaybackQuality?: (suggestedQuality: string) => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    config: {
      host?: string;
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
        onError?: (event: { data: number; target: YTPlayerInstance }) => void;
      };
    }
  ) => YTPlayerInstance;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const YT_IFRAME_API_SRC = 'https://www.youtube.com/iframe_api';
let apiLoadPromise: Promise<YTNamespace> | null = null;

function clearStaleApiLoad(expectedPromise?: Promise<YTNamespace>) {
  if (!expectedPromise || apiLoadPromise === expectedPromise) {
    apiLoadPromise = null;
  }
  const existing =
    typeof document !== 'undefined'
      ? document.querySelector(`script[src="${YT_IFRAME_API_SRC}"]`)
      : null;
  if (existing && !window.YT?.Player) {
    existing.remove();
  }
}

function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (apiLoadPromise) {
    return apiLoadPromise;
  }

  const promise = new Promise<YTNamespace>((resolve, reject) => {
    let settled = false;
    const prevReady = window.onYouTubeIframeAPIReady;

    const finishResolve = (yt: YTNamespace) => {
      if (settled) return;
      settled = true;
      resolve(yt);
    };

    const finishReject = (err: Error) => {
      if (settled) return;
      settled = true;
      clearStaleApiLoad(promise);
      reject(err);
    };

    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      if (window.YT?.Player) {
        finishResolve(window.YT);
      } else {
        finishReject(new Error('YouTube IFrame API failed to initialize'));
      }
    };

    const existing = document.querySelector(`script[src="${YT_IFRAME_API_SRC}"]`);
    if (existing) {
      // Remove any stalled script from a prior timed-out or failed load so retries can recover
      existing.remove();
    }

    const script = document.createElement('script');
    script.src = YT_IFRAME_API_SRC;
    script.async = true;
    script.onerror = () => {
      finishReject(new Error('Failed to load YouTube IFrame API'));
    };
    document.head.appendChild(script);
  });

  apiLoadPromise = promise;
  return promise;
}

/**
 * Pre-warms the YouTube IFrame API script ahead of playback so clicking Play
 * avoids the 2-3 second script-bootstrap waterfall.
 */
export function prewarmYouTubeApi(): void {
  if (typeof window === 'undefined') return;
  loadYouTubeIframeApi().catch(() => {
    // Ignore background prewarm failures; playback will retry or fall back
  });
}

// YT.PlayerState constants
const YT_STATE_ENDED = 0;
const YT_STATE_PLAYING = 1;
const YT_STATE_PAUSED = 2;
const PROGRESS_POLL_MS = 10000;
const LOAD_TIMEOUT_MS = 10000;

export const YouTubePlayer = forwardRef<YouTubePlayerHandle, YouTubePlayerProps>(
  function YouTubePlayer(
    {
      videoId,
      title,
      startSec = 0,
      autoplay = false,
      defaultPlaybackRate = 1.25,
      defaultVideoQuality = 'auto',
      onReady,
      onEnded,
      onPause,
      onProgress,
      onError,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const [playerReady, setPlayerReady] = useState(false);
    const initialStartRef = useRef(startSec);
    const initialAutoplayRef = useRef(autoplay);
    const defaultRateRef = useRef(defaultPlaybackRate);
    const defaultQualityRef = useRef(defaultVideoQuality);
    const onReadyRef = useRef(onReady);
    const onEndedRef = useRef(onEnded);
    const onPauseRef = useRef(onPause);
    const onProgressRef = useRef(onProgress);
    const onErrorRef = useRef(onError);

    defaultRateRef.current = defaultPlaybackRate;
    defaultQualityRef.current = defaultVideoQuality;
    onReadyRef.current = onReady;
    onEndedRef.current = onEnded;
    onPauseRef.current = onPause;
    onProgressRef.current = onProgress;
    onErrorRef.current = onError;

    useImperativeHandle(ref, () => ({
      seekTo(sec: number, shouldPlay = true) {
        const player = playerRef.current;
        if (!player) return;
        try {
          player.seekTo(Math.max(0, sec), true);
          if (shouldPlay) player.playVideo();
        } catch {
          // ignore if player is still initializing
        }
      },
      pauseVideo() {
        const player = playerRef.current;
        if (!player) return;
        try {
          player.pauseVideo?.();
        } catch {
          // ignore if player is still initializing
        }
      },
      getCurrentTime() {
        const player = playerRef.current;
        if (!player) return null;
        try {
          const t = player.getCurrentTime();
          return Number.isFinite(t) ? Math.floor(t) : null;
        } catch {
          return null;
        }
      },
      getDuration() {
        const player = playerRef.current;
        if (!player) return null;
        try {
          const d = player.getDuration();
          return Number.isFinite(d) && d > 0 ? Math.floor(d) : null;
        } catch {
          return null;
        }
      },
    }));

    useEffect(() => {
      setPlayerReady(false);
      let cancelled = false;
      let isReady = false;
      let fallbackMounted = false;
      let pollTimer: number | null = null;
      let loadTimer: number | null = null;
      const container = mountRef.current;
      if (!container) return;

      const clearLoadTimer = () => {
        if (loadTimer !== null) {
          window.clearTimeout(loadTimer);
          loadTimer = null;
        }
      };

      const stopPolling = () => {
        if (pollTimer !== null) {
          window.clearInterval(pollTimer);
          pollTimer = null;
        }
      };

      const destroyActivePlayer = () => {
        const p = playerRef.current;
        playerRef.current = null;
        if (p) {
          try {
            p.destroy();
          } catch {
            // ignore teardown errors
          }
        }
      };

      const mountFallbackIframe = () => {
        if (cancelled || fallbackMounted || !mountRef.current) return;
        fallbackMounted = true;
        destroyActivePlayer();
        const iframe = document.createElement('iframe');
        const vqParam =
          defaultQualityRef.current && defaultQualityRef.current !== 'auto'
            ? `&vq=${encodeURIComponent(defaultQualityRef.current)}`
            : '';
        iframe.src = `https://www.youtube-nocookie.com/embed/${videoId}?start=${Math.max(0, Math.floor(initialStartRef.current))}&autoplay=${initialAutoplayRef.current ? 1 : 0}&rel=0&modestbranding=1&playsinline=1${vqParam}`;
        iframe.title = title;
        iframe.setAttribute(
          'allow',
          'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
        );
        iframe.setAttribute('allowfullscreen', '');
        mountRef.current.innerHTML = '';
        mountRef.current.appendChild(iframe);
        setPlayerReady(true);
      };

      const emitProgress = (player: YTPlayerInstance) => {
        if (!onProgressRef.current) return;
        try {
          const t = player.getCurrentTime();
          const d = player.getDuration();
          if (Number.isFinite(t)) {
            onProgressRef.current(Math.max(0, Math.floor(t)), Number.isFinite(d) && d > 0 ? Math.floor(d) : 0);
          }
        } catch {
          // ignore cross-origin read failures
        }
      };

      // Clear any leftover node before mounting a fresh player for this videoId
      container.innerHTML = '';
      const targetEl = document.createElement('div');
      container.appendChild(targetEl);

      const pendingApi = loadYouTubeIframeApi();

      loadTimer = window.setTimeout(() => {
        if (cancelled || isReady || fallbackMounted) return;
        clearStaleApiLoad(pendingApi);
        mountFallbackIframe();
        onErrorRef.current?.('timeout');
      }, LOAD_TIMEOUT_MS);

      pendingApi
        .then((YT) => {
          if (cancelled || fallbackMounted || playerRef.current || !mountRef.current) return;
          const player = new YT.Player(targetEl, {
            host: 'https://www.youtube-nocookie.com',
            videoId,
            width: '100%',
            height: '100%',
            playerVars: {
              start: Math.max(0, Math.floor(initialStartRef.current)),
              autoplay: initialAutoplayRef.current ? 1 : 0,
              rel: 0,
              modestbranding: 1,
              playsinline: 1,
              ...(defaultQualityRef.current && defaultQualityRef.current !== 'auto'
                ? { vq: defaultQualityRef.current }
                : {}),
            },
            events: {
              onReady(event) {
                if (cancelled || fallbackMounted) return;
                isReady = true;
                clearLoadTimer();
                setPlayerReady(true);
                try {
                  const available = event.target.getAvailablePlaybackRates?.() ?? [];
                  const desired = defaultRateRef.current;
                  if (available.includes(desired)) {
                    event.target.setPlaybackRate(desired);
                  } else if (available.length > 0) {
                    const closest = available.reduce((prev, curr) =>
                      Math.abs(curr - desired) < Math.abs(prev - desired) ? curr : prev
                    );
                    event.target.setPlaybackRate(closest);
                  }
                  if (defaultQualityRef.current && defaultQualityRef.current !== 'auto') {
                    event.target.setPlaybackQuality?.(defaultQualityRef.current);
                  }
                  const iframe = container.querySelector('iframe');
                  if (iframe) {
                    iframe.title = title;
                    iframe.setAttribute(
                      'allow',
                      'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
                    );
                    iframe.setAttribute('allowfullscreen', '');
                  }
                } catch {
                  // ignore rate/attribute failures from cross-origin player
                }
                onReadyRef.current?.();
              },
              onError() {
                if (cancelled) return;
                clearLoadTimer();
                setPlayerReady(true);
                onErrorRef.current?.('error');
              },
              onStateChange(event) {
                if (cancelled || fallbackMounted) return;
                if (event.data === YT_STATE_PLAYING) {
                  setPlayerReady(true);
                  stopPolling();
                  emitProgress(event.target);
                  pollTimer = window.setInterval(() => {
                    if (!cancelled && !fallbackMounted) emitProgress(event.target);
                  }, PROGRESS_POLL_MS);
                } else if (event.data === YT_STATE_PAUSED) {
                  stopPolling();
                  emitProgress(event.target);
                  if (onPauseRef.current) {
                    try {
                      const t = event.target.getCurrentTime();
                      const d = event.target.getDuration();
                      if (Number.isFinite(t)) {
                        onPauseRef.current(
                          Math.max(0, Math.floor(t)),
                          Number.isFinite(d) && d > 0 ? Math.floor(d) : 0
                        );
                      }
                    } catch {
                      // ignore cross-origin read failures
                    }
                  }
                } else if (event.data === YT_STATE_ENDED) {
                  stopPolling();
                  emitProgress(event.target);
                  onEndedRef.current?.();
                } else {
                  stopPolling();
                }
              },
            },
          });
          playerRef.current = player;
        })
        .catch(() => {
          // If the IFrame API fails to load, report error and fall back to a plain youtube-nocookie iframe
          if (cancelled || fallbackMounted || !mountRef.current) return;
          clearLoadTimer();
          mountFallbackIframe();
          onErrorRef.current?.('error');
        });

      return () => {
        cancelled = true;
        clearLoadTimer();
        stopPolling();
        destroyActivePlayer();
      };
    }, [videoId, title]);

    return (
      <div style={{ position: 'relative', width: '100%', height: '100%', background: '#090d16' }}>
        <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
        {!playerReady && (
          <div
            role="status"
            aria-label="Loading video player"
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              background: '#090d16',
              pointerEvents: 'none',
            }}
          >
            <img
              src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
              alt=""
              width={480}
              height={360}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                opacity: 0.42,
              }}
            />
            <span
              style={{
                position: 'relative',
                zIndex: 1,
                padding: '7px 14px',
                borderRadius: 999,
                background: 'rgba(9, 13, 22, 0.85)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                color: '#f8fafc',
                fontSize: '0.84rem',
                fontWeight: 600,
              }}
            >
              Starting video…
            </span>
          </div>
        )}
      </div>
    );
  }
);
