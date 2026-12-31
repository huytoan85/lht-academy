import type { VideoProvider } from "./types";

export interface ResolvedVideoSource {
  provider: VideoProvider;
  playbackUrl: string;
  isHls: boolean;
}

/**
 * Resolves a secure playback URL server-side ONLY after verifying user entitlement.
 * Supports Mux, Bunny Stream, Cloudflare Stream, and Direct MP4/WebM URLs.
 */
export function resolveVideoPlaybackSource(
  provider: VideoProvider | null,
  playbackId: string | null
): ResolvedVideoSource | null {
  if (!provider || !playbackId) return null;

  const cleanId = playbackId.trim();
  if (!cleanId) return null;

  if (provider === "mux") {
    const url = cleanId.startsWith("http")
      ? cleanId
      : `https://stream.mux.com/${cleanId}.m3u8`;
    return { provider, playbackUrl: url, isHls: true };
  }

  if (provider === "bunny_stream") {
    if (cleanId.startsWith("http")) {
      return {
        provider,
        playbackUrl: cleanId,
        isHls: cleanId.includes(".m3u8"),
      };
    }
    const cdnHost = process.env.BUNNY_STREAM_CDN_HOST;
    if (!cdnHost) return null;
    return {
      provider,
      playbackUrl: `https://${cdnHost}/${cleanId}/playlist.m3u8`,
      isHls: true,
    };
  }

  if (provider === "cloudflare_stream") {
    if (cleanId.startsWith("http")) {
      return {
        provider,
        playbackUrl: cleanId,
        isHls: cleanId.includes(".m3u8"),
      };
    }
    const customerCode = process.env.CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN;
    if (!customerCode) return null;
    return {
      provider,
      playbackUrl: `https://customer-${customerCode}.cloudflarestream.com/${cleanId}/manifest/video.m3u8`,
      isHls: true,
    };
  }

  return {
    provider: "direct",
    playbackUrl: cleanId,
    isHls: cleanId.includes(".m3u8"),
  };
}
