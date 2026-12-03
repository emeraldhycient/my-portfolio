// Portable Text components for journal media: images, YouTube videos and tables.
// Plain HTML strings for @portabletext/to-html, which drops block types it has no component for.
import {escapeHTML as esc} from "@portabletext/to-html";

const cdn = "https://cdn.sanity.io/images/uin9wku4/production/";
const widths = [700, 1050, 1400, 2100];

// "image-<hash>-<w>x<h>-<ext>" → file name and intrinsic size, so the page reserves space before the image loads.
export function imageAsset(ref) {
  const match = /^image-([a-f\d]+)-(\d+)x(\d+)-(\w+)$/.exec(ref || "");
  return match ? {file: `${match[1]}-${match[2]}x${match[3]}.${match[4]}`, width: +match[2], height: +match[3]} : null;
}

// Same rule as the Studio's validation: watch, youtu.be, embed and shorts links.
export function youtubeId(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^(www|m)\./, "");
    const id = host === "youtu.be" ? u.pathname.slice(1)
      : host === "youtube.com" || host === "youtube-nocookie.com"
        ? u.searchParams.get("v") || u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1] : null;
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

const caption = text => text ? `<figcaption>${esc(text)}</figcaption>` : "";
const numeric = text => /^[\d\s.,%+×→−–-]+$/.test(text) && /\d/.test(text);

function image({value}) {
  const asset = imageAsset(value?.asset?._ref);
  if (!asset) return "";
  const url = w => `${cdn}${asset.file}?w=${w}&fit=max&auto=format`;
  const sizes = widths.filter(w => w < asset.width);
  const srcset = [...sizes, asset.width].map(w => `${url(w)} ${w}w`).join(", ");
  return `<figure class="article-figure"><a href="${cdn}${asset.file}" target="_blank" rel="noopener">`
    + `<img src="${url(Math.min(1400, asset.width))}" srcset="${srcset}" sizes="(min-width: 760px) 680px, 100vw"`
    + ` width="${asset.width}" height="${asset.height}" alt="${esc(value.alt || "")}" loading="lazy" decoding="async"></a>`
    + caption(value.caption) + "</figure>";
}

function youtube({value}) {
  const id = youtubeId(value?.url);
  if (!id) return "";
  const title = value.caption || "YouTube video";
  return `<figure class="article-figure article-video"><div class="video-frame">`
    + `<iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(title)}" loading="lazy"`
    + ` allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>`
    + `<figcaption>${value.caption ? esc(value.caption) + " " : ""}<a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Watch on YouTube</a></figcaption></figure>`;
}

function table({value}) {
  const rows = (value?.rows || []).map(row => (row?.cells || []).map(cell => String(cell ?? "")));
  if (rows.length < 2) return "";
  const [head, ...body] = rows;
  // A column of numbers is right-aligned, its header included, so digits line up.
  const numbers = head.map((_, i) => body.every(row => numeric(row[i] ?? "")));
  const cell = (tag, text, i, attrs = "") => `<${tag}${attrs}${numbers[i] ? ' class="num"' : ""}>${esc(text)}</${tag}>`;
  return `<div class="article-table" role="region" aria-label="${esc(head.join(", "))}" tabindex="0"><table>`
    + `<thead><tr>${head.map((text, i) => cell("th", text, i, ' scope="col"')).join("")}</tr></thead>`
    + `<tbody>${body.map(row => `<tr>${row.map((text, i) => cell("td", text, i)).join("")}</tr>`).join("")}</tbody></table></div>`;
}

export const mediaComponents = {types: {image, youtube, table}};
