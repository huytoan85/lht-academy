"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Maximize,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";

interface VideoPlayerProps {
  courseId: string;
  lessonId: string;
  playbackUrl: string;
  mode?: "iframe" | "html5";
  notice?: string | null;
  initialPositionSeconds: number;
  initialWatchedSeconds: number;
  durationSeconds: number;
  initialCompleted: boolean;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export function VideoPlayer({
  courseId,
  lessonId,
  playbackUrl,
  mode = "html5",
  notice,
  initialPositionSeconds,
  initialWatchedSeconds,
  durationSeconds,
  initialCompleted,
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const maxWatchedRef = useRef<number>(initialWatchedSeconds);
  const lastSavedAtRef = useRef<number>(0);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [currentTime, setCurrentTime] = useState(initialPositionSeconds);
  const [duration, setDuration] = useState(durationSeconds);
  const [isCompleted, setIsCompleted] = useState(initialCompleted);
  const [watchedSeconds, setWatchedSeconds] = useState(initialWatchedSeconds);
  const [embedError, setEmbedError] = useState(false);

  const saveProgress = useCallback(
    async (pos: number, watched: number) => {
      try {
        const res = await fetch("/api/lms/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            courseId,
            lessonId,
            lastPositionSeconds: Math.floor(pos),
            watchedSeconds: Math.floor(watched),
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.isCompleted) {
            setIsCompleted(true);
          }
        }
      } catch {
        // Silent retry on next interval
      }
    },
    [courseId, lessonId]
  );

  useEffect(() => {
    if (mode !== "html5") return;
    const video = videoRef.current;
    if (!video) return;

    const handleLoaded = () => {
      if (video.duration && !Number.isNaN(video.duration)) {
        setDuration(Math.floor(video.duration));
      }
      if (
        initialPositionSeconds > 0 &&
        initialPositionSeconds < (video.duration || Infinity)
      ) {
        video.currentTime = initialPositionSeconds;
      }
    };

    video.addEventListener("loadedmetadata", handleLoaded);
    return () => video.removeEventListener("loadedmetadata", handleLoaded);
  }, [initialPositionSeconds, mode]);

  if (mode === "iframe") {
    return (
      <div className="space-y-3">
        <div
          ref={containerRef}
          className="relative aspect-video w-full overflow-hidden rounded-2xl border border-[#102B50]/20 bg-[#07172B] shadow-xl"
        >
          {embedError ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-white">
              <AlertCircle className="h-8 w-8 text-[#D6B15E]" />
              <p className="text-sm font-bold">
                Video hiện không thể phát nhúng.
              </p>
              <p className="max-w-md text-xs text-white/75">
                {notice ||
                  "Vui lòng kiểm tra quyền chia sẻ video (YouTube Unlisted/Public hoặc Google Drive bật quyền xem cho người có đường liên kết)."}
              </p>
            </div>
          ) : (
            <iframe
              src={playbackUrl}
              title="Trình phát video bài giảng LHT ACADEMY"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              onError={() => setEmbedError(true)}
              className="h-full w-full border-0"
            />
          )}
        </div>

        {notice && (
          <div className="flex items-start gap-2 rounded-xl border border-[#43C8F5]/30 bg-[#43C8F5]/10 px-4 py-2.5 text-xs text-[#07172B]">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#102B50] mt-0.5" />
            <span>{notice}</span>
          </div>
        )}
      </div>
    );
  }

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play();
      setPlaying(true);
    } else {
      video.pause();
      setPlaying(false);
      saveProgress(video.currentTime, maxWatchedRef.current);
    }
  }

  function handleTimeUpdate() {
    const video = videoRef.current;
    if (!video) return;
    const nowTime = Math.floor(video.currentTime);
    setCurrentTime(nowTime);

    if (nowTime > maxWatchedRef.current) {
      maxWatchedRef.current = nowTime;
      setWatchedSeconds(nowTime);
    }

    const nowMs = Date.now();
    if (nowMs - lastSavedAtRef.current >= 10000) {
      lastSavedAtRef.current = nowMs;
      saveProgress(nowTime, maxWatchedRef.current);
    }
  }

  function handleEnded() {
    const video = videoRef.current;
    if (!video) return;
    setPlaying(false);
    const endPos = Math.floor(video.duration || currentTime);
    maxWatchedRef.current = Math.max(maxWatchedRef.current, endPos);
    setWatchedSeconds(maxWatchedRef.current);
    saveProgress(endPos, maxWatchedRef.current);
  }

  function handleSeek(e: React.ChangeEvent<HTMLInputElement>) {
    const video = videoRef.current;
    if (!video) return;
    const nextTime = Number(e.target.value);
    video.currentTime = nextTime;
    setCurrentTime(nextTime);
  }

  function handleVolumeChange(e: React.ChangeEvent<HTMLInputElement>) {
    const video = videoRef.current;
    if (!video) return;
    const nextVol = Number(e.target.value);
    video.volume = nextVol;
    video.muted = nextVol === 0;
    setVolume(nextVol);
    setMuted(nextVol === 0);
  }

  function toggleMute() {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  }

  function changeSpeed(rate: number) {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = rate;
    setPlaybackRate(rate);
  }

  function toggleFullscreen() {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      el.requestFullscreen?.();
    }
  }

  function formatTime(sec: number) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  }

  const watchedPct =
    duration > 0 ? Math.min(100, Math.round((watchedSeconds / duration) * 100)) : 0;

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        className="relative overflow-hidden rounded-2xl bg-[#07172B] shadow-xl border border-[#102B50]/20"
      >
        <video
          ref={videoRef}
          src={playbackUrl}
          playsInline
          onClick={togglePlay}
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleEnded}
          className="aspect-video w-full bg-black cursor-pointer"
        />

        <div className="bg-[#07172B]/95 px-4 py-3 text-white space-y-2">
          <input
            type="range"
            min={0}
            max={Math.max(1, duration)}
            value={Math.min(currentTime, Math.max(1, duration))}
            onChange={handleSeek}
            aria-label="Thanh thời gian video"
            className="h-1.5 w-full accent-[#43C8F5] cursor-pointer"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? "Tạm dừng" : "Phát video"}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#43C8F5] text-[#07172B] hover:bg-[#5fd3f8] cursor-pointer"
              >
                {playing ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </button>

              <span className="text-xs font-mono text-white/85">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>

              <div className="hidden sm:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label="Âm lượng"
                  className="text-white/80 hover:text-white cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={handleVolumeChange}
                  aria-label="Điều chỉnh âm lượng"
                  className="w-16 accent-[#43C8F5] cursor-pointer"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center rounded-lg bg-white/10 p-0.5">
                {SPEEDS.map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => changeSpeed(spd)}
                    className={`rounded-md px-2 py-1 text-[11px] font-bold cursor-pointer ${
                      playbackRate === spd
                        ? "bg-[#43C8F5] text-[#07172B]"
                        : "text-white/75 hover:text-white"
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label="Toàn màn hình"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <Maximize className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#102B50]/10 bg-white px-4 py-2.5 text-xs text-[#102B50]/80">
        <span>
          Đã xem: <strong>{watchedPct}%</strong> (Hệ thống tự động ghi nhận hoàn
          thành khi đạt ≥ 80% thời lượng)
        </span>
        {isCompleted && (
          <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            Đã hoàn thành bài học
          </span>
        )}
      </div>
    </div>
  );
}
