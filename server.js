const express = require("express");
const { Readable } = require("node:stream");

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 8080;
const PIXELDRAIN_ID = "CEG3sGRE";
const PIXELDRAIN_API = `https://pixeldrain.net/api/filesystem/${PIXELDRAIN_ID}`;
const CACHE_TTL = 10 * 60 * 1000;

const showDescription =
  "Naruto Uzumaki is a young ninja with a dream of becoming Hokage. NaruCannon Recut presents the story in a streamlined format, cutting filler, excessive recaps and unnecessary repetition while keeping the main story intact.";

let discoveryCache = [];
let discoveryCacheTime = 0;
let discoveryPromise = null;
const thumbnailCache = new Map();

const season1Titles = [
  "The Beginning", "Konohamaru", "Start of Team 7", "Bell Test",
  "Team 7's First Mission", "Zabuza Introduction", "Team 7 Fight Zabuza",
  "Tree Climbing", "Haku Introduction", "Sasuke Fights Haku",
  "The Nine-Tails", "Haku's Sacrifice", "The Demon in the Snow"
];

const season1Dates = [
  "2002-10-03", "2002-10-10", "2002-10-17", "2002-10-24",
  "2002-10-31", "2002-11-14", "2002-11-21", "2002-12-05",
  "2002-12-19", "2002-12-26", "2003-01-30", "2003-02-06",
  "2003-02-13"
];

const season2Titles = [
  "The Chunin Exams Begin", "Rock Lee vs Sasuke", "Genin Takedown",
  "Start Your Engines", "The Tenth Question: All or Nothing!",
  "The Chunin Exam Stage 2: The Forest of Death",
  "Eat or Be Eaten: Panic in the Forest", "Introduction of Orochimaru",
  "Bushy Brow's Pledge: Undying Love and Protection!", "Sakura Blossoms!",
  "Clone Counter Attack!", "Surviving the Cut", "Sasuke vs Yoro",
  "Kakashi and Orochimaru: Face to Face",
  "Kunoichi Rumble: The Rivals Get Serious!", "Sakura vs Ino",
  "Akamaru Unleashed! Who's Top Dog now?",
  "Byakugan Battle: Hinata Grows Bold!",
  "Gaara vs. Rock Lee: The Power of Youth Explodes!",
  "A Shadow in Darkness: Danger Approaches Sasuke",
  "Ebisu Returns: Naruto's Toughest Training Yet!",
  "Long Time No See: Jiraiya Returns",
  "The Summoning Jutsu: Wisdom of the Pervy Sage!",
  "Naruto Meets the Nine-Tails", "Gaara's Bloodlust",
  "Byakugan vs Shadow Clone Technique", "Ultimate Defense: Zero Blind Spot!",
  "Shikamaru vs. Temari: The Battle of Wits", "Sasuke's Inner Strength",
  "Sasuke's New Technique", "Orochimaru Threatens the Third Hokage",
  "Tracking the Enemy", "Hiruzen's Past",
  "Forbidden Secret Technique: Reaper Death Seal!",
  "Sasuke's Decision: Pushed To The Edge!",
  "The Two Faces of Gaara: Light vs Darkness",
  "Gaara Becomes the Sand Monster", "Third Hokage Forever"
];

const season2Dates = [
  "2003-02-27", "2003-03-06", "2003-03-13", "2003-03-20",
  "2003-04-03", "2003-04-17", "2003-04-24", "2003-05-08",
  "2003-05-15", "2003-05-22", "2003-06-19", "2003-06-26",
  "2003-07-10", "2003-07-17", "2003-07-24", "2003-07-31",
  "2003-08-14", "2003-08-28", "2003-09-11", "2003-10-02",
  "2003-10-09", "2003-10-16", "2003-10-23", "2003-11-06",
  "2003-11-20", "2003-12-04", "2003-12-11", "2004-01-15",
  "2004-01-22", "2004-02-05", "2004-02-12", "2004-02-26",
  "2004-03-04", "2004-03-18", "2004-04-01", "2004-04-15",
  "2004-04-29", "2004-05-06"
];

