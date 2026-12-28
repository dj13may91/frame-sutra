// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { YouTubePlayer } from './YouTubePlayer';

const YT_SCRIPT_SELECTOR = 'script[src="https://www.youtube.com/iframe_api"]';

describe('YouTubePlayer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    delete window.YT;
    delete window.onYouTubeIframeAPIReady;
    document.querySelectorAll(YT_SCRIPT_SELECTOR).forEach((el) => el.remove());
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    delete window.YT;
    delete window.onYouTubeIframeAPIReady;
    document.querySelectorAll(YT_SCRIPT_SELECTOR).forEach((el) => el.remove());
  });

  it('mounts a fallback iframe on timeout, prevents duplicate init, and lets a later instance recover', async () => {
    const onError1 = vi.fn();
    const { container, unmount } = render(
      <YouTubePlayer videoId="vid1" title="Lesson 1" startSec={30} onError={onError1} />
    );

    expect(document.querySelectorAll(YT_SCRIPT_SELECTOR)).toHaveLength(1);

    // Timeout before API script finishes loading
    act(() => {
      vi.advanceTimersByTime(10000);
    });

    expect(onError1).toHaveBeenCalledWith('timeout');
    const fallbackIframe = container.querySelector('iframe');
    expect(fallbackIframe).not.toBeNull();
    expect(fallbackIframe?.getAttribute('src')).toContain('https://www.youtube-nocookie.com/embed/vid1?start=30');
    // Stalled script was cleaned up so a future instance can retry
    expect(document.querySelectorAll(YT_SCRIPT_SELECTOR)).toHaveLength(0);

    // Even if the late API callback fires now, no duplicate YT.Player should be created for instance 1
    const playerCtor = vi.fn();
    window.YT = {
      Player: playerCtor as unknown as NonNullable<typeof window.YT>['Player'],
    };
    await act(async () => {
      window.onYouTubeIframeAPIReady?.();
      await Promise.resolve();
    });
    expect(playerCtor).not.toHaveBeenCalled();
    expect(container.querySelectorAll('iframe')).toHaveLength(1);

    unmount();

    // Subsequent player instance recovers cleanly using the now-available API
    const onReady2 = vi.fn();
    const playerCtor2 = vi.fn().mockImplementation(function (_el, config) {
      config.events?.onReady?.({
        target: {
          destroy: vi.fn(),
          seekTo: vi.fn(),
          playVideo: vi.fn(),
          getCurrentTime: () => 0,
          getDuration: () => 120,
          getPlayerState: () => 1,
          getAvailablePlaybackRates: () => [1, 1.25],
          setPlaybackRate: vi.fn(),
        },
      });
      return { destroy: vi.fn() };
    });
    window.YT = { Player: playerCtor2 as unknown as NonNullable<typeof window.YT>['Player'] };

    render(<YouTubePlayer videoId="vid2" title="Lesson 2" onReady={onReady2} />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(playerCtor2).toHaveBeenCalledTimes(1);
    expect(onReady2).toHaveBeenCalledTimes(1);
  });

  it('recovers after script onerror and missing YT.Player initialization', async () => {
    const onError1 = vi.fn();
    const { container, unmount } = render(
      <YouTubePlayer videoId="vidA" title="Lesson A" onError={onError1} />
    );

    const script1 = document.querySelector(YT_SCRIPT_SELECTOR) as HTMLScriptElement;
    expect(script1).not.toBeNull();

    // Trigger script load error -> should clear cache and mount fallback iframe
    await act(async () => {
      script1.dispatchEvent(new Event('error'));
      await Promise.resolve();
    });

    expect(onError1).toHaveBeenCalledWith('error');
    expect(container.querySelector('iframe')?.getAttribute('src')).toContain('/embed/vidA');
    expect(document.querySelectorAll(YT_SCRIPT_SELECTOR)).toHaveLength(0);

    unmount();

    // Second instance triggers a fresh script tag instead of reusing the rejected promise
    const onError2 = vi.fn();
    const onReady2 = vi.fn();
    render(<YouTubePlayer videoId="vidB" title="Lesson B" onError={onError2} onReady={onReady2} />);

    const script2 = document.querySelector(YT_SCRIPT_SELECTOR);
    expect(script2).not.toBeNull();

    const playerCtor = vi.fn().mockImplementation(function (_el, config) {
      config.events?.onError?.({ data: 2, target: {} });
      config.events?.onReady?.({
        target: {
          destroy: vi.fn(),
          seekTo: vi.fn(),
          playVideo: vi.fn(),
          getCurrentTime: () => 0,
          getDuration: () => 60,
          getPlayerState: () => 1,
          getAvailablePlaybackRates: () => [1, 1.25],
          setPlaybackRate: vi.fn(),
        },
      });
      return { destroy: vi.fn() };
    });

    await act(async () => {
      window.YT = { Player: playerCtor as unknown as NonNullable<typeof window.YT>['Player'] };
      window.onYouTubeIframeAPIReady?.();
      await Promise.resolve();
    });

    expect(playerCtor).toHaveBeenCalledTimes(1);
    expect(onError2).toHaveBeenCalledWith('error');
    expect(onReady2).toHaveBeenCalledTimes(1);
  });
});
