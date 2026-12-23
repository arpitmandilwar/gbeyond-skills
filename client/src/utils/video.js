const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID = /^\d{6,12}$/;

// Decides how a lesson's video link is shown. It never claims a video exists when there is
// no valid link.
//   { type: "embed", src }  a YouTube or Vimeo link, shown in a player on the page
//   { type: "link", href }  any other web link, opened on its own site
//   null                    no usable link
export function getVideo(rawUrl) {
  if (typeof rawUrl !== "string" || rawUrl.trim() === "") return null;

  let url;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "");

  let youtubeId = "";
  if (host === "youtu.be") {
    youtubeId = url.pathname.slice(1).split("/")[0];
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") youtubeId = url.searchParams.get("v") ?? "";
    else {
      const match = url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/);
      if (match) youtubeId = match[1];
    }
  }
  if (YOUTUBE_ID.test(youtubeId)) {
    return { type: "embed", src: `https://www.youtube-nocookie.com/embed/${youtubeId}` };
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const match = url.pathname.match(/(?:^\/video\/|^\/)(\d+)/);
    if (match && VIMEO_ID.test(match[1])) {
      return { type: "embed", src: `https://player.vimeo.com/video/${match[1]}` };
    }
  }

  return { type: "link", href: url.href };
}