const thumbnails = {
  "narucannon:1:1": "https://www.animehistory.org/uploads/screencaps/naruto-episode-001-enter-naruto-uzumaki_/cap_12-30_e97c.jpg",
  "narucannon:1:2": "https://www.animehistory.org/uploads/screencaps/naruto-episode-002-my-name-is-konohamaru_/cap_18-31_c2f5.jpg",
  "narucannon:1:3": "https://www.animehistory.org/uploads/screencaps/naruto-episode-003-sasuke-and-sakura-friends-or-foes/cap_02-54_323c.jpg",
  "narucannon:1:4": "https://www.animehistory.org/uploads/screencaps/naruto-episode-004-pass-or-fail-survival-test/cap_10-31_dc11.jpg",
  "narucannon:1:5": "https://www.animehistory.org/uploads/screencaps/naruto-episode-006-a-dangerous-mission_-journey-to-the-land-of-waves_/cap_09-06_633d.jpg",
  "narucannon:1:6": "https://www.animehistory.org/uploads/screencaps/naruto-episode-007-the-assassin-of-the-mist_/cap_11-06_3700.jpg",
  "narucannon:1:7": "https://www.animehistory.org/uploads/screencaps/naruto-episode-008-the-oath-of-pain/cap_14-27_cfe2.jpg",
  "narucannon:1:8": "https://www.animehistory.org/uploads/screencaps/naruto-episode-010-the-forest-of-chakra/cap_10-38_f303.jpg",
  "narucannon:1:9": "https://www.animehistory.org/uploads/screencaps/naruto-episode-012-battle-on-the-bridge_-zabuza-returns_/cap_00-21-19_c690.jpg",
  "narucannon:1:10": "https://www.animehistory.org/uploads/screencaps/naruto-episode-013-haku_s_secret-jutsu-demonic-mirroring-ice-crystals/cap_14-35_1954.jpg",
  "narucannon:1:11": "https://www.animehistory.org/uploads/screencaps/naruto-episode-017-white-past-hidden-ambition/cap_14-25_7bd6.jpg",
  "narucannon:1:12": "https://www.animehistory.org/uploads/screencaps/naruto-episode-018-the-weapons-known-as-shinobi/cap_19-03_d46d.jpg",
  "narucannon:1:13": "https://www.animehistory.org/uploads/screencaps/naruto-episode-019-the-demon-in-the-snow/cap_15-25_4981.jpg",
  "narucannon:2:1": "https://animehistory.org/uploads/screencaps/naruto-episode-020-a-new-chapter-begins-the-chunin-exam_/cap_21-28_e0f5.jpg",
  "narucannon:2:2": "https://animehistory.org/uploads/screencaps/naruto-episode-022-chunin-challenge-rock-lee-vs-sasuke_/cap_09-57_011a.jpg",
  "narucannon:2:3": "https://animehistory.org/uploads/screencaps/naruto-episode-023-genin-takedown_-all-nine-rookies-face-off_/cap_02-47_d7d5.jpg",
  "narucannon:2:4": "https://animehistory.org/uploads/screencaps/naruto-episode-024-start-your-engines-the-chunin-exam-begins_/cap_13-37_8db4.jpg",
  "narucannon:2:5": "https://animehistory.org/uploads/screencaps/naruto-episode-025-the-tenth-question-all-or-nothing_/cap_06-26_f083.jpg",
  "narucannon:2:6": "https://animehistory.org/uploads/screencaps/naruto-episode-025-the-tenth-question-all-or-nothing_/cap_18-56_fcd2.jpg",
  "narucannon:2:7": "https://animehistory.org/uploads/screencaps/naruto-episode-028-eat-or-be-eaten-panic-in-the-forest/cap_04-23_e4f0.jpg",
  "narucannon:2:8": "https://animehistory.org/uploads/screencaps/naruto-episode-030-the-sharingan-revived-dragon-flame-jutsu_/cap_09-20_3aa8.jpg",
  "narucannon:2:9": "https://animehistory.org/uploads/screencaps/naruto-episode-031-bushy-brow_s-pledge-undying-love-and-protection_/cap_08-44_fa8b.jpg",
  "narucannon:2:10": "https://animehistory.org/uploads/screencaps/naruto-episode-032-sakura-blossoms_/cap_03-12_9d55.jpg",
  "narucannon:2:11": "https://animehistory.org/uploads/screencaps/naruto-episode-036-clone-vs-clone-mine-are-better-than-yours_/cap_10-29_b012.jpg",
  "narucannon:2:12": "https://animehistory.org/uploads/screencaps/naruto-episode-037-surviving-the-cut_-the-rookie-nine-together-again_/cap_12-48_b35d.jpg",
  "narucannon:2:13": "https://animehistory.org/uploads/screencaps/naruto-episode-039-bushy-brow_s-jealousy-lions-barrage-unleashed_/cap_03-44_c1f9.jpg",
  "narucannon:2:14": "https://animehistory.org/uploads/screencaps/naruto-episode-040-kakashi-and-orochimaru-face-to-face_/cap_12-57_a867.jpg",
  "narucannon:2:15": "https://animehistory.org/uploads/screencaps/naruto-episode-041-kunoichi-rumble-the-rivals-get-serious_/cap_09-22_0fdd.jpg",
  "narucannon:2:16": "https://animehistory.org/uploads/screencaps/naruto-episode-042-the-ultimate-battle-cha_/cap_04-50_96d2.jpg",
  "narucannon:2:17": "https://animehistory.org/uploads/screencaps/naruto-episode-044-akamaru-unleashed_-who_s-top-dog-now/cap_16-49_3f84.jpg",
  "narucannon:2:18": "https://animehistory.org/uploads/screencaps/naruto-episode-046-byakugan-battle-hinata-grows-bold_/cap_17-21_b655.jpg",
  "narucannon:2:19": "https://animehistory.org/uploads/screencaps/naruto-episode-048-gaara-vs-rock-lee-the-power-of-youth-explodes_/cap_15-31_8461.jpg",
  "narucannon:2:20": "https://animehistory.org/uploads/screencaps/naruto-episode-051-a-shadow-in-darkness-danger-approaches-sasuke/cap_06-47_ea9c.jpg",
  "narucannon:2:21": "https://animehistory.org/uploads/screencaps/naruto-episode-052-ebisu-returns-naruto_s-toughest-training-yet_/cap_03-50_6139.jpg",
  "narucannon:2:22": "https://animehistory.org/uploads/screencaps/naruto-episode-053-long-time-no-see-jiraiya-returns_/cap_03-13_14a9.jpg",
  "narucannon:2:23": "https://animehistory.org/uploads/screencaps/naruto-episode-054-the-summoning-jutsu-wisdom-of-the-pervy-sage_/cap_20-16_273e.jpg",
  "narucannon:2:24": "https://animehistory.org/uploads/screencaps/naruto-episode-056-live-or-die-risk-it-all-to-win-it-all_/cap_20-00_792b.jpg",
  "narucannon:2:25": "https://animehistory.org/uploads/screencaps/naruto-episode-058-hospital-besieged-the-evil-hand-revealed_/cap_13-41_b80a.jpg",
  "narucannon:2:26": "https://animehistory.org/uploads/screencaps/naruto-episode-060-byakugan-vs-shadow-clone-technique_/cap_14-32_6fba.jpg",
  "narucannon:2:27": "https://animehistory.org/uploads/screencaps/naruto-episode-061-ultimate-defense-zero-blind-spot_/cap_13-56_bc24.jpg",
  "narucannon:2:28": "https://animehistory.org/uploads/screencaps/naruto-episode-064-zero-motivation-the-guy-with-cloud-envy_/cap_19-51_1f5f.jpg",
  "narucannon:2:29": "https://animehistory.org/uploads/screencaps/naruto-episode-066-bushy-brow_s-jutsu-sasuke-style_/cap_06-12_cf3b.jpg",
  "narucannon:2:30": "https://animehistory.org/uploads/screencaps/naruto-episode-067-late-for-the-show_-but-ready-to-go_-the-ultimate-secret-technique-is-born_/cap_14-32_fc67.jpg",
  "narucannon:2:31": "https://animehistory.org/uploads/screencaps/naruto-episode-068-zero-hour_-the-destruction-of-the-hidden-leaf-village-begins_/cap_12-24_fd57.jpg",
  "narucannon:2:32": "https://animehistory.org/uploads/screencaps/naruto-episode-070-a-shirker_s-call-to-action-a-layabout-no-more_/cap_13-20_8379.jpg",
  "narucannon:2:33": "https://animehistory.org/uploads/screencaps/naruto-episode-071-an-unrivaled-match-hokage-battle-royale_/cap_16-12_1647.jpg",
  "narucannon:2:34": "https://animehistory.org/uploads/screencaps/naruto-episode-073-forbidden-secret-technique-reaper-death-seal_/cap_05-56_2fdc.jpg",
  "narucannon:2:35": "https://animehistory.org/uploads/screencaps/naruto-episode-075-sasuke_s-decision-pushed-to-the-edge_/cap_10-43_168c.jpg",
  "narucannon:2:36": "https://animehistory.org/uploads/screencaps/naruto-episode-076-assassin-of-the-moonlit-night/cap_20-55_02eb.jpg",
  "narucannon:2:37": "https://animehistory.org/uploads/screencaps/naruto-episode-078-naruto_s-ninja-handbook/cap_10-13_53f9.jpg",
  "narucannon:2:38": "https://animehistory.org/uploads/screencaps/naruto-episode-080-the-third-hokage_-forever-/cap_17-36_f3a1.jpg",
  "narucannon:3:1": "https://animehistory.org/uploads/screencaps/naruto-episode-081-return-of-the-morning-mist/cap_19-28_ff08.jpg"
};

