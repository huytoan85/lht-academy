import type { VideoProvider } from "./types";

export interface ParsedVideoUrl {
  provider: VideoProvider;
  embedUrl: string;
  assetId: string;
  thumbnailUrl: string | null;
  mode: "iframe" | "html5";
  isValid: boolean;
  notice?: string;
}

export interface ResolvedVideoSource {
  provider: VideoProvider;
  playbackUrl: string;
  mode: "iframe" | "html5";
  isHls: boolean;
  notice?: string;
}

/**
 * Extracts YouTube video ID from standard watch, youtu.be, shorts, or embed URLs.
 */
export function extractYouTubeId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      if (url.pathname === "/watch") {
        const v = url.searchParams.get("v");
        return v && /^[a-zA-Z0-9_-]{6,20}$/.test(v) ? v : null;
      }
      const parts = url.pathname.split("/").filter(Boolean);
      if (
        parts.length >= 2 &&
        (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live")
      ) {
        return /^[a-zA-Z0-9_-]{6,20}$/.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Extracts Google Drive file ID from /file/d/<ID>/..., /open?id=<ID>, or /uc?id=<ID>.
 */
export function extractGoogleDriveId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.toLowerCase();
    if (!host.includes("drive.google.com") && !host.includes("docs.google.com")) {
      return null;
    }

    const fileMatch = url.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch?.[1]) return fileMatch[1];

    const idParam = url.searchParams.get("id");
    if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) return idParam;
  } catch {
    return null;
  }
  return null;
}

/**
 * Auto-detects video provider and returns normalized embed URL & thumbnail.
 */
export function parseVideoUrl(
  rawUrl: string,
  preferredProvider?: VideoProvider | null
): ParsedVideoUrl {
  const clean = rawUrl.trim();
  if (!clean) {
    return {
      provider: preferredProvider ?? "youtube",
      embedUrl: "",
      assetId: "",
      thumbnailUrl: null,
      mode: "iframe",
      isValid: false,
      notice: "Vui lòng nhập URL video.",
    };
  }

  const ytId = extractYouTubeId(clean);
  if (ytId) {
    return {
      provider: "youtube",
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1`,
      assetId: ytId,
      thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
      mode: "iframe",
      isValid: true,
    };
  }

  const gdId = extractGoogleDriveId(clean);
  if (gdId) {
    return {
      provider: "google_drive",
      embedUrl: `https://drive.google.com/file/d/${gdId}/preview`,
      assetId: gdId,
      thumbnailUrl: null,
      mode: "iframe",
      isValid: true,
      notice:
        "Google Drive yêu cầu file được bật quyền chia sẻ (Bất kỳ ai có đường liên kết đều có thể xem) để phát nhúng.",
    };
  }

  if (preferredProvider === "mux") {
    const url = clean.startsWith("http")
      ? clean
      : `https://stream.mux.com/${clean}.m3u8`;
    return {
      provider: "mux",
      embedUrl: url,
      assetId: clean,
      thumbnailUrl: null,
      mode: "html5",
      isValid: true,
    };
  }

  if (clean.startsWith("http://") || clean.startsWith("https://")) {
    return {
      provider: preferredProvider ?? "direct",
      embedUrl: clean,
      assetId: clean,
      thumbnailUrl: null,
      mode: "html5",
      isValid: true,
    };
  }

  return {
    provider: preferredProvider ?? "youtube",
    embedUrl: "",
    assetId: "",
    thumbnailUrl: null,
    mode: "iframe",
    isValid: false,
    notice:
      "URL video chưa đúng định dạng YouTube, Google Drive hoặc link MP4/HLS hợp lệ.",
  };
}

/**
 * Resolves playback URL server-side ONLY after verifying user entitlement.
 */
export function resolveVideoPlaybackSource(
  provider: VideoProvider | null,
  videoUrlOrPlaybackId: string | null
): ResolvedVideoSource | null {
  if (!videoUrlOrPlaybackId) return null;
  const cleanId = videoUrlOrPlaybackId.trim();
  if (!cleanId) return null;

  if (provider === "youtube" || extractYouTubeId(cleanId)) {
    const parsed = parseVideoUrl(cleanId, "youtube");
    if (!parsed.isValid) return null;
    return {
      provider: "youtube",
      playbackUrl: parsed.embedUrl,
      mode: "iframe",
      isHls: false,
    };
  }

  if (provider === "google_drive" || extractGoogleDriveId(cleanId)) {
    const parsed = parseVideoUrl(cleanId, "google_drive");
    if (!parsed.isValid) return null;
    return {
      provider: "google_drive",
      playbackUrl: parsed.embedUrl,
      mode: "iframe",
      isHls: false,
      notice: parsed.notice,
    };
  }

  if (provider === "mux") {
    const url = cleanId.startsWith("http")
      ? cleanId
      : `https://stream.mux.com/${cleanId}.m3u8`;
    return { provider, playbackUrl: url, mode: "html5", isHls: true };
  }

  if (provider === "bunny_stream") {
    if (cleanId.startsWith("http")) {
      return {
        provider,
        playbackUrl: cleanId,
        mode: "html5",
        isHls: cleanId.includes(".m3u8"),
      };
    }
    const cdnHost = process.env.BUNNY_STREAM_CDN_HOST;
    if (!cdnHost) return null;
    return {
      provider,
      playbackUrl: `https://${cdnHost}/${cleanId}/playlist.m3u8`,
      mode: "html5",
      isHls: true,
    };
  }

  if (provider === "cloudflare_stream") {
    if (cleanId.startsWith("http")) {
      return {
        provider,
        playbackUrl: cleanId,
        mode: "html5",
        isHls: cleanId.includes(".m3u8"),
      };
    }
    const customerCode = process.env.CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN;
    if (!customerCode) return null;
    return {
      provider,
      playbackUrl: `https://customer-${customerCode}.cloudflarestream.com/${cleanId}/manifest/video.m3u8`,
      mode: "html5",
      isHls: true,
    };
  }

  return {
    provider: "direct",
    playbackUrl: cleanId,
    mode: "html5",
    isHls: cleanId.includes(".m3u8"),
  };
}
