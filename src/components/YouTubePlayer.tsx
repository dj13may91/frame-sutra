import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface YouTubePlayerHandle {
  seekTo: (sec: number, autoplay?: boolean) => void;
  getCurrentTime: () => number | null;
  getDuration: () => number | null;
}

interface YouTubePlayerProps {
  videoId: string;
  title: string;
  startSec?: number;
  autoplay?: boolean;
  defaultPlaybackRate?: number;
  onEnded?: () => void;
  onPause?: (currentTime: number, duration: number) => void;
  onProgress?: (currentTime: number, duration: number) => void;
  onError?: (reason: 'error' | 'timeout') => void;
}

interface YTPlayerInstance {
  destroy: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  playVideo: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  getAvailablePlaybackRates: () => number[];
  setPlaybackRate: (suggestedRate: number) => void;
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

let apiLoadPromise: Promise<YTNamespace> | null = null;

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

  apiLoadPromise = new Promise<YTNamespace>((resolve, reject) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YouTube IFrame API failed to initialize'));
      }
    };

    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        apiLoadPromise = null;
        reject(new Error('Failed to load YouTube IFrame API'));
      };
      document.head.appendChild(script);
    }
  });

  return apiLoadPromise;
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
      onEnded,
      onPause,
      onProgress,
      onError,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const initialStartRef = useRef(startSec);
    const initialAutoplayRef = useRef(autoplay);
    const defaultRateRef = useRef(defaultPlaybackRate);
    const onEndedRef = useRef(onEnded);
    const onPauseRef = useRef(onPause);
    const onProgressRef = useRef(onProgress);
    const onErrorRef = useRef(onError);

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
      let cancelled = false;
      let isReady = false;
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

      loadTimer = window.setTimeout(() => {
        if (!cancelled && !isReady) {
          onErrorRef.current?.('timeout');
        }
      }, LOAD_TIMEOUT_MS);

      loadYouTubeIframeApi()
        .then((YT) => {
          if (cancelled || !mountRef.current) return;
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
            },
            events: {
              onReady(event) {
                if (cancelled) return;
                isReady = true;
                clearLoadTimer();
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
              },
              onError() {
                if (cancelled) return;
                clearLoadTimer();
                onErrorRef.current?.('error');
              },
              onStateChange(event) {
                if (cancelled) return;
                if (event.data === YT_STATE_PLAYING) {
                  stopPolling();
                  emitProgress(event.target);
                  pollTimer = window.setInterval(() => {
                    if (!cancelled) emitProgress(event.target);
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
          if (cancelled || !mountRef.current) return;
          clearLoadTimer();
          onErrorRef.current?.('error');
          const iframe = document.createElement('iframe');
          iframe.src = `https://www.youtube-nocookie.com/embed/${videoId}?start=${Math.max(0, Math.floor(initialStartRef.current))}&autoplay=${initialAutoplayRef.current ? 1 : 0}&rel=0&modestbranding=1&playsinline=1`;
          iframe.title = title;
          iframe.setAttribute(
            'allow',
            'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
          );
          iframe.setAttribute('allowfullscreen', '');
          mountRef.current.innerHTML = '';
          mountRef.current.appendChild(iframe);
        });

      return () => {
        cancelled = true;
        clearLoadTimer();
        stopPolling();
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
    }, [videoId, title]);

    return <div ref={mountRef} style={{ width: '100%', height: '100%' }} />;
  }
);