// Each recut episode is assigned an original-episode gallery within its arc.
// These are reconstructed anchor points (not a cut-by-cut edit decision list).
const sourceArcs = {
  3:  { show: "naruto", count: 12, ranges: [[81, 96]] },
  4:  { show: "naruto", count: 22, ranges: [[98,100],[107,135],[141,142],[147,148],[220]] },
  5:  { show: "naruto-shippuden", count: 13, ranges: [[1,32]] },
  6:  { show: "naruto-shippuden", count: 11, ranges: [[33,53]] },
  7:  { show: "naruto-shippuden", count: 12, ranges: [[54,56],[71,89],[92],[112]] },
  8:  { show: "naruto-shippuden", count: 16, ranges: [[89,90],[113,118],[121,141]] },
  9:  { show: "naruto-shippuden", count: 15, ranges: [[142,143],[152,169],[172,176],[178,179],[204]] },
  10: { show: "naruto-shippuden", count: 14, ranges: [[180,181],[197,221]] },
  11: { show: "naruto-shippuden", count: 71, ranges: [[220,222],[243,257],[261,270],[272,278],[282,283],[296,302],[307],[321,346],[350,351],[360],[362,375],[378,388],[391,393],[414,415],[417,421],[424,427],[429],[450,451],[455],[458,463],[470,479]] },
  12: { show: "boruto", count: 4, ranges: [[19,24]] }
};

function expandRanges(ranges) {
  const values = [];
  for (const range of ranges) {
    const start = range[0];
    const end = range.length > 1 ? range[1] : start;
    for (let n = start; n <= end; n++) values.push(n);
  }
  return values;
}

function sourceForRecutEpisode(season, episode) {
  const arc = sourceArcs[season];
  if (!arc || episode < 1 || episode > arc.count) return null;
  const sourceEpisodes = expandRanges(arc.ranges);
  const index = Math.min(
    sourceEpisodes.length - 1,
    Math.floor(((episode - 1) / arc.count) * sourceEpisodes.length)
  );
  return { show: arc.show, episode: sourceEpisodes[index] };
}

function encodeFilesystemPath(path = "") {
  // Pixeldrain paths are slash-separated. Encode each component, not the slashes.
  return String(path)
    .split("/")
    .filter(Boolean)
    .map(component => encodeURIComponent(component))
    .join("/");
}

async function getFolder(path = "") {
  const encodedPath = encodeFilesystemPath(path);
  const url = encodedPath ? `${PIXELDRAIN_API}/${encodedPath}` : PIXELDRAIN_API;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Pixeldrain returned ${response.status}`);
  return response.json();
}

async function discoverFutureSeasons() {
  const root = await getFolder();
  const seasons = root.children
    .filter(item => item.type === "dir")
    .map(item => {
      const match = item.name.match(/^(\d+(?:\.\d+)?)\s*-\s*(.+)$/);
      return match ? { season: Number(match[1]), path: item.path } : null;
    })
    .filter(Boolean)
    .filter(item => item.season >= 3)
    .sort((a, b) => a.season - b.season);

  const results = [];
  const folders = await Promise.all(seasons.map(async season => {
    try {
      return { season, folder: await getFolder(season.path) };
    } catch (error) {
      console.error(`Failed to load season ${season.season}:`, error);
      return null;
    }
  }));

  for (const result of folders) {
    if (!result) continue;
    for (const file of result.folder.children) {
      if (file.type !== "file" || !file.name.toLowerCase().endsWith(".mp4")) continue;
      const match = file.name.match(/\s(\d+)\s+\(Sub\)\.mp4$/i);
      if (!match) continue;
      const episode = Number(match[1]);
      const relativePath = encodeFilesystemPath(file.path);
      results.push({
        id: `narucannon:${result.season.season}:${episode}`,
        title: file.name.replace(/^\[NaruCannon Recut\]\s*/i, "").replace(/\s*\(Sub\)\.mp4$/i, ""),
        season: result.season.season,
        episode,
        url: `${PIXELDRAIN_API}/${relativePath}`
      });
    }
  }
  return results.sort((a, b) => a.season - b.season || a.episode - b.episode);
}

async function refreshDiscovery() {
  if (discoveryPromise) return discoveryPromise;
  discoveryPromise = discoverFutureSeasons()
    .then(items => {
      discoveryCache = items;
      discoveryCacheTime = Date.now();
      return items;
    })
    .catch(error => {
      console.error("Pixeldrain discovery failed:", error);
      return [];
    })
    .finally(() => { discoveryPromise = null; });
  return discoveryPromise;
}

async function getAllEpisodes() {
  const discovered = discoveryCache.length && Date.now() - discoveryCacheTime < CACHE_TTL
    ? discoveryCache
    : await refreshDiscovery();

  const map = new Map(discovered.map(ep => [ep.id, ep]));
  const known = [];
  for (let n = 1; n <= 13; n++) {
    known.push({
      id: `narucannon:1:${n}`, season: 1, episode: n,
      title: season1Titles[n - 1],
      released: `${season1Dates[n - 1]}T00:00:00.000Z`,
      thumbnail: thumbnails[`narucannon:1:${n}`]
    });
  }
  for (let n = 1; n <= 38; n++) {
    known.push({
      id: `narucannon:2:${n}`, season: 2, episode: n,
      title: season2Titles[n - 1],
      released: `${season2Dates[n - 1]}T00:00:00.000Z`,
      thumbnail: thumbnails[`narucannon:2:${n}`]
    });
  }
  known.push({
    id: "narucannon:3:1", season: 3, episode: 1,
    title: "Itachi and Kisame Arrive",
    released: "2004-04-28T00:00:00.000Z",
    thumbnail: thumbnails["narucannon:3:1"]
  });

  for (const ep of known) map.set(ep.id, ep);

  for (const ep of map.values()) {
    if (!ep.thumbnail) {
      const source = sourceForRecutEpisode(ep.season, ep.episode);
      if (source) {
        ep.thumbnail = `/thumbnail/${source.show}/${source.episode}`;
      }
    }
  }
  return [...map.values()].sort((a, b) => a.season - b.season || a.episode - b.episode);
}

// Resolves a source episode's first gallery screenshot and redirects to it.
// The resulting URL is cached in memory to avoid repeatedly fetching gallery pages.
async function resolveGalleryImage(show, episode) {
  const key = `${show}:${episode}`;
  if (thumbnailCache.has(key)) return thumbnailCache.get(key);

  const page = `https://www.animehistory.org/gallery/screencaps/${show}/episode-${episode}/`;
  const response = await fetch(page, { headers: { "User-Agent": "Mozilla/5.0 NaruCannon/1.0" } });
  if (!response.ok) throw new Error(`Gallery page returned ${response.status}`);
  const html = await response.text();

  const matches = [...html.matchAll(/https?:\/\/(?:www\.)?animehistory\.org\/uploads\/screencaps\/[^"'<> ]+\.(?:jpg|jpeg|png|webp)/gi)];
  const imageUrl = matches.length ? matches[0][0].replace(/&amp;/g, "&") : null;
  if (!imageUrl) throw new Error("No gallery image found");
  thumbnailCache.set(key, imageUrl);
  return imageUrl;
}

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  next();
});

app.get("/manifest.json", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  refreshDiscovery();
  res.json({
    id: "com.narucannon.custom",
    version: "2.0.6",
    name: "NaruCannon",
    description: showDescription,
    resources: ["catalog", "meta", "stream"],
    types: ["series"],
    catalogs: [{ type: "series", id: "narucannon", name: "NaruCannon" }]
  });
});

app.get("/catalog/series/narucannon.json", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  refreshDiscovery();
  res.json({
    metas: [{
      id: "narucannon",
      type: "series",
      name: "NaruCannon",
      description: showDescription,
      poster: "https://raw.githubusercontent.com/shihabali237-ai/narucannon-stremio/refs/heads/main/narucannon-poster.jpg",
      posterShape: "poster"
    }]
  });
});

app.get("/meta/series/narucannon.json", async (req, res) => {
  try {
    res.setHeader("Cache-Control", "no-store");
    const episodes = await getAllEpisodes();
    res.json({
      meta: {
        id: "narucannon",
        type: "series",
        name: "NaruCannon",
        description: showDescription,
        poster: "https://raw.githubusercontent.com/shihabali237-ai/narucannon-stremio/refs/heads/main/narucannon-poster.jpg",
        posterShape: "poster",
        videos: episodes.map(ep => ({
          id: ep.id,
          title: ep.title,
          released: ep.released || "2002-01-01T00:00:00.000Z",
          season: ep.season,
          episode: ep.episode,
          ...(ep.thumbnail ? { thumbnail: ep.thumbnail.startsWith("/") ? `${req.protocol}://${req.get("host")}${ep.thumbnail}` : ep.thumbnail } : {})
        }))
      }
    });
  } catch (error) {
    console.error("Meta request failed:", error);
    res.status(500).json({ error: "Could not load NaruCannon from Pixeldrain" });
  }
});

app.get("/thumbnail/:show/:episode", async (req, res) => {
  try {
    const show = req.params.show;
    const episode = Number(req.params.episode);
    if (!["naruto", "naruto-shippuden", "boruto"].includes(show) || !Number.isInteger(episode) || episode < 1) {
      return res.sendStatus(400);
    }
    const imageUrl = await resolveGalleryImage(show, episode);
    res.redirect(302, imageUrl);
  } catch (error) {
    console.error("Thumbnail resolution failed:", error.message);
    res.sendStatus(404);
  }
});

function pixeldrainFileUrl(filePath) {
  return `${PIXELDRAIN_API}/${encodeFilesystemPath(filePath)}`;
}

async function findPixeldrainEpisode(id) {
  const parts = id.split(":");
  if (parts.length !== 3 || parts[0] !== "narucannon") return null;
  const seasonNumber = Number(parts[1]);
  const episodeNumber = Number(parts[2]);
  const root = await getFolder();

  const seasonFolder = root.children.find(item => {
    if (item.type !== "dir") return false;
    const match = item.name.match(/^(\d+(?:\.\d+)?)\s*-\s*(.+)$/);
    return match && Number(match[1]) === seasonNumber;
  });
  if (!seasonFolder) return null;

  const folder = await getFolder(seasonFolder.path);
  for (const file of folder.children) {
    if (file.type !== "file" || !file.name.toLowerCase().endsWith(".mp4")) continue;
    const match = file.name.match(/\s(\d+)\s+\(Sub\)\.mp4$/i);
    if (!match || Number(match[1]) !== episodeNumber) continue;
    return {
      id,
      title: file.name.replace(/^\[NaruCannon Recut\]\s*/i, "").replace(/\s*\(Sub\)\.mp4$/i, ""),
      season: seasonNumber,
      episode: episodeNumber,
      url: pixeldrainFileUrl(file.path)
    };
  }
  return null;
}

// Stream through this add-on so Stremio receives proper HTTP byte-range
// responses while the video itself is fetched directly from Pixeldrain.
async function playPixeldrainEpisode(req, res) {
  try {
    const id = decodeURIComponent(req.params[0]);
    const episode = await findPixeldrainEpisode(id);
    if (!episode) return res.status(404).send("Episode not found on Pixeldrain");

    const headers = { "Accept-Encoding": "identity" };
    if (req.headers.range) headers.Range = req.headers.range;

    const upstream = await fetch(episode.url, {
      method: req.method === "HEAD" ? "HEAD" : "GET",
      headers
    });

    // Preserve the status and the headers required for seeking in video players.
    const forwardedHeaders = [
      "content-type", "content-length", "content-range", "accept-ranges",
      "last-modified", "etag", "cache-control"
    ];
    for (const name of forwardedHeaders) {
      const value = upstream.headers.get(name);
      if (value) res.setHeader(name, value);
    }
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.status(upstream.status);

    if (req.method === "HEAD" || !upstream.body) return res.end();
    Readable.fromWeb(upstream.body).pipe(res);
  } catch (error) {
    console.error("Pixeldrain playback failed:", error);
    if (!res.headersSent) res.status(502).send("Could not stream this episode from Pixeldrain");
    else res.destroy(error);
  }
}

app.head(/^\/play\/(.+)$/, playPixeldrainEpisode);
app.get(/^\/play\/(.+)$/, playPixeldrainEpisode);

app.get(/^\/stream\/series\/(.+)\.json$/, async (req, res) => {
  try {
    const id = decodeURIComponent(req.params[0]);
    console.log("STREAM REQUEST:", id);
    const episode = await findPixeldrainEpisode(id);
    if (!episode) return res.json({ streams: [] });
    const baseUrl = `${req.protocol}://${req.get("host")}`;
    res.json({
      streams: [{
        name: "NaruCannon · Pixeldrain",
        title: episode.title,
        url: `${baseUrl}/play/${encodeURIComponent(id)}`,
        behaviorHints: { bingeGroup: "narucannon" }
      }]
    });
  } catch (error) {
    console.error("Stream request failed:", error);
    res.json({ streams: [] });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`NaruCannon Pixeldrain server running on port ${PORT}`);
});
