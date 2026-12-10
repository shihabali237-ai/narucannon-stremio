const express = require("express");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const app = express();
app.use(express.json({ limit: "256kb" }));
const PORT = process.env.PORT || 8080;
const PIXELDRAIN_ID = "CEG3sGRE";
const PIXELDRAIN_API = `https://pixeldrain.net/api/filesystem/${PIXELDRAIN_ID}`;
const CACHE_TTL = 10 * 60 * 1000;
const RUNTIME_SCAN_KEY = process.env.RUNTIME_SCAN_KEY;
// For persistence across Render restarts, set RUNTIME_DATA_FILE to a path on
// an attached persistent disk (for example /var/data/narucannon-runtimes.json).
// Without a mounted disk this local file is still useful, but the host may reset it.
const RUNTIME_DATA_FILE = process.env.RUNTIME_DATA_FILE || path.join(__dirname, "data", "runtime-overrides.json");
const runtimeOverrides = new Map([
  ["narucannon:1:1", "22:43"],
  ["narucannon:1:2", "18:13"],
  ["narucannon:1:3", "19:42"],
  ["narucannon:1:4", "31:04"],
  ["narucannon:1:5", "31:37"],
  ["narucannon:1:6", "28:40"],
  ["narucannon:1:7", "22:05"],
  ["narucannon:1:8", "29:06"],
  ["narucannon:1:9", "25:47"],
  ["narucannon:1:10", "24:30"],
  ["narucannon:1:11", "38:52"],
  ["narucannon:1:12", "31:13"],
  ["narucannon:1:13", "31:42"],
  ["narucannon:2:1", "34:33"],
  ["narucannon:2:2", "20:36"],
  ["narucannon:2:3", "23:37"],
  ["narucannon:2:4", "21:12"],
  ["narucannon:2:5", "21:50"],
  ["narucannon:2:6", "15:37"],
  ["narucannon:2:7", "30:02"],
  ["narucannon:2:8", "23:15"],
  ["narucannon:2:9", "39:24"],
  ["narucannon:2:10", "40:29"],
  ["narucannon:2:11", "37:12"],
  ["narucannon:2:12", "28:57"],
  ["narucannon:2:13", "18:55"],
  ["narucannon:2:14", "21:43"],
  ["narucannon:2:15", "32:35"],
  ["narucannon:2:16", "23:16"],
  ["narucannon:2:17", "33:31"],
  ["narucannon:2:18", "31:52"],
  ["narucannon:2:19", "50:26"],
  ["narucannon:2:20", "23:41"],
  ["narucannon:2:21", "19:44"],
  ["narucannon:2:22", "22:08"],
  ["narucannon:2:23", "24:05"],
  ["narucannon:2:24", "26:43"],
  ["narucannon:2:25", "34:29"],
  ["narucannon:2:26", "30:51"],
  ["narucannon:2:27", "32:19"],
  ["narucannon:2:28", "28:40"],
  ["narucannon:2:29", "26:46"],
  ["narucannon:2:30", "25:17"],
  ["narucannon:2:31", "29:22"],
  ["narucannon:2:32", "20:37"],
  ["narucannon:2:33", "34:19"],
  ["narucannon:2:34", "35:02"],
  ["narucannon:2:35", "30:11"],
  ["narucannon:2:36", "25:39"],
  ["narucannon:2:37", "22:40"],
  ["narucannon:2:38", "35:55"],

  ["narucannon:0:1", "39:08"],
  ["narucannon:3:1", "17:41"],
  ["narucannon:3:2", "35:03"],
  ["narucannon:3:3", "28:16"],
  ["narucannon:3:4", "19:55"],
  ["narucannon:3:5", "22:48"],
  ["narucannon:3:6", "23:57"],
  ["narucannon:3:7", "24:29"],
  ["narucannon:3:8", "32:16"],
  ["narucannon:3:9", "32:10"],
  ["narucannon:3:10", "31:02"],
  ["narucannon:3:11", "25:09"],
  ["narucannon:3:12", "25:39"],
  ["narucannon:4:1", "33:25"],
  ["narucannon:4:2", "28:02"],
  ["narucannon:4:3", "19:07"],
  ["narucannon:4:4", "29:55"],
  ["narucannon:4:5", "25:03"],
  ["narucannon:4:6", "24:20"],
  ["narucannon:4:7", "24:42"],
  ["narucannon:4:8", "24:19"],
  ["narucannon:4:9", "27:32"],
  ["narucannon:4:10", "24:54"],
  ["narucannon:4:11", "24:04"],
  ["narucannon:4:12", "19:19"],
  ["narucannon:4:13", "26:35"],
  ["narucannon:4:14", "25:07"],
  ["narucannon:4:15", "23:15"],
  ["narucannon:4:16", "37:37"],
  ["narucannon:4:17", "20:10"],
  ["narucannon:4:18", "29:44"],
  ["narucannon:4:19", "34:36"],
  ["narucannon:4:20", "42:35"],
  ["narucannon:4:21", "18:48"],
  ["narucannon:4:22", "24:31"],
  ["narucannon:5:1", "20:36"],
  ["narucannon:5:2", "35:13"],
  ["narucannon:5:3", "23:05"],
  ["narucannon:5:4", "35:56"],
  ["narucannon:5:5", "28:55"],
  ["narucannon:5:6", "26:31"],
  ["narucannon:5:7", "25:20"],
  ["narucannon:5:8", "28:33"],
  ["narucannon:5:9", "30:41"],
  ["narucannon:5:10", "36:02"],
  ["narucannon:5:11", "32:31"],
  ["narucannon:5:12", "24:51"],
  ["narucannon:5:13", "36:00"],
  ["narucannon:6:1", "28:54"],
  ["narucannon:6:2", "21:15"],
  ["narucannon:6:3", "27:34"],
  ["narucannon:6:4", "29:04"],
  ["narucannon:6:5", "27:24"],
  ["narucannon:6:6", "21:16"],
  ["narucannon:6:7", "27:57"],
  ["narucannon:6:8", "26:09"],
  ["narucannon:6:9", "24:22"],
  ["narucannon:6:10", "27:29"],
  ["narucannon:6:11", "30:57"],
  ["narucannon:7:1", "23:36"],
  ["narucannon:7:2", "23:26"],
  ["narucannon:7:3", "17:05"],
  ["narucannon:7:4", "23:53"],
  ["narucannon:7:5", "37:24"],
  ["narucannon:7:6", "25:09"],
  ["narucannon:7:7", "31:03"],
  ["narucannon:7:8", "23:26"],
  ["narucannon:7:9", "31:56"],
  ["narucannon:7:10", "25:50"],
  ["narucannon:7:11", "28:23"],
  ["narucannon:7:12", "24:24"],
  ["narucannon:8:1", "24:51"],
  ["narucannon:8:2", "26:04"],
  ["narucannon:8:3", "21:52"],
  ["narucannon:8:4", "24:04"],
  ["narucannon:8:5", "34:08"],
  ["narucannon:8:6", "25:29"],
  ["narucannon:8:7", "24:43"],
  ["narucannon:8:8", "22:58"],
  ["narucannon:8:9", "25:18"],
  ["narucannon:8:10", "24:44"],
  ["narucannon:8:11", "26:31"],
  ["narucannon:8:12", "22:15"],
  ["narucannon:8:13", "41:54"],
  ["narucannon:8:14", "23:09"],
  ["narucannon:8:15", "25:19"],
  ["narucannon:8:16", "34:07"],
  ["narucannon:9:1", "37:49"],
  ["narucannon:9:2", "32:42"],
  ["narucannon:9:3", "38:25"],
  ["narucannon:9:4", "30:35"],
  ["narucannon:9:5", "40:02"],
  ["narucannon:9:6", "22:23"],
  ["narucannon:9:7", "27:01"],
  ["narucannon:9:8", "24:27"],
  ["narucannon:9:9", "27:39"],
  ["narucannon:9:10", "26:01"],
  ["narucannon:9:11", "24:58"],
  ["narucannon:9:12", "29:54"],
  ["narucannon:9:13", "23:24"],
  ["narucannon:9:14", "35:53"],
  ["narucannon:9:15", "36:04"],
  ["narucannon:10:1", "29:21"],
  ["narucannon:10:2", "27:26"],
  ["narucannon:10:3", "27:15"],
  ["narucannon:10:4", "26:52"],
  ["narucannon:10:5", "30:54"],
  ["narucannon:10:6", "26:42"],
  ["narucannon:10:7", "20:11"],
  ["narucannon:10:8", "17:45"],
  ["narucannon:10:9", "28:02"],
  ["narucannon:10:10", "24:10"],
  ["narucannon:10:11", "30:36"],
  ["narucannon:10:12", "34:00"],
  ["narucannon:10:13", "23:13"],
  ["narucannon:10:14", "29:32"],
  ["narucannon:11:1", "33:27"],
  ["narucannon:11:2", "31:40"],
  ["narucannon:11:3", "24:19"],
  ["narucannon:11:4", "32:09"],
  ["narucannon:11:5", "46:56"],
  ["narucannon:11:6", "23:00"],
  ["narucannon:11:7", "20:02"],
  ["narucannon:11:8", "28:13"],
  ["narucannon:11:9", "20:34"],
  ["narucannon:11:10", "19:56"],
  ["narucannon:11:11", "19:56"],
  ["narucannon:11:12", "26:13"],
  ["narucannon:11:13", "32:43"],
  ["narucannon:11:14", "22:46"],
  ["narucannon:11:15", "20:57"],
  ["narucannon:11:16", "25:34"],
  ["narucannon:11:17", "21:51"],
  ["narucannon:11:18", "21:25"],
  ["narucannon:11:19", "20:14"],
  ["narucannon:11:20", "27:57"],
  ["narucannon:11:21", "25:36"],
  ["narucannon:11:22", "21:01"],
  ["narucannon:11:23", "24:46"],
  ["narucannon:11:24", "18:35"],
  ["narucannon:11:25", "24:18"],
  ["narucannon:11:26", "23:35"],
  ["narucannon:11:27", "43:29"],
  ["narucannon:11:28", "35:29"],
  ["narucannon:11:29", "33:34"],
  ["narucannon:11:30", "27:11"],
  ["narucannon:11:31", "27:08"],
  ["narucannon:11:32", "23:11"],
  ["narucannon:11:33", "36:22"],
  ["narucannon:11:34", "28:27"],
  ["narucannon:11:35", "26:17"],
  ["narucannon:11:36", "24:05"],
  ["narucannon:11:37", "24:51"],
  ["narucannon:11:38", "35:27"],
  ["narucannon:11:39", "27:13"],
  ["narucannon:11:40", "23:22"],
  ["narucannon:11:41", "28:27"],
  ["narucannon:11:42", "22:52"],
  ["narucannon:11:43", "27:20"],
  ["narucannon:11:44", "22:21"],
  ["narucannon:11:45", "25:05"],
  ["narucannon:11:46", "20:08"],
  ["narucannon:11:47", "29:47"],
  ["narucannon:11:48", "24:53"],
  ["narucannon:11:49", "26:41"],
  ["narucannon:11:50", "26:08"],
  ["narucannon:11:51", "23:45"],
  ["narucannon:11:52", "24:56"],
  ["narucannon:11:53", "27:36"],
  ["narucannon:11:54", "35:18"],
  ["narucannon:11:55", "21:40"],
  ["narucannon:11:56", "30:42"],
  ["narucannon:11:57", "36:00"],
  ["narucannon:11:58", "49:12"],
  ["narucannon:11:59", "37:48"],
  ["narucannon:11:60", "30:42"],
  ["narucannon:11:61", "20:41"],
  ["narucannon:11:62", "44:09"],
  ["narucannon:11:63", "43:56"],
  ["narucannon:11:64", "23:00"],
  ["narucannon:11:65", "36:53"],
  ["narucannon:11:66", "29:58"],
  ["narucannon:11:67", "25:41"],
  ["narucannon:11:68", "37:45"],
  ["narucannon:11:69", "29:15"],
  ["narucannon:11:70", "52:45"],
  ["narucannon:11:71", "11:51"],
  ["narucannon:12:1", "22:54"],
  ["narucannon:12:2", "29:24"],
  ["narucannon:12:3", "31:15"],
  ["narucannon:12:4", "23:45"]
]);

function loadRuntimeOverrides() {
  try {
    if (!fs.existsSync(RUNTIME_DATA_FILE)) return 0;
    const saved = JSON.parse(fs.readFileSync(RUNTIME_DATA_FILE, "utf8"));
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return 0;
    let loaded = 0;
    for (const [id, runtime] of Object.entries(saved)) {
      if (!/^narucannon:(?:0|[1-9]|1[0-2]):[1-9][0-9]*$/.test(id)) continue;
      if (typeof runtime !== "string" || !/^\d{1,3}:\d{2}$/.test(runtime)) continue;
      runtimeOverrides.set(id, runtime);
      loaded++;
    }
    return loaded;
  } catch (error) {
    console.error("Could not load saved runtime overrides:", error.message);
    return 0;
  }
}

function saveRuntimeOverrides() {
  try {
    fs.mkdirSync(path.dirname(RUNTIME_DATA_FILE), { recursive: true });
    const data = Object.fromEntries(runtimeOverrides.entries());
    const temporary = `${RUNTIME_DATA_FILE}.tmp`;
    fs.writeFileSync(temporary, JSON.stringify(data, null, 2));
    fs.renameSync(temporary, RUNTIME_DATA_FILE);
    return true;
  } catch (error) {
    console.error("Could not persist runtime overrides:", error.message);
    return false;
  }
}

const loadedRuntimeOverrides = loadRuntimeOverrides();
if (loadedRuntimeOverrides) console.log(`Loaded ${loadedRuntimeOverrides} saved runtime overrides`);

const showDescription =
  "Naruto Uzumaki is a young ninja with a dream of becoming Hokage. NaruCannon Recut presents the story in a streamlined format, cutting filler, excessive recaps and unnecessary repetition while keeping the main story intact.";

// Metadata for the NaruCannon presentation. No original-series IMDb score is
// passed off as a score for this fan edit; unavailable edit-specific data is omitted.
const showArtwork = "https://raw.githubusercontent.com/shihabali237-ai/narucannon-stremio/refs/heads/main/narucannon-poster.jpg";
const seasonNames = {
  "0": "Kakashi Chronicles",
  "1": "Prologue – Land of Waves",
  "2": "Chunin Exams / Leaf Destruction",
  "3": "Search for Tsunade",
  "4": "Sasuke Retrieval Mission",
  "5": "Kazekage Rescue Mission",
  "6": "Tenchi Bridge Reconnaissance Mission",
  "7": "Akatsuki Suppression Mission",
  "8": "Itachi Pursuit Mission",
  "9": "Tale of Jiraiya the Gallant / Fated Battle Between Brothers / Pain's Assault",
  "10": "Five Kage Summit",
  "11": "Fourth Great Ninja War",
  "12": "The Seventh Hokage and the Scarlet Spring"
};

const seasonVolumes = {
  "0": "Specials (Kakashi Chronicles; separate from the 72-volume NaruCannon run)",
  "1": "Volumes 1–4",
  "2": "Volumes 5–16",
  "3": "Volumes 17–19",
  "4": "Volumes 20–27",
  "5": "Volumes 28–31",
  "6": "Volumes 32–34",
  "7": "Volumes 35–37",
  "8": "Volumes 38–40",
  "9": "Volumes 41–48",
  "10": "Volumes 49–51",
  "11": "Volumes 52–72",
  "12": "Volume 73"
};

const seasonDescriptions = {
  "0": "Kakashi's earlier life, including his time in the ANBU Black Ops and the events that shaped him before becoming Team 7's teacher.",
  "1": "Naruto's beginnings, Team 7's formation and the Land of Waves mission.",
  "2": "The Chunin Exams bring rival young ninja together before the Hidden Leaf faces an invasion.",
  "3": "Naruto travels with Jiraiya as the search for Tsunade and the next Hokage begins.",
  "4": "The pursuit of Sasuke leads the Hidden Leaf's young ninja into a desperate retrieval mission.",
  "5": "Naruto returns to the village and joins the effort to rescue Gaara from the Akatsuki.",
  "6": "A mission to investigate Orochimaru's hideout brings Naruto closer to the truth about Sasuke.",
  "7": "The Akatsuki's threat grows as the Leaf's ninja confront the organisation's expanding reach.",
  "8": "The pursuit of Itachi and the Uchiha brothers' history move to the centre of the story.",
  "9": "Jiraiya's mission, the brothers' fated confrontation and Pain's assault reshape the shinobi world.",
  "10": "The Five Kage gather as the balance of power shifts and Sasuke's actions escalate the crisis.",
  "11": "The Fourth Great Ninja War unfolds through its countdown, confrontation and climactic battles, leading into the final conflict.",
  "12": "The story moves to the next generation with the Seventh Hokage and Sarada Uchiha."
};

const showMetadata = {
  description: showDescription,
  poster: showArtwork,
  posterShape: "poster",
  genres: ["Animation", "Action", "Adventure"],
  country: "Japan",
  language: "Japanese",
  status: "Ended",
  releaseInfo: "2002–2017",
  endDate: "2017-03-23",
  cast: ["Junko Takeuchi", "Noriaki Sugiyama", "Chie Nakamura", "Kazuhiko Inoue", "Hochu Otsuka", "Masako Katsuki"],
  director: "Hayato Date",
  writer: "Masashi Kishimoto",
  links: [
    { name: "Original Naruto IMDb listing", category: "imdb", url: "https://www.imdb.com/title/tt0409591/" },
    { name: "Official Naruto Website", category: "website", url: "https://naruto-official.com/en/anime/naruto1" }
  ],
  app_extras: {
    cast: [
      { name: "Junko Takeuchi", character: "Naruto Uzumaki" },
      { name: "Noriaki Sugiyama", character: "Sasuke Uchiha" },
      { name: "Chie Nakamura", character: "Sakura Haruno" },
      { name: "Kazuhiko Inoue", character: "Kakashi Hatake" },
      { name: "Hochu Otsuka", character: "Jiraiya" },
      { name: "Masako Katsuki", character: "Tsunade" }
    ],
    directors: [{ name: "Hayato Date" }],
    writers: [{ name: "Masashi Kishimoto" }]
  }
};

// Curated individual blurbs for the episodes whose titles and chronology are
// already established. Custom edit runtimes and ratings are not guessed.
const episodeOverviews = {
  "0:1": "During the Third Shinobi World War, young Kakashi, Obito and Rin undertake a mission that changes their lives and shapes Kakashi’s future.",
  "5:1": "Naruto returns to the Hidden Leaf after training with Jiraiya and reunites with Sakura and Kakashi.",
  "5:2": "Deidara and Sasori approach the Hidden Sand as Akatsuki begins its hunt for the tailed beasts.",
  "5:3": "Kakashi challenges Naruto and Sakura to another bell test to measure their progress.",
  "5:4": "Gaara confronts Deidara above the Sand Village, using his sand to defend its inhabitants.",
  "5:5": "Gaara must balance fighting Deidara with protecting the village from his explosive attacks.",
  "5:6": "Deidara captures Gaara, leaving the Sand ninja scrambling to respond.",
  "5:7": "Kankuro pursues Gaara's captors and faces Sasori's deadly puppetry.",
  "5:8": "The Leaf dispatches Team Kakashi to help the Sand recover its kidnapped Kazekage.",
  "5:9": "Naruto learns of Gaara's capture and reflects on their shared experience as jinchuriki.",
  "5:10": "Akatsuki begins extracting the One-Tail from Gaara using a powerful sealing ritual.",
  "5:11": "Sakura uses her medical training to treat Kankuro's poisoning.",
  "5:12": "Chiyo joins the rescue mission, bringing her knowledge of Sasori and his puppets.",
  "5:13": "The rescue teams encounter obstacles as Akatsuki attempts to delay their approach.",
  "6:1": "Naruto demonstrates his improved abilities against an opponent bearing Itachi's appearance.",
  "6:2": "Team Guy confronts Kisame's water techniques and Guy reveals his hidden strength.",
  "6:3": "Chiyo explains the connection between tailed beasts and their human hosts.",
  "6:4": "Akatsuki completes its extraction ritual as the rescue teams approach Gaara.",
  "6:5": "Team Guy and Team Kakashi coordinate their assault on Akatsuki's hideout.",
  "6:6": "Team Guy triggers a trap that forces its members to battle copies of themselves.",
  "6:7": "Sakura and Chiyo confront Sasori inside his armored puppet Hiruko.",
  "6:8": "Sasori reveals his true appearance after Sakura breaks through Hiruko's defenses.",
  "6:9": "Chiyo reveals her own puppet techniques to counter Sasori's attacks.",
  "6:10": "Chiyo brings out puppets modeled after Sasori's parents to fight her grandson.",
  "6:11": "Sasori reveals his puppet of the Third Kazekage and its dangerous Iron Sand.",
  "7:1": "Sakura faces Sasori's poison with a limited supply of antidote.",
  "7:2": "Chiyo and Sasori unleash armies of puppets in a battle of competing techniques.",
  "7:3": "The confrontation with Sasori reaches its conclusion as his past comes into focus.",
  "7:4": "Team Guy searches for a way to defeat copies that match their own abilities.",
  "7:5": "Kakashi reveals a new Sharingan technique while pursuing Deidara with Naruto.",
  "7:6": "Deidara attempts to escape using his explosive art as the pursuit intensifies.",
  "7:7": "Chiyo makes a sacrifice to restore Gaara's life.",
  "7:8": "Gaara awakens surrounded by the ninja who came to rescue him.",
  "7:9": "Information obtained from Sasori points the Leaf toward a meeting with Orochimaru's spy.",
  "7:10": "A new Team Kakashi forms for the mission to the Tenchi Bridge.",
  "7:11": "Sai joins the squad, immediately clashing with Naruto and Sakura.",
  "7:12": "Sai's artificial smile and distant behavior complicate the new team's relationships.",
  "8:1": "Yamato leads the newly assembled Team Kakashi toward its secret rendezvous.",
  "8:2": "The team practices its tactics and struggles to coordinate with Sai.",
  "8:3": "Yamato disguises himself as Sasori to meet the spy at the Tenchi Bridge.",
  "8:4": "Naruto's anger at Orochimaru causes the Nine-Tails' chakra to overwhelm him.",
  "8:5": "Sai pursues a secret assignment while the confrontation with Orochimaru unfolds.",
  "8:6": "Orochimaru battles Naruto as the Nine-Tails' power takes increasingly dangerous form.",
  "8:7": "Sakura tries to reach Naruto despite the danger posed by his transformation.",
  "8:8": "Yamato suppresses Naruto's chakra and the team confronts the consequences of the battle.",
  "8:9": "Sai's apparent betrayal leads the squad to pursue him toward Orochimaru's hideout.",
  "8:10": "Sai's unfinished picture book offers clues to his past and his relationship with his brother.",
  "8:11": "Team Kakashi infiltrates Orochimaru's hideout in search of Sai and Sasuke.",
  "8:12": "Naruto's determination to recover Sasuke challenges Sai's understanding of bonds.",
  "8:13": "Sai begins reconsidering his secret orders and what his teammates mean to him.",
  "8:14": "The story behind Sai's picture book reveals the importance of his lost brother.",
  "8:15": "Naruto and Sakura finally encounter Sasuke after years apart.",
  "8:16": "Sasuke demonstrates his increased power and rejects Naruto's attempt to bring him home.",
  "9:1": "Sasuke and Taka travel to the Land of Lightning to capture the Eight-Tails' host.",
  "9:2": "Killer Bee overwhelms Taka with his swordsmanship and tailed-beast power.",
  "9:3": "Naruto receives devastating news about Jiraiya's fate.",
  "9:4": "Naruto struggles with grief as the Leaf investigates the clues Jiraiya left behind.",
  "9:5": "Shikamaru and the code team attempt to decipher Jiraiya's final message.",
  "9:6": "Naruto begins training in senjutsu at Mount Myoboku.",
  "9:7": "Naruto advances his Sage Mode training while the Leaf prepares for Akatsuki's threat.",
  "9:8": "Pain and Konan infiltrate the Hidden Leaf in search of Naruto.",
  "9:9": "The villagers resist Pain's assault while the attackers interrogate them about Naruto.",
  "9:10": "Kakashi confronts Pain and attempts to uncover the limits of his abilities.",
  "9:11": "The Leaf's investigators examine Pain's bodies and search for the secret behind them.",
  "9:12": "Konohamaru confronts one of Pain's bodies using a technique learned from Naruto.",
  "9:13": "Pain unleashes a devastating attack on the Hidden Leaf.",
  "9:14": "Naruto returns in Sage Mode to confront Pain amid the ruins of the village.",
  "9:15": "Naruto must manage the limited duration of Sage Mode while battling Pain's remaining bodies.",
  "10:1": "Danzo assumes leadership of the Leaf after Pain's attack, changing the village's political direction.",
  "10:2": "The villages prepare for the Five Kage Summit as tensions over Akatsuki rise.",
  "10:3": "The five Kage gather to discuss the growing threat posed by Akatsuki.",
  "10:4": "Naruto appeals to the Raikage to spare Sasuke from retaliation.",
  "10:5": "Sakura and the other Leaf ninja confront the difficult question of how to deal with Sasuke.",
  "10:6": "Sasuke infiltrates the summit and clashes with the Raikage.",
  "10:7": "Sasuke pushes his Sharingan abilities further as the battle at the summit escalates.",
  "10:8": "The Kage confront Sasuke with their distinctive techniques.",
  "10:9": "The masked Akatsuki leader announces his plans and declares war on the ninja nations.",
  "10:10": "Sakura approaches Naruto with a confession intended to change his pursuit of Sasuke.",
  "10:11": "Killer Bee faces Kisame in a battle between immense chakra reserves and Samehada's abilities.",
  "10:12": "Naruto learns more about his friends' intentions regarding Sasuke.",
  "10:13": "Danzo reveals the Sharingan embedded in his arm during his confrontation with Sasuke.",
  "10:14": "Sasuke and Danzo clash as Danzo repeatedly uses the forbidden Izanagi technique.",
  "11:1": "Team Ten mourns Asuma and prepares to confront the Akatsuki members responsible for his death.",
  "11:2": "Shikamaru leads his teammates in tracking Hidan and Kakuzu.",
  "11:3": "Kakuzu reveals his multiple hearts and elemental attacks against the Leaf squad.",
  "11:4": "Hidan's ritual and Kakuzu's unusual body complicate Team Ten's battle.",
  "11:5": "Shikamaru uses careful planning to separate Hidan from Kakuzu.",
  "11:6": "Shikamaru turns Hidan's own ritual against him and settles his battle with Asuma's killer.",
  "11:7": "Naruto arrives to test his new Wind Style Rasenshuriken against Kakuzu.",
  "11:8": "The consequences of Naruto's new technique become clear after the battle.",
  "11:9": "Naruto resolves to grow stronger as the Leaf investigates Orochimaru's activities.",
  "11:10": "The Leaf begins searching for one of Orochimaru's hideouts.",
  "11:11": "The search brings the Leaf ninja into contact with Guren and her allies.",
  "11:12": "Guren's relationship with Yukimaru begins to develop as Orochimaru's plans unfold.",
  "11:13": "Yukimaru and Guren grow closer during their journey through the rain.",
  "11:14": "The charms carried by Guren and Yukimaru become symbols of their developing bond.",
  "11:15": "The Leaf squad faces an enemy whose crystal techniques complicate detection.",
  "11:16": "Guren traps her opponents within a maze of crystal formations.",
  "11:17": "The Three-Tails emerges as the opposing groups converge on the lake.",
  "11:18": "The Three-Tails rampages, threatening both the Leaf ninja and Orochimaru's followers.",
  "11:19": "The mist surrounding the lake separates the combatants and obscures the tailed beast.",
  "11:20": "Naruto tries to understand Yukimaru's feelings while the teams confront the crisis.",
  "11:21": "The Leaf ninja regroup and prepare a coordinated plan to contain the Three-Tails.",
  "11:22": "The sealing team attempts to restrain the Three-Tails using a four-corner barrier.",
  "11:23": "The Leaf ninja search for a way to overcome Guren's Crystal Style.",
  "11:24": "The opposing groups clash over the barrier intended to seal the Three-Tails.",
  "11:25": "Guren's connection with Yukimaru forces her to confront her loyalty to Orochimaru.",
  "11:26": "Unexpected alliances emerge as the conflict around the Three-Tails continues.",
  "11:27": "Guren's memories and the camellia deepen the meaning of her bond with Yukimaru.",
  "11:28": "Orochimaru's followers unleash curse-mark powers as the battle intensifies.",
  "11:29": "Guren confronts the guilt of her past and its connection to Yukimaru.",
  "11:30": "Yukimaru faces a painful revelation as the conflict threatens his trust in Guren.",
  "11:31": "The struggle over the Three-Tails concludes as Yukimaru searches for somewhere to belong.",
  "11:32": "Sasuke confronts a weakened Orochimaru as the latter prepares to take his body.",
  "11:33": "Sasuke turns against Orochimaru and begins pursuing his own ambitions.",
  "11:34": "Sasuke recruits Suigetsu and searches for Zabuza's sword.",
  "11:35": "Sasuke seeks out Karin at one of Orochimaru's hideouts.",
  "11:36": "Sasuke approaches Jugo, whose uncontrollable transformations make him a dangerous recruit.",
  "11:37": "The Raikage and Naruto confront their differing beliefs about protecting the jinchuriki.",
  "11:38": "Naruto enters the battlefield and uses his clones to aid the Allied Shinobi Forces.",
  "11:39": "Gaara confronts his reanimated father and learns the truth about his mother's love.",
  "11:40": "Naruto and Killer Bee encounter the reanimated Itachi and Nagato.",
  "11:41": "Itachi challenges Naruto's understanding of responsibility as the battle with Nagato unfolds.",
  "11:42": "The Allied Forces struggle against the Second Mizukage's clam-generated illusions.",
  "11:43": "Naruto searches for a weakness in the Third Raikage's extraordinary defenses.",
  "11:44": "The Second Mizukage reveals his explosive steam clone technique.",
  "11:45": "The battle against the reanimated Mizukage approaches its conclusion.",
  "11:46": "Reinforcements arrive as the Allied Forces face new threats on the battlefield.",
  "11:47": "The reanimated Madara Uchiha demonstrates his overwhelming power against the alliance.",
  "11:48": "The five Kage unite to confront Madara.",
  "11:49": "Naruto and Killer Bee face the masked man and his reanimated jinchuriki.",
  "11:50": "The opposing jinchuriki unleash their tailed-beast powers in battle.",
  "11:51": "Naruto encounters the Four-Tails and learns more about the beasts' identities.",
  "11:52": "The Nine-Tails reflects on its history with Naruto and their changing relationship.",
  "11:53": "Kurama begins to trust Naruto as they confront the other tailed beasts.",
  "11:54": "Naruto and Kurama combine their strength to challenge the masked man's forces.",
  "11:55": "Naruto renews his promise to help the tailed beasts as the battle continues.",
  "11:56": "Sasuke encounters Itachi and follows him toward Kabuto's hideout.",
  "11:57": "The five Kage struggle against Madara while Onoki recalls his convictions.",
  "11:58": "Itachi and Sasuke confront Kabuto and the dangers of ending the Reanimation Jutsu.",
  "11:59": "The Uchiha brothers coordinate their attacks against Kabuto's Sage Mode.",
  "11:60": "Kabuto's past reveals his search for identity and belonging.",
  "11:61": "Kabuto's history with Orochimaru explains the origins of his current ambitions.",
  "11:62": "Itachi activates Izanami to trap Kabuto in a repeating sequence of events.",
  "11:63": "Itachi explains the relationship between Izanagi and Izanami.",
  "11:64": "Itachi shares the truth of his past with Sasuke before bidding him farewell.",
  "11:65": "The Reanimation Jutsu is released, but Madara finds a way to remain.",
  "11:66": "Sasuke revives Orochimaru to seek answers about the village and the shinobi world.",
  "11:67": "Kakashi investigates the connection between his Kamui and the masked man's technique.",
  "11:68": "The masked man's identity is revealed during the confrontation with Naruto and Kakashi.",
  "11:69": "Obito's past with Madara reveals how he survived his presumed death.",
  "11:70": "Obito witnesses a tragedy that transforms his outlook on the world.",
  "11:71": "Madara explains his vision of a dream world and Obito embraces a new path.",
  "12:1": "Sarada questions her family history and the absence of her father, Sasuke.",
  "12:2": "Sarada and Chocho set out to find Sasuke as a mysterious Sharingan user appears.",
  "12:3": "Sarada meets Sasuke and struggles with his distant response while a new enemy threatens them.",
  "12:4": "Sarada confronts her doubts about her family as Naruto helps her understand the bonds connecting them.",

  "1:1": "Naruto Uzumaki struggles to gain recognition in the Hidden Leaf Village, but a forbidden scroll gives him a chance to prove what he is capable of.",
  "1:2": "Naruto meets Konohamaru, the Third Hokage's spirited grandson, and an unlikely rivalry begins as the young ninja tries to earn respect.",
  "1:3": "Naruto, Sasuke and Sakura are brought together as Team 7, setting the stage for a partnership none of them quite knows how to handle.",
  "1:4": "Kakashi puts Team 7 through a demanding survival test, teaching the new squad that individual ability means little without teamwork.",
  "1:5": "Team 7 leaves the village on its first major assignment, only to discover that the mission is far more dangerous than they were led to believe.",
  "1:6": "A mysterious attacker emerges on the road to the Land of Waves, turning Team 7's escort mission into a fight for survival.",
  "1:7": "Team 7 faces Zabuza's threat directly as Naruto and Sasuke are forced to rely on each other to protect their client.",
  "1:8": "Kakashi trains Naruto and Sasuke to climb trees using chakra control, pushing both young ninja to master a skill they cannot simply force.",
  "1:9": "The mysterious masked fighter Haku enters the conflict, revealing a connection to Zabuza and a very different idea of what it means to be a ninja.",
  "1:10": "Sasuke is pushed into a desperate battle against Haku's ice-based technique, while Naruto struggles to find a way to help his teammate.",
  "1:11": "As the battle reaches its breaking point, Naruto's hidden power begins to surface and changes the balance of the fight.",
  "1:12": "Haku makes a devastating choice to protect the person he serves, leaving Naruto to confront the human cost of the shinobi world.",
  "1:13": "The Land of Waves conflict reaches its emotional conclusion, and Team 7 returns with a deeper understanding of what it means to be a ninja.",
  "2:1": "The Chunin Exams begin, bringing young ninja from several villages together for a test that will challenge their skills, judgement and nerve.",
  "2:2": "Sasuke encounters Rock Lee, whose unusual fighting style and speed reveal just how much competition Team 7 will face.",
  "2:3": "The rookie ninja meet one another as rivalries take shape and the scale of the Chunin Exams becomes clear.",
  "2:4": "The first stage of the Chunin Exams gets underway, testing the candidates before they can advance to the next challenge.",
  "2:5": "The candidates face a high-pressure written test in which one decision could end their chance of becoming Chunin.",
  "2:6": "Team 7 enters the Forest of Death, where the second stage of the exam turns survival into a dangerous contest.",
  "2:7": "The teams are hunted and tested in the forest, forcing Naruto and his companions to stay alert as the exam grows more dangerous.",
  "2:8": "A sinister presence appears in the Forest of Death, and Sasuke becomes the focus of a threat far beyond an ordinary exam challenge.",
  "2:9": "Rock Lee's determination to protect Sakura is put to the test as the danger in the forest closes in.",
  "2:10": "Sakura is forced to stand on her own when her teammates cannot protect her, and she begins to discover her own resolve.",
  "2:11": "The battle in the forest intensifies as the young ninja use their signature techniques to survive their opponents.",
  "2:12": "The remaining candidates fight to secure the scrolls they need, with teamwork and endurance becoming just as important as strength.",
  "2:13": "Sasuke faces Yoro during the Forest of Death stage, putting his developing abilities under pressure.",
  "2:14": "Kakashi and Orochimaru come face to face, bringing the danger surrounding Sasuke into sharper focus.",
  "2:15": "The Chunin Exams' female competitors clash as rivalries become personal and each fighter tries to prove her ability.",
  "2:16": "Sakura and Ino settle their long-running rivalry in a contest that tests both their techniques and determination.",
  "2:17": "Kiba and Akamaru take on a new challenge, showing how closely the pair can coordinate in battle.",
  "2:18": "Hinata is pushed to stand up for herself in a difficult confrontation that tests her confidence and Byakugan skills.",
  "2:19": "Rock Lee faces Gaara in a fight that pits Lee's speed and determination against an extraordinary defensive ability.",
  "2:20": "A growing threat surrounds Sasuke as the consequences of the Forest of Death begin to catch up with Team 7.",
  "2:21": "Ebisu returns to help Naruto improve, but the young ninja's training takes an unexpected turn.",
  "2:22": "Naruto reunites with Jiraiya, whose unconventional methods offer a new route to developing his abilities.",
  "2:23": "Jiraiya introduces Naruto to the Summoning Jutsu, beginning a demanding new stage in his training.",
  "2:24": "Naruto confronts the Nine-Tails sealed inside him and begins to understand the source of the power he has struggled to control.",
  "2:25": "Gaara's dangerous nature becomes increasingly clear as the Chunin Exams expose the darkness beneath his calm exterior.",
  "2:26": "The Hyuga Byakugan is tested against Naruto's shadow-clone tactics in a clash of contrasting styles.",
  "2:27": "Neji's defensive abilities are put to the test as the limits of his Byakugan technique are challenged.",
  "2:28": "Shikamaru relies on strategy and careful observation as he faces Temari in a battle of wits.",
  "2:29": "Sasuke draws on his inner resolve as the pressure surrounding the exams continues to build.",
  "2:30": "Sasuke develops a powerful new technique, but mastering it brings its own risks and consequences.",
  "2:31": "Orochimaru's threat against the Third Hokage becomes more immediate as the danger to the Hidden Leaf grows.",
  "2:32": "The village begins tracking the enemy as the invasion threat develops and the Hokage's past comes into focus.",
  "2:33": "Hiruzen's history and the burden of leadership become central as the crisis facing the Hidden Leaf escalates.",
  "2:34": "The Third Hokage turns to a forbidden technique in a desperate attempt to stop Orochimaru.",
  "2:35": "Sasuke's choices become increasingly urgent as he is pushed towards a decision that could change his future.",
  "2:36": "The conflict with Gaara reveals the opposing forces shaping his identity and the danger he poses to those around him.",
  "2:37": "Gaara's transformation unleashes a terrifying new threat, forcing his opponents to confront the full extent of his power.",
  "2:38": "The Third Hokage's final stand brings the invasion conflict to a close and leaves the Hidden Leaf facing the consequences.",
  "3:1": "Itachi Uchiha and Kisame Hoshigaki arrive in the Hidden Leaf, drawing the village into a new danger connected to Naruto and the Nine-Tails.",
  "3:2": "Sasuke confronts Itachi in a clash between Sharingan users, forcing him to face the gulf between his current abilities and his brother's power.",
  "3:3": "Itachi and Kisame's pursuit brings Naruto into contact with Jiraiya, whose intervention reveals the danger Akatsuki poses and begins a new stage in Naruto's training.",
  "3:4": "The clash with Itachi leaves Sasuke confronting the gap between himself and his brother, deepening his determination to gain the power needed for revenge."
};

let discoveryCache = [];
let discoveryCacheTime = 0;
let discoveryPromise = null;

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
  "narucannon:3:1": "https://animehistory.org/uploads/screencaps/naruto-episode-081-return-of-the-morning-mist/cap_19-28_ff08.jpg",
  "narucannon:3:2": "https://animehistory.org/uploads/screencaps/naruto-episode-082-eye-to-eye-sharingan-vs-sharingan_/cap_06-08_ea91.jpg",
  "narucannon:3:3": "https://animehistory.org/uploads/screencaps/naruto-episode-084-roar_-chidori_-brother-vs-brother_/cap_01-43_8ff8.jpg",
  "narucannon:3:4": "https://animehistory.org/uploads/screencaps/naruto-episode-085-hate-among-the-uchihas-the-last-of-the-clan_/cap_01-43_ac9d.jpg",
  "narucannon:3:5": "https://animehistory.org/uploads/screencaps/naruto-episode-086-a-new-training-begins-i-will-be-strong_/cap_01-46_0ad8.jpg",
  "narucannon:3:6": "https://www.animehistory.org/uploads/screencaps/naruto-episode-087-keep-on-training-pop-goes-the-water-balloon_/cap_01-46_cb26.jpg",
  "narucannon:3:7": "https://www.animehistory.org/uploads/screencaps/naruto-episode-088-focal-point-the-mark-of-the-leaf/cap_01-40_4e27.jpg",
  "narucannon:3:8": "https://www.animehistory.org/uploads/screencaps/naruto-episode-089-an-impossible-choice-the-pain-within-tsunade_s-heart/cap_01-46_70b6.jpg",
  "narucannon:3:9": "https://www.animehistory.org/uploads/screencaps/naruto-episode-090-unforgivable_-a-total-lack-of-respect_/cap_01-46_aeac.jpg",
  "narucannon:3:10": "https://www.animehistory.org/uploads/screencaps/naruto-episode-091-inheritance_-the-necklace-of-death_/cap_01-46_9eb7.jpg",
  "narucannon:3:11": "https://www.animehistory.org/uploads/screencaps/naruto-episode-092-a-dubious-offer_-tsunade_s-choice_/cap_01-46_6b6b.jpg",
  "narucannon:3:12": "https://www.animehistory.org/uploads/screencaps/naruto-episode-093-breakdown_-the-deal-is-off_/cap_01-46_782f.jpg",
  "narucannon:4:1": "https://www.animehistory.org/uploads/screencaps/naruto-episode-098-tsunade_s-warning-ninja-no-more_/cap_01-46_dfec.jpg",
  "narucannon:4:2": "https://animehistory.org/uploads/screencaps/naruto-episode-099-the-will-of-fire-still-burns_/cap_01-46_93cf.jpg",
  "narucannon:4:3": "https://www.animehistory.org/uploads/screencaps/naruto-episode-100-sensei-and-student-the-bond-of-the-shinobi/cap_01-46_b040.jpg",
  "narucannon:4:4": "https://www.animehistory.org/uploads/screencaps/naruto-episode-107-the-battle-begins-naruto-vs-sasuke/cap_01-50_9833.jpg",
  "narucannon:4:5": "https://www.animehistory.org/uploads/screencaps/naruto-episode-108-bitter-rivals-and-broken-bonds/cap_08-12_3b2a.jpg",
  "narucannon:4:6": "https://animehistory.org/uploads/screencaps/naruto-episode-109-an-invitation-from-the-sound/cap_20-36_8fa3.jpg",
  "narucannon:4:7": "https://www.animehistory.org/uploads/screencaps/naruto-episode-110-formation_-the-sasuke-retrieval-squad/cap_08-07_bf8c.jpg",
  "narucannon:4:8": "https://animehistory.org/uploads/screencaps/naruto-episode-111-sound-vs-leaf/cap_17-43_5a88.jpg",
  "narucannon:4:9": "https://animehistory.org/uploads/screencaps/naruto-episode-112-squad-mutiny-everything-falls-apart_/cap_07-12_97a2.jpg",
  "narucannon:4:10": "https://www.animehistory.org/uploads/screencaps/naruto-episode-113-full-throttle-power_-choji_-ablaze_/cap_20-44_49c1.jpg",
  "narucannon:4:11": "https://www.animehistory.org/uploads/screencaps/naruto-episode-114-good-bye-old-friend--_-i_ll-always-believe-in-you_/cap_07-06_b83d.jpg",
  "narucannon:4:12": "https://animehistory.org/uploads/screencaps/naruto-episode-115-your-opponent-is-me_/cap_07-06_2219.jpg",
  "narucannon:5:1": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E001-Homecoming/cap_00-16-04_7aca.jpg",
  "narucannon:5:2": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E002-The-Akatsuki-Makes-Its-Move/cap_00-14-21_0d2b.jpg",
  "narucannon:5:3": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E003-The-Results-of-Training/cap_00-14-37_65d4.jpg",
  "narucannon:5:4": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E004-The-Jinchuriki-of-Sand/cap_00-14-36_326f.jpg",
  "narucannon:5:5": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E005-The-Kazekage-Stands-Tall/cap_00-19-00_6315.jpg",
  "narucannon:5:6": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E006-Mission-Cleared/cap_00-11-24_23e3.jpg",
  "narucannon:5:7": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E007-Run-Kankuro/cap_00-17-56_158b.jpg",
  "narucannon:5:8": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E008-Team-Kakashi-Deployed/cap_00-18-09_218c.jpg",
  "narucannon:5:9": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E009-The-Jinchuriki-s-Tears/cap_00-14-41_62d2.jpg",
  "narucannon:5:10": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E010-Sealing-Jutsu-Nine-Phantom-Dragons/cap_00-18-42_08a3.jpg",
  "narucannon:5:11": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E011-The-Medical-Ninja-s-Student/cap_00-19-26_5a5b.jpg",
  "narucannon:5:12": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E012-The-Retired-Granny-s-Resolve/cap_00-14-46_30f6.jpg",
  "narucannon:5:13": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E013-A-Meeting-With-Destiny/cap_00-14-41_2489.jpg",
  "narucannon:6:1": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E014-Naruto-s-Growth/cap_00-16-36_77f0.jpg",
  "narucannon:6:2": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E015-The-Secret-Weapon-is-Called/cap_00-18-46_38ac.jpg",
  "narucannon:6:3": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E016-The-Secret-of-Jinchuriki/cap_00-18-43_6e77.jpg",
  "narucannon:6:4": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E017-The-Death-of-Gaara/cap_00-16-21_1708.jpg",
  "narucannon:6:5": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E018-Charge-Tactic-Button-Hook-Entry/cap_00-18-33_3bea.jpg",
  "narucannon:6:6": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E019-Traps-Activate-Team-Guy-s-Enemy/cap_00-16-21_77c9.jpg",
  "narucannon:6:7": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E020-Hiruko-vs-Two-Kunoichi/cap_00-16-36_6de6.jpg",
  "narucannon:6:8": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E021-Sasori-s-Real-Face/cap_00-16-15_79c3.jpg",
  "narucannon:6:9": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E022-Chiyo-s-Secret-Skills/cap_00-16-20_4b94.jpg",
  "narucannon:6:10": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E023-Father-and-Mother/cap_00-18-38_3a0e.jpg",
  "narucannon:6:11": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E024-The-Third-Kazekage/cap_00-16-40_6ef3.jpg",
  "narucannon:7:1": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E025-Three-Minutes-Between-Life-and-Death/cap_00-19-12_51fc.jpg",
  "narucannon:7:2": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E026-Puppet-Fight-10-vs-100/cap_00-18-31_3ecb.jpg",
  "narucannon:7:3": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E027-Impossible-Dream/cap_00-18-34_620b.jpg",
  "narucannon:7:4": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E028-Beasts-Alive-Again/cap_00-14-37_01ab.jpg",
  "narucannon:7:5": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E029-Kakashi-Enlightened/cap_00-06-44_3f20.jpg",
  "narucannon:7:6": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E030-Aesthetics-of-an-Instant/cap_00-16-22_31f5.jpg",
  "narucannon:7:7": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E031-The-Legacy/cap_00-19-16_338c.jpg",
  "narucannon:7:8": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E032-Return-of-the-Kazekage/cap_00-14-37_7d1b.jpg",
  "narucannon:7:9": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E033-The-New-Target/cap_00-17-35_18b8.jpg",
  "narucannon:7:10": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E034-Formation-New-Team-Kakashi/cap_00-19-40_1118.jpg",
  "narucannon:7:11": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E035-An-Unnecessary-Addition/cap_00-18-32_25c4.jpg",
  "narucannon:7:12": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E036-The-Fake-Smile/cap_00-06-39_631e.jpg",
  "narucannon:8:1": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E037-Untitled/cap_00-19-01_6384.jpg",
  "narucannon:8:2": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E038-Simulation/cap_00-18-24_35d3.jpg",
  "narucannon:8:3": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E039-The-Tenchi-Bridge/cap_00-18-24_1f3c.jpg",
  "narucannon:8:4": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E040-The-Nine-Tails-Unleashed/cap_00-17-47_4f58.jpg",
  "narucannon:8:5": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E041-The-Top-Secret-Mission-Begins/cap_00-18-32_1832.jpg",
  "narucannon:8:6": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E042-Orochimaru-vs-Jinchuriki/cap_00-18-23_49ae.jpg",
  "narucannon:8:7": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E043-Sakura-s-Tears/cap_00-19-27_4517.jpg",
  "narucannon:8:8": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E044-The-Secret-of-the-Battle/cap_00-18-52_7fd9.jpg",
  "narucannon:8:9": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E045-The-Consequences-of-Betrayal/cap_00-18-39_1654.jpg",
  "narucannon:8:10": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E046-The-Unfinished-Page/cap_00-18-33_39a6.jpg",
  "narucannon:8:11": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E047-Infiltration-The-Den-of-the-Snake/cap_00-19-07_2da0.jpg",
  "narucannon:8:13": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E049-Something-Important/cap_00-18-03_6342.jpg",
  "narucannon:8:14": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E050-The-Picture-Book-s-Story/cap_00-18-09_43aa.jpg",
  "narucannon:8:15": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E051-Reunion/cap_00-17-47_701f.jpg",
  "narucannon:8:16": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E052-The-Power-of-Uchiha/cap_00-18-05_1f5f.jpg",
  "narucannon:9:1": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E142-Battle-of-Unikyo/cap_00-01-34_686b.jpg",
  "narucannon:9:2": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E143-The-Eight-Tails-vs-Sasuke/cap_00-01-34_0557.jpg",
  "narucannon:9:3": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E152-Somber-News/cap_00-01-34_0a09.jpg",
  "narucannon:9:4": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E153-Following-the-Master-s-Shadow/cap_00-01-34_116e.jpg",
  "narucannon:9:5": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E154-Decryption/cap_00-01-34_1b47.jpg",
  "narucannon:9:6": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E155-The-First-Challenge/cap_00-01-34_0609.jpg",
  "narucannon:9:7": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E156-Surpassing-the-Master/cap_00-01-34_380b.jpg",
  "narucannon:9:8": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E157-Assault-on-the-Leaf-Village/cap_00-01-34_40c8.jpg",
  "narucannon:9:9": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E158-Power-to-Believe/cap_00-01-34_347f.jpg",
  "narucannon:9:10": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E159-Pain-vs-Kakashi/cap_00-01-34_06ab.jpg",
  "narucannon:9:11": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E160-Mystery-of-Pain/cap_00-01-34_68ee.jpg",
  "narucannon:9:12": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E161-Surname-Is-Sarutobi-Given-Name-Konohamaru/cap_00-01-34_263a.jpg",
  "narucannon:9:13": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E162-Pain-to-the-World/cap_00-01-34_41e6.jpg",
  "narucannon:9:14": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E163-Explode-Sage-Mode/cap_00-01-34_1fd1.jpg",
  "narucannon:9:15": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E164-Danger-Sage-Mode-Limit-Reached/cap_00-01-34_0609.jpg",
  "narucannon:10:1": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E197-The-Sixth-Hokage-Danzo/cap_00-01-34_2f41.jpg",
  "narucannon:10:2": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E198-Five-Kage-Summit-s-Eve/cap_00-01-34_6a5b.jpg",
  "narucannon:10:3": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E199-Enter-the-Five-Kage/cap_00-01-34_5b25.jpg",
  "narucannon:10:4": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E200-Naruto-s-Plea/cap_00-01-34_613c.jpg",
  "narucannon:10:5": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E201-Painful-Decision/cap_00-01-34_5293.jpg",
  "narucannon:10:6": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E202-Racing-Lightning/cap_00-01-34_7d98.jpg",
  "narucannon:10:7": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E203-Sasuke-s-Ninja-Way/cap_00-01-34_5309.jpg",
  "narucannon:10:8": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E204-Power-of-the-Five-Kage/cap_00-01-34_0160.jpg",
  "narucannon:10:9": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E205-Declaration-of-War/cap_00-01-34_013d.jpg",
  "narucannon:10:10": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E206-Sakura-s-Feelings/cap_00-01-34_212f.jpg",
  "narucannon:10:11": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E207-The-Tailed-Beast-vs-The-Tailless-Tailed-Beast/cap_00-01-34_3af7.jpg",
  "narucannon:10:12": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E208-As-One-s-Friend/cap_00-01-34_168b.jpg",
  "narucannon:10:14": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E210-The-Forbidden-Visual-Jutsu/cap_00-01-34_5eba.jpg",
  "narucannon:11:1": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E082-Team-Ten/cap_00-14-14_3424.jpg",
  "narucannon:11:2": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E083-Target-Locked-On/cap_00-14-27_0b21.jpg",
  "narucannon:11:3": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E084-Kakuzu-s-Abilities/cap_00-14-35_0e76.jpg",
  "narucannon:11:4": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E085-The-Terrifying-Secret/cap_00-14-12_69b4.jpg",
  "narucannon:11:5": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E086-Shikamaru-s-Genius/cap_00-14-31_0468.jpg",
  "narucannon:11:6": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E087-When-You-Curse-Someone-You-Dig-Your-Own-Grave/cap_00-13-01_5b24.jpg",
  "narucannon:11:7": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E088-Wind-Style-Rasen-Shuriken/cap_00-18-01_1574.jpg",
  "narucannon:11:8": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E089-The-Price-of-Power/cap_00-19-20_11a1.jpg",
  "narucannon:11:9": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E090-A-Shinobi-s-Determination/cap_00-15-45_00a1.jpg",
  "narucannon:11:10": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E091-Discovering-Orochimaru-s-Hideout/cap_00-15-40_424f.jpg",
  "narucannon:11:11": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E092-Encounter/cap_00-15-27_285e.jpg",
  "narucannon:11:12": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E093-Connecting-Hearts/cap_00-14-04_464a.jpg",
  "narucannon:11:13": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E094-A-Night-of-Rain/cap_00-14-20_5db1.jpg",
  "narucannon:11:14": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E095-The-Two-Charms/cap_00-14-18_23da.jpg",
  "narucannon:11:15": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E096-The-Unseeing-Enemy/cap_00-14-51_75b7.jpg",
  "narucannon:11:16": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E097-The-Labyrinth-of-Distorted-Reflection/cap_00-14-33_5e9f.jpg",
  "narucannon:11:17": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E098-The-Target-Appears/cap_00-14-19_4ac1.jpg",
  "narucannon:11:18": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E099-The-Rampaging-Tailed-Beast/cap_00-14-53_51d4.jpg",
  "narucannon:11:19": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E100-Inside-the-Mist/cap_00-14-33_1666.jpg",
  "narucannon:11:20": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E101-Everyone-s-Feelings/cap_00-14-28_14af.jpg",
  "narucannon:11:21": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E102-Regroup/cap_00-14-53_15ae.jpg",
  "narucannon:11:22": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E103-The-Four-Corner-Sealing-Barrier/cap_00-14-34_7ead.jpg",
  "narucannon:11:23": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E104-Breaking-the-Crystal-Style/cap_00-16-07_5943.jpg",
  "narucannon:11:24": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E105-The-Battle-Over-the-Barrier/cap_00-14-43_417a.jpg",
  "narucannon:11:25": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E106-Red-Camellia/cap_00-14-28_3d5d.jpg",
  "narucannon:11:26": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E107-Strange-Bedfellows/cap_00-14-43_3acd.jpg",
  "narucannon:11:27": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E108-Guidepost-of-the-Camellia/cap_00-14-34_6e34.jpg",
  "narucannon:11:28": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E109-Counterattack-of-the-Curse-Mark/cap_00-16-13_2fff.jpg",
  "narucannon:11:29": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E110-Memory-of-Guilt/cap_00-14-29_20fc.jpg",
  "narucannon:11:30": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E111-Shattered-Promise/cap_00-16-03_0ce4.jpg",
  "narucannon:11:31": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E112-A-Place-to-Return-To/cap_00-14-47_5fd3.jpg",
  "narucannon:11:32": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E113-The-Serpent-s-Pupil/cap_00-16-26_1d7d.jpg",
  "narucannon:11:33": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E114-Eye-of-the-Hawk/cap_00-16-01_3e47.jpg",
  "narucannon:11:34": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E115-Zabuza-s-Blade/cap_00-16-07_2e3f.jpg",
  "narucannon:11:35": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E116-Guardian-of-the-Iron-Wall/cap_00-16-13_6ca1.jpg",
  "narucannon:11:36": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E117-Jugo-of-the-Northern-Hideout/cap_00-16-17_3bb4.jpg",
  "narucannon:11:37": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E283-Two-Suns/cap_00-01-34_0caa.jpg",
  "narucannon:11:38": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E296-Naruto-Enters-the-Battle/cap_00-01-34_78a3.jpg",
  "narucannon:11:39": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E297-A-Father-s-Hope-A-Mother-s-Love/cap_00-01-34_3f98.jpg",
  "narucannon:11:40": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E298-Contact-Naruto-vs-Itachi/cap_00-01-34_4be3.jpg",
  "narucannon:11:41": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E299-The-Acknowledged-One/cap_00-01-34_750f.jpg",
  "narucannon:11:42": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E300-The-Mizukage-the-Giant-Clam-and-the-Mirage/cap_00-01-34_1d16.jpg",
  "narucannon:11:43": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E301-Paradox/cap_00-01-34_6a3d.jpg",
  "narucannon:11:44": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E302-Terror-The-Steam-Imp/cap_00-01-34_3846.jpg",
  "narucannon:11:45": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E307-Fading-Moonlight/cap_00-01-34_4764.jpg",
  "narucannon:11:52": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E327-Nine-Tails/cap_00-01-34_5e71.jpg",
  "narucannon:11:55": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E330-The-Promise-of-Victory/cap_00-01-34_69a0.jpg",
  "narucannon:11:61": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E336-Kabuto-Yakushi/cap_00-01-34_1c3e.jpg",
  "narucannon:4:13": "https://animehistory.org/uploads/screencaps/naruto-episode-116-360-degrees-of-vision-the-byakugan_s-blind-spot/cap_07-06_de80.jpg",
  "narucannon:4:14": "https://www.animehistory.org/uploads/screencaps/naruto-episode-117-losing-is-not-an-option_/cap_19-06_aef4.jpg",
  "narucannon:4:15": "https://animehistory.org/uploads/screencaps/naruto-episode-118-the-vessel-arrives-too-late/cap_07-57_40ad.jpg",
  "narucannon:4:16": "https://animehistory.org/uploads/screencaps/naruto-episode-119-miscalculation-a-new-enemy-appears_/cap_07-15_e974.jpg",
  "narucannon:4:17": "https://animehistory.org/uploads/screencaps/naruto-episode-120-roar-and-howl_-the-ultimate-tag-team/cap_08-20_6fe5.jpg",
  "narucannon:4:18": "https://animehistory.org/uploads/screencaps/naruto-episode-121-to-each-his-own-battle/cap_09-08_805a.jpg",
  "narucannon:4:19": "https://animehistory.org/uploads/screencaps/naruto-episode-122-fakeout-shikamaru_s-comeback_/cap_06-32_880b.jpg",
  "narucannon:4:20": "https://animehistory.org/uploads/screencaps/naruto-episode-123-the-leaf_s-handsome-devil_/cap_07-10_2380.jpg",
  "narucannon:4:21": "https://animehistory.org/uploads/screencaps/naruto-episode-124-the-beast-within/cap_07-10_2b5c.jpg",
  "narucannon:4:22": "https://animehistory.org/uploads/screencaps/naruto-episode-125-the-sand-shinobi-allies-of-the-leaf/cap_06-23_97f4.jpg",
  "narucannon:0:1": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E119-Boys-Life-on-the-Battlefield-Part-1/cap_00-01-34_3d61.jpg",
  "narucannon:8:12": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E048-Bonds/cap_00-18-24_5401.jpg",
  "narucannon:10:13": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E209-Danzo-s-Right-Arm/cap_00-01-34_1aa8.jpg",
  "narucannon:11:46": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E321-Reinforcements-Arrive/cap_00-01-34_0865.jpg",
  "narucannon:11:48": "https://animehistory.org/uploads/screencaps/Naruto-Shippuden-E323-The-Five-Kage-Assemble/cap_00-01-34_3198.jpg",
  "narucannon:11:47": "https://cmsapi-frontend.naruto-official.com/site/api/naruto/Image/get?path=%2Fnaruto%2Fimport%2Fimages%2Fnaruto02%2F301%EF%BD%9E400%2F322%2FC004_r1_0045.jpg",
  "narucannon:11:49": "https://www.narutogt.it/files/gallerie/tv/shippuden/324/Naruto-Shippuuden-episode-324-screenshot-011.jpg",
  "narucannon:11:50": "https://s2.dmcdn.net/v/3u-qn1LwAgTm1T72J/x720",
  "narucannon:11:54": "https://www.narutogt.it/files/gallerie/tv/shippuden/329/Naruto-Shippuuden-episode-329-screenshot-017.jpg",
  "narucannon:11:57": "https://www.narutogt.it/files/gallerie/tv/shippuden/332/Naruto-Shippuuden-episode-332-screenshot-002.jpg",
  "narucannon:11:62": "https://www.narutogt.it/files/gallerie/tv/shippuden/337/Naruto-Shippuuden-episode-337-screenshot-003.jpg",
  "narucannon:11:63": "https://caribgamer.files.wordpress.com/2013/11/vlcsnap-2013-11-14-16h31m01s62.png",
  "narucannon:11:65": "https://www.narutogt.it/files/gallerie/tv/shippuden/340/Naruto-Shippuuden-episode-340-screenshot-008.jpg",
  "narucannon:11:51": "https://www.narutogt.it/files/gallerie/tv/shippuden/326/Naruto-Shippuuden-episode-326-screenshot-003.jpg",
  "narucannon:11:56": "https://www.narutogt.it/files/gallerie/tv/shippuden/331/Naruto-Shippuuden-episode-331-screenshot-058.jpg",
  "narucannon:11:58": "https://www.narutogt.it/files/gallerie/tv/shippuden/333/Naruto-Shippuuden-episode-333-screenshot-013.jpg",
  "narucannon:11:64": "https://www.narutogt.it/files/gallerie/tv/shippuden/339/Naruto-Shippuuden-episode-339-screenshot-041.jpg",
  "narucannon:11:66": "https://www.narutogt.it/files/gallerie/tv/shippuden/341/Naruto-Shippuuden-episode-341-screenshot-008.jpg",
  "narucannon:11:67": "https://www.narutogt.it/files/gallerie/tv/shippuden/342/Naruto-Shippuuden-episode-342-screenshot-012.jpg",
  "narucannon:11:68": "https://www.narutogt.it/files/gallerie/tv/shippuden/343/004.jpg",
  "narucannon:11:53": "https://www.narutogt.it/files/gallerie/tv/shippuden/328/Naruto-Shippuuden-episode-328-screenshot-015.jpg",
  "narucannon:11:59": "https://animekombats.com/wp-content/uploads/2025/04/Itach-Sasuke-vs-Kabuto-1.jpg",
  "narucannon:11:60": "https://statics.tver.jp/images/content/thumbnail/episode/large/ep50e5fy8f.jpg?v=3",
  "narucannon:11:69": "https://relifeanime.files.wordpress.com/2014/01/1171.jpg",
  "narucannon:11:70": "https://img2.wikia.nocookie.net/__cb20140116130913/naruto/images/2/24/I%27m_in_Hell.png",
  "narucannon:11:71": "https://dailyanimeart.com/wp-content/uploads/2014/01/obito-looks-at-rin-dead1.jpg?w=1024",
  "narucannon:12:1": "https://www.animeadmirers.com/boruto_imgs/boruto_ep19pic03.jpg",
  "narucannon:12:2": "https://www.animeadmirers.com/boruto_imgs/boruto_ep20pic02.jpg",
  "narucannon:12:3": "https://www.animeadmirers.com/boruto_imgs/boruto_ep21pic04.jpg",
  "narucannon:12:4": "https://www.animeadmirers.com/boruto_imgs/boruto_ep22pic03.jpg"
};

const episodeMetadataOverrides = {
"narucannon:3:5": {"title": "A New Training Begins: I Will Be Strong!"},
"narucannon:3:6": {"title": "Keep on Training: Pop Goes the Water Balloon!"},
"narucannon:3:7": {"title": "Focal Point: The Mark of the Leaf"},
"narucannon:3:8": {"title": "An Impossible Choice: The Pain Within Tsunade's Heart"},
"narucannon:3:9": {"title": "Unforgivable! A Total Lack of Respect!"},
"narucannon:3:10": {"title": "Inheritance! The Necklace of Death!"},
"narucannon:3:11": {"title": "A Dubious Offer! Tsunade's Choice!"},
"narucannon:3:12": {"title": "Breakdown! The Deal Is Off!"},
"narucannon:4:1": {"title": "Tsunade's Warning: Ninja No More!"},
"narucannon:4:2": {"title": "The Will of Fire Still Burns!"},
"narucannon:4:3": {"title": "Sensei and Student: The Bond of the Shinobi"},
"narucannon:4:4": {"title": "The Battle Begins: Naruto vs. Sasuke"},

  "narucannon:5:1": {
    "title": "Homecoming"
  },
  "narucannon:5:2": {
    "title": "The Akatsuki Makes Its Move"
  },
  "narucannon:5:3": {
    "title": "The Results of Training"
  },
  "narucannon:5:4": {
    "title": "The Jinchuriki of the Sand"
  },
  "narucannon:5:5": {
    "title": "The Kazekage Stands Tall"
  },
  "narucannon:5:6": {
    "title": "Mission Cleared"
  },
  "narucannon:5:7": {
    "title": "Run, Kankuro"
  },
  "narucannon:5:8": {
    "title": "Team Kakashi, Deployed"
  },
  "narucannon:5:9": {
    "title": "The Jinchuriki's Tears"
  },
  "narucannon:5:10": {
    "title": "Sealing Jutsu: Nine Phantom Dragons"
  },
  "narucannon:5:11": {
    "title": "The Medical Ninja's Student"
  },
  "narucannon:5:12": {
    "title": "The Retired Granny's Determination"
  },
  "narucannon:5:13": {
    "title": "A Meeting With Destiny"
  },
  "narucannon:6:1": {
    "title": "Naruto's Growth"
  },
  "narucannon:6:2": {
    "title": "The Secret Weapon Is Called..."
  },
  "narucannon:6:3": {
    "title": "The Secret of Jinchuriki"
  },
  "narucannon:6:4": {
    "title": "The Death of Gaara!"
  },
  "narucannon:6:5": {
    "title": "Charge Tactic! Button Hook Entry!!"
  },
  "narucannon:6:6": {
    "title": "Traps Activate! Team Guy's Enemy"
  },
  "narucannon:6:7": {
    "title": "Hiruko vs. Two Kunoichi!"
  },
  "narucannon:6:8": {
    "title": "Sasori's Real Face"
  },
  "narucannon:6:9": {
    "title": "Chiyo's Secret Skills"
  },
  "narucannon:6:10": {
    "title": "Father and Mother"
  },
  "narucannon:6:11": {
    "title": "The Third Kazekage"
  },
  "narucannon:7:1": {
    "title": "Three Minutes Between Life and Death"
  },
  "narucannon:7:2": {
    "title": "Puppet Fight: 10 vs. 100!"
  },
  "narucannon:7:3": {
    "title": "Impossible Dream"
  },
  "narucannon:7:4": {
    "title": "Beasts: Alive Again!"
  },
  "narucannon:7:5": {
    "title": "Kakashi Enlightened!"
  },
  "narucannon:7:6": {
    "title": "Aesthetics of an Instant"
  },
  "narucannon:7:7": {
    "title": "The Legacy"
  },
  "narucannon:7:8": {
    "title": "Return of the Kazekage"
  },
  "narucannon:7:9": {
    "title": "The New Target"
  },
  "narucannon:7:10": {
    "title": "Formation! New Team Kakashi!"
  },
  "narucannon:7:11": {
    "title": "An Unnecessary Addition"
  },
  "narucannon:7:12": {
    "title": "The Fake Smile"
  },
  "narucannon:8:1": {
    "title": "Team Kakashi Deployed"
  },
  "narucannon:8:2": {
    "title": "Simulation"
  },
  "narucannon:8:3": {
    "title": "The Tenchi Bridge"
  },
  "narucannon:8:4": {
    "title": "The Nine-Tails Unleashed"
  },
  "narucannon:8:5": {
    "title": "The Top-Secret Mission Begins"
  },
  "narucannon:8:6": {
    "title": "Orochimaru vs. Jinchuriki"
  },
  "narucannon:8:7": {
    "title": "Sakura's Tears"
  },
  "narucannon:8:8": {
    "title": "The Secret of the Battle!"
  },
  "narucannon:8:9": {
    "title": "The Consequences of Betrayal"
  },
  "narucannon:8:10": {
    "title": "The Uncompleted Page"
  },
  "narucannon:8:11": {
    "title": "Infiltration: The Den of the Snake!"
  },
  "narucannon:8:12": {
    "title": "Bonds"
  },
  "narucannon:8:13": {
    "title": "Something Important..."
  },
  "narucannon:8:14": {
    "title": "The Picture Book's Story"
  },
  "narucannon:8:15": {
    "title": "Reunion"
  },
  "narucannon:8:16": {
    "title": "The Power of Uchiha"
  },
  "narucannon:9:1": {
    "title": "Battle of Unikyo"
  },
  "narucannon:9:2": {
    "title": "The Eight-Tails vs. Sasuke"
  },
  "narucannon:9:3": {
    "title": "Somber News"
  },
  "narucannon:9:4": {
    "title": "Following the Master's Shadow"
  },
  "narucannon:9:5": {
    "title": "Decryption"
  },
  "narucannon:9:6": {
    "title": "The First Challenge"
  },
  "narucannon:9:7": {
    "title": "Surpassing the Master"
  },
  "narucannon:9:8": {
    "title": "Assault on the Leaf Village"
  },
  "narucannon:9:9": {
    "title": "Power to Believe"
  },
  "narucannon:9:10": {
    "title": "Pain vs. Kakashi"
  },
  "narucannon:9:11": {
    "title": "Mystery of Pain"
  },
  "narucannon:9:12": {
    "title": "Surname Is Sarutobi, Given Name, Konohamaru!"
  },
  "narucannon:9:13": {
    "title": "Pain to the World"
  },
  "narucannon:9:14": {
    "title": "Explode! Sage Mode"
  },
  "narucannon:9:15": {
    "title": "Danger! Sage Mode Limit Reached"
  },
  "narucannon:10:1": {
    "title": "The Sixth Hokage, Danzo"
  },
  "narucannon:10:2": {
    "title": "Five Kage Summit's Eve"
  },
  "narucannon:10:3": {
    "title": "Enter the Five Kage!"
  },
  "narucannon:10:4": {
    "title": "Naruto's Plea"
  },
  "narucannon:10:5": {
    "title": "Painful Decision"
  },
  "narucannon:10:6": {
    "title": "Racing Lightning"
  },
  "narucannon:10:7": {
    "title": "Sasuke's Ninja Way"
  },
  "narucannon:10:8": {
    "title": "Power of the Five Kage"
  },
  "narucannon:10:9": {
    "title": "Declaration of War"
  },
  "narucannon:10:10": {
    "title": "Sakura's Feelings"
  },
  "narucannon:10:11": {
    "title": "The Tailed Beast vs. The Tailless Tailed Beast"
  },
  "narucannon:10:12": {
    "title": "As One's Friend"
  },
  "narucannon:10:13": {
    "title": "Danzo's Right Arm"
  },
  "narucannon:10:14": {
    "title": "The Forbidden Visual Jutsu"
  },
  "narucannon:11:1": {
    "title": "Team Ten"
  },
  "narucannon:11:2": {
    "title": "Target: Locked On"
  },
  "narucannon:11:3": {
    "title": "Kakuzu's Abilities"
  },
  "narucannon:11:4": {
    "title": "The Terrifying Secret"
  },
  "narucannon:11:5": {
    "title": "Shikamaru's Genius"
  },
  "narucannon:11:6": {
    "title": "When You Curse Someone, You Dig Your Own Grave"
  },
  "narucannon:11:7": {
    "title": "Wind Style: Rasen Shuriken!"
  },
  "narucannon:11:8": {
    "title": "The Price of Power"
  },
  "narucannon:11:9": {
    "title": "A Shinobi's Determination"
  },
  "narucannon:11:10": {
    "title": "Discovering Orochimaru's Hideout"
  },
  "narucannon:11:11": {
    "title": "Encounter"
  },
  "narucannon:11:12": {
    "title": "Connecting Hearts"
  },
  "narucannon:11:13": {
    "title": "A Night of Rain"
  },
  "narucannon:11:14": {
    "title": "The Two Charms"
  },
  "narucannon:11:15": {
    "title": "The Unseeing Enemy"
  },
  "narucannon:11:16": {
    "title": "The Labyrinth of Distorted Reflection"
  },
  "narucannon:11:17": {
    "title": "The Target Appears"
  },
  "narucannon:11:18": {
    "title": "The Rampaging Tailed Beast"
  },
  "narucannon:11:19": {
    "title": "Inside the Mist"
  },
  "narucannon:11:20": {
    "title": "Everyone's Feelings"
  },
  "narucannon:11:21": {
    "title": "Regroup!"
  },
  "narucannon:11:22": {
    "title": "The Four-Corner Sealing Barrier"
  },
  "narucannon:11:23": {
    "title": "Breaking the Crystal Style"
  },
  "narucannon:11:24": {
    "title": "The Battle Over the Barrier"
  },
  "narucannon:11:25": {
    "title": "Red Camellia"
  },
  "narucannon:11:26": {
    "title": "Strange Bedfellows"
  },
  "narucannon:11:27": {
    "title": "Guidepost of the Camellia"
  },
  "narucannon:11:28": {
    "title": "Counterattack of the Curse Mark"
  },
  "narucannon:11:29": {
    "title": "Memory of Guilt"
  },
  "narucannon:11:30": {
    "title": "Shattered Promise"
  },
  "narucannon:11:31": {
    "title": "A Place to Return To"
  },
  "narucannon:11:32": {
    "title": "The Serpent's Pupil"
  },
  "narucannon:11:33": {
    "title": "Eye of the Hawk"
  },
  "narucannon:11:34": {
    "title": "Zabuza's Blade"
  },
  "narucannon:11:35": {
    "title": "Guardian of the Iron Wall"
  },
  "narucannon:11:36": {
    "title": "Jugo of the Northern Hideout"
  },
  "narucannon:11:37": {
    "title": "Two Suns"
  },
  "narucannon:11:38": {
    "title": "Naruto Enters the Battle"
  },
  "narucannon:11:39": {
    "title": "A Father's Hope, A Mother's Love"
  },
  "narucannon:11:40": {
    "title": "Contact! Naruto vs. Itachi"
  },
  "narucannon:11:41": {
    "title": "The Acknowledged One"
  },
  "narucannon:11:42": {
    "title": "The Mizukage, the Giant Clam, and the Mirage"
  },
  "narucannon:11:43": {
    "title": "Paradox"
  },
  "narucannon:11:44": {
    "title": "Terror: The Steam Imp"
  },
  "narucannon:11:45": {
    "title": "Fading Moonlight"
  },
  "narucannon:11:46": {
    "title": "Reinforcements Arrive"
  },
  "narucannon:11:47": {
    "title": "Madara Uchiha"
  },
  "narucannon:11:48": {
    "title": "The Five Kage Assemble"
  },
  "narucannon:11:49": {
    "title": "The Unbreakable Mask and the Shattered Bubble"
  },
  "narucannon:11:50": {
    "title": "Jinchuriki vs. Jinchuriki!!"
  },
  "narucannon:11:51": {
    "title": "Four-Tails, the King of Sage Monkeys"
  },
  "narucannon:11:52": {
    "title": "Nine-Tails"
  },
  "narucannon:11:53": {
    "title": "Kurama"
  },
  "narucannon:11:54": {
    "title": "Two-Man Team"
  },
  "narucannon:11:55": {
    "title": "The Promise of Victory"
  },
  "narucannon:11:56": {
    "title": "Eyes That See in the Dark"
  },
  "narucannon:11:57": {
    "title": "A Will of Stone"
  },
  "narucannon:11:58": {
    "title": "The Risks of the Reanimation Jutsu"
  },
  "narucannon:11:59": {
    "title": "Sibling Tag Team"
  },
  "narucannon:11:60": {
    "title": "To Each Their Own Leaf"
  },
  "narucannon:11:61": {
    "title": "Kabuto Yakushi"
  },
  "narucannon:11:62": {
    "title": "The Izanami Activated"
  },
  "narucannon:11:63": {
    "title": "Izanagi and Izanami"
  },
  "narucannon:11:64": {
    "title": "I Will Love You Always"
  },
  "narucannon:11:65": {
    "title": "Reanimation Jutsu, Release!"
  },
  "narucannon:11:66": {
    "title": "Orochimaru's Return"
  },
  "narucannon:11:67": {
    "title": "The Secret of the Transportation Technique"
  },
  "narucannon:11:68": {
    "title": "Who Are You?"
  },
  "narucannon:11:69": {
    "title": "Obito and Madara"
  },
  "narucannon:11:70": {
    "title": "I'm in Hell"
  },
  "narucannon:11:71": {
    "title": "World of Dreams"
  },
  "narucannon:12:1": {
    "title": "Sarada Uchiha",
    "released": "2017-08-09T00:00:00.000Z"
  },
  "narucannon:12:2": {
    "title": "The Boy with the Sharingan",
    "released": "2017-08-16T00:00:00.000Z"
  },
  "narucannon:12:3": {
    "title": "Sasuke and Sarada",
    "released": "2017-08-23T00:00:00.000Z"
  },
  "narucannon:12:4": {
    "title": "Connected Feelings",
    "released": "2017-08-30T00:00:00.000Z"
  },
  "narucannon:0:1": {
    "title": "Kakashi Chronicles",
    "released": "2009-07-30T00:00:00.000Z"
  },
  "narucannon:4:5": {
    "title": "Bitter Rivals and Broken Bonds",
    "released": "2004-11-10T00:00:00.000Z"
  },
  "narucannon:4:6": {
    "title": "An Invitation from the Sound",
    "released": "2004-11-17T00:00:00.000Z"
  },
  "narucannon:4:7": {
    "title": "Formation! The Sasuke Retrieval Squad",
    "released": "2004-11-24T00:00:00.000Z"
  },
  "narucannon:4:8": {
    "title": "Sound vs. Leaf",
    "released": "2004-11-24T00:00:00.000Z"
  },
  "narucannon:4:9": {
    "title": "Squad Mutiny: Everything Falls Apart!",
    "released": "2004-12-01T00:00:00.000Z"
  },
  "narucannon:4:10": {
    "title": "Full Throttle Power! Choji, Ablaze!",
    "released": "2004-12-08T00:00:00.000Z"
  },
  "narucannon:4:11": {
    "title": "Good-bye Old Friend...! I'll Always Believe in You!",
    "released": "2004-12-15T00:00:00.000Z"
  },
  "narucannon:4:12": {
    "title": "Your Opponent Is Me!",
    "released": "2004-12-22T00:00:00.000Z"
  },
  "narucannon:4:13": {
    "title": "360 Degrees of Vision: The Byakugan's Blind Spot",
    "released": "2005-01-05T00:00:00.000Z"
  },
  "narucannon:4:14": {
    "title": "Losing Is Not an Option!",
    "released": "2005-01-05T00:00:00.000Z"
  },
  "narucannon:4:15": {
    "title": "The Vessel Arrives Too Late",
    "released": "2005-01-12T00:00:00.000Z"
  },
  "narucannon:4:16": {
    "title": "Miscalculation: A New Enemy Appears!",
    "released": "2005-01-19T00:00:00.000Z"
  },
  "narucannon:4:17": {
    "title": "Roar and Howl! The Ultimate Tag Team",
    "released": "2005-02-02T00:00:00.000Z"
  },
  "narucannon:4:18": {
    "title": "To Each His Own Battle",
    "released": "2005-02-09T00:00:00.000Z"
  },
  "narucannon:4:19": {
    "title": "Fakeout: Shikamaru's Comeback!",
    "released": "2005-02-16T00:00:00.000Z"
  },
  "narucannon:4:20": {
    "title": "The Leaf's Handsome Devil!",
    "released": "2005-02-23T00:00:00.000Z"
  },
  "narucannon:4:21": {
    "title": "The Beast Within",
    "released": "2005-03-02T00:00:00.000Z"
  },
  "narucannon:4:22": {
    "title": "The Sand Shinobi: Allies of the Leaf",
    "released": "2005-03-09T00:00:00.000Z"
  }
};

// Explicit one-to-one gallery selections for episodes that were still missing
// artwork. The arrays are hand-selected in arc order; no proportional spreading.
async function getFolder(path = "") {
  const url = path ? `${PIXELDRAIN_API}/${encodeURIComponent(path)}` : PIXELDRAIN_API;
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
    // Nuvio requires integer season numbers. Decimal folders such as 4.5 are not main seasons.
    .filter(item => Number.isInteger(item.season) && item.season >= 3)
    .sort((a, b) => a.season - b.season);

  // Nuvio represents Specials as Season 0. Keep it separate from Seasons 1–12.
  const specialsFolder = root.children.find(item =>
    item.type === "dir" && item.name.trim().toLowerCase() === "specials"
  );
  if (specialsFolder) seasons.push({ season: 0, path: specialsFolder.path });

  const results = [];
  const folders = await Promise.all(seasons.map(async season => {
    try {
      const path = season.path.replace(`/CEG3sGRE/`, "");
      return { season, folder: await getFolder(path) };
    } catch (error) {
      console.error(`Failed to load season ${season.season === 0 ? "Specials" : season.season}:`, error);
      return null;
    }
  }));

  for (const result of folders) {
    if (!result) continue;
    let files = result.folder.children.filter(file =>
      file.type === "file" && file.name.toLowerCase().endsWith(".mp4")
    );
    if (result.season.season === 0) {
      const subtitled = files.filter(file => /\(Sub\)\.mp4$/i.test(file.name));
      if (subtitled.length) files = subtitled;
      files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    }
    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      const match = file.name.match(/\s(\d+)\s+\(Sub\)\.mp4$/i)
        || file.name.match(/(?:episode|ep|e)[ ._-]*(\d+)/i);
      if (result.season.season !== 0 && !match) continue;
      const episode = match ? Number(match[1]) : index + 1;
      const relativePath = file.path.replace(`/CEG3sGRE/`, "").split("/").map(encodeURIComponent).join("/");
      results.push({
        id: `narucannon:${result.season.season}:${episode}`,
        title: file.name.replace(/^\[NaruCannon Recut\]\s*/i, "").replace(/\s*\d+\s+\(Sub\)\.mp4$/i, "").replace(/\s*\(Sub\)\.mp4$/i, "").replace(/\.mp4$/i, ""),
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
  known.push({
    id: "narucannon:3:2", season: 3, episode: 2,
    title: "Eye to Eye: Sharingan vs Sharingan",
    released: "2004-05-20T00:00:00.000Z",
    thumbnail: thumbnails["narucannon:3:2"]
  });
  known.push({
    id: "narucannon:3:3", season: 3, episode: 3,
    title: "Roar, Chidori! Brother vs. Brother!",
    released: "2004-06-03T00:00:00.000Z",
    thumbnail: thumbnails["narucannon:3:3"]
  });
  known.push({
    id: "narucannon:3:4", season: 3, episode: 4,
    title: "Hate Among the Uchihas: The Last of the Clan!",
    released: "2004-06-10T00:00:00.000Z",
    thumbnail: thumbnails["narucannon:3:4"]
  });

  for (const ep of known) map.set(ep.id, { ...map.get(ep.id), ...ep });
  for (const [id, metadata] of Object.entries(episodeMetadataOverrides)) {
    const [, season, episode] = id.split(":");
    map.set(id, { id, season: Number(season), episode: Number(episode), ...map.get(id), ...metadata });
  }
  for (const ep of map.values()) {
    if (!ep.thumbnail && thumbnails[ep.id]) ep.thumbnail = thumbnails[ep.id];
  }

  const missingAirDates = {
  "3:5": "2004-06-02T00:00:00.000Z",
  "3:6": "2004-06-09T00:00:00.000Z",
  "3:7": "2004-06-16T00:00:00.000Z",
  "3:8": "2004-06-23T00:00:00.000Z",
  "3:9": "2004-07-01T00:00:00.000Z",
  "3:10": "2004-07-08T00:00:00.000Z",
  "3:11": "2004-07-22T00:00:00.000Z",
  "3:12": "2004-07-29T00:00:00.000Z",
  "4:1": "2004-08-25T00:00:00.000Z",
  "4:2": "2004-09-01T00:00:00.000Z",
  "4:3": "2004-09-08T00:00:00.000Z",
  "4:4": "2004-11-03T00:00:00.000Z",
  "5:1": "2007-02-15T00:00:00.000Z",
  "5:2": "2007-02-15T00:00:00.000Z",
  "5:3": "2007-02-22T00:00:00.000Z",
  "5:4": "2007-03-01T00:00:00.000Z",
  "5:5": "2007-03-15T00:00:00.000Z",
  "5:6": "2007-03-29T00:00:00.000Z",
  "5:7": "2007-03-29T00:00:00.000Z",
  "5:8": "2007-04-12T00:00:00.000Z",
  "5:9": "2007-04-12T00:00:00.000Z",
  "5:10": "2007-04-19T00:00:00.000Z",
  "5:11": "2007-04-26T00:00:00.000Z",
  "5:12": "2007-05-03T00:00:00.000Z",
  "5:13": "2007-05-10T00:00:00.000Z",
  "6:1": "2007-05-17T00:00:00.000Z",
  "6:2": "2007-05-24T00:00:00.000Z",
  "6:3": "2007-05-31T00:00:00.000Z",
  "6:4": "2007-06-07T00:00:00.000Z",
  "6:5": "2007-06-21T00:00:00.000Z",
  "6:6": "2007-07-05T00:00:00.000Z",
  "6:7": "2007-07-19T00:00:00.000Z",
  "6:8": "2007-07-26T00:00:00.000Z",
  "6:9": "2007-08-02T00:00:00.000Z",
  "6:10": "2007-08-02T00:00:00.000Z",
  "6:11": "2007-08-09T00:00:00.000Z",
  "7:1": "2007-08-16T00:00:00.000Z",
  "7:2": "2007-08-23T00:00:00.000Z",
  "7:3": "2007-08-30T00:00:00.000Z",
  "7:4": "2007-09-13T00:00:00.000Z",
  "7:5": "2007-09-27T00:00:00.000Z",
  "7:6": "2007-09-27T00:00:00.000Z",
  "7:7": "2007-10-18T00:00:00.000Z",
  "7:8": "2007-10-25T00:00:00.000Z",
  "7:9": "2007-11-08T00:00:00.000Z",
  "7:10": "2007-11-15T00:00:00.000Z",
  "7:11": "2007-11-22T00:00:00.000Z",
  "7:12": "2007-11-29T00:00:00.000Z",
  "8:1": "2007-11-29T00:00:00.000Z",
  "8:2": "2007-12-06T00:00:00.000Z",
  "8:3": "2007-12-13T00:00:00.000Z",
  "8:4": "2007-12-20T00:00:00.000Z",
  "8:5": "2007-12-20T00:00:00.000Z",
  "8:6": "2008-01-10T00:00:00.000Z",
  "8:7": "2008-01-17T00:00:00.000Z",
  "8:8": "2008-01-24T00:00:00.000Z",
  "8:9": "2008-01-31T00:00:00.000Z",
  "8:10": "2008-02-07T00:00:00.000Z",
  "8:11": "2008-02-14T00:00:00.000Z",
  "8:12": "2008-02-28T00:00:00.000Z",
  "8:13": "2008-03-06T00:00:00.000Z",
  "8:14": "2008-03-13T00:00:00.000Z",
  "8:15": "2008-03-20T00:00:00.000Z",
  "8:16": "2008-03-20T00:00:00.000Z",
  "9:1": "2010-01-07T00:00:00.000Z",
  "9:2": "2010-01-14T00:00:00.000Z",
  "9:3": "2010-03-25T00:00:00.000Z",
  "9:4": "2010-03-25T00:00:00.000Z",
  "9:5": "2010-04-08T00:00:00.000Z",
  "9:6": "2010-04-08T00:00:00.000Z",
  "9:7": "2010-04-15T00:00:00.000Z",
  "9:8": "2010-04-22T00:00:00.000Z",
  "9:9": "2010-04-29T00:00:00.000Z",
  "9:10": "2010-05-06T00:00:00.000Z",
  "9:11": "2010-05-13T00:00:00.000Z",
  "9:12": "2010-05-20T00:00:00.000Z",
  "9:13": "2010-05-27T00:00:00.000Z",
  "9:14": "2010-06-03T00:00:00.000Z",
  "9:15": "2010-06-10T00:00:00.000Z",
  "10:1": "2011-02-10T00:00:00.000Z",
  "10:2": "2011-02-10T00:00:00.000Z",
  "10:3": "2011-02-17T00:00:00.000Z",
  "10:4": "2011-02-24T00:00:00.000Z",
  "10:5": "2011-03-03T00:00:00.000Z",
  "10:6": "2011-03-10T00:00:00.000Z",
  "10:7": "2011-03-17T00:00:00.000Z",
  "10:8": "2011-03-24T00:00:00.000Z",
  "10:9": "2011-03-31T00:00:00.000Z",
  "10:10": "2011-04-07T00:00:00.000Z",
  "10:11": "2011-04-14T00:00:00.000Z",
  "10:12": "2011-04-21T00:00:00.000Z",
  "10:13": "2011-04-28T00:00:00.000Z",
  "10:14": "2011-05-05T00:00:00.000Z",
  "11:1": "2008-10-30T00:00:00.000Z",
  "11:2": "2008-11-06T00:00:00.000Z",
  "11:3": "2008-11-13T00:00:00.000Z",
  "11:4": "2008-11-20T00:00:00.000Z",
  "11:5": "2008-12-04T00:00:00.000Z",
  "11:6": "2008-12-04T00:00:00.000Z",
  "11:7": "2008-12-11T00:00:00.000Z",
  "11:8": "2008-12-18T00:00:00.000Z",
  "11:9": "2008-12-25T00:00:00.000Z",
  "11:10": "2009-01-08T00:00:00.000Z",
  "11:11": "2009-01-15T00:00:00.000Z",
  "11:12": "2009-01-22T00:00:00.000Z",
  "11:13": "2009-01-29T00:00:00.000Z",
  "11:14": "2009-02-05T00:00:00.000Z",
  "11:15": "2009-02-12T00:00:00.000Z",
  "11:16": "2009-02-19T00:00:00.000Z",
  "11:17": "2009-02-26T00:00:00.000Z",
  "11:18": "2009-03-05T00:00:00.000Z",
  "11:19": "2009-03-12T00:00:00.000Z",
  "11:20": "2009-03-26T00:00:00.000Z",
  "11:21": "2009-03-26T00:00:00.000Z",
  "11:22": "2009-04-09T00:00:00.000Z",
  "11:23": "2009-04-09T00:00:00.000Z",
  "11:24": "2009-04-16T00:00:00.000Z",
  "11:25": "2009-04-23T00:00:00.000Z",
  "11:26": "2009-04-30T00:00:00.000Z",
  "11:27": "2009-05-07T00:00:00.000Z",
  "11:28": "2009-05-14T00:00:00.000Z",
  "11:29": "2009-05-21T00:00:00.000Z",
  "11:30": "2009-05-28T00:00:00.000Z",
  "11:31": "2009-06-04T00:00:00.000Z",
  "11:32": "2009-06-11T00:00:00.000Z",
  "11:33": "2009-06-18T00:00:00.000Z",
  "11:34": "2009-06-25T00:00:00.000Z",
  "11:35": "2009-07-02T00:00:00.000Z",
  "11:36": "2009-07-09T00:00:00.000Z",
  "11:37": "2012-10-11T00:00:00.000Z",
  "11:38": "2013-01-17T00:00:00.000Z",
  "11:39": "2013-01-24T00:00:00.000Z",
  "11:40": "2013-01-31T00:00:00.000Z",
  "11:41": "2013-02-07T00:00:00.000Z",
  "11:42": "2013-02-14T00:00:00.000Z",
  "11:43": "2013-02-21T00:00:00.000Z",
  "11:44": "2013-02-28T00:00:00.000Z",
  "11:45": "2013-04-04T00:00:00.000Z",
  "11:46": "2013-07-18T00:00:00.000Z",
  "11:47": "2013-07-25T00:00:00.000Z",
  "11:48": "2013-08-01T00:00:00.000Z",
  "11:49": "2013-08-08T00:00:00.000Z",
  "11:50": "2013-08-15T00:00:00.000Z",
  "11:51": "2013-08-22T00:00:00.000Z",
  "11:52": "2013-08-29T00:00:00.000Z",
  "11:53": "2013-08-29T00:00:00.000Z",
  "11:54": "2013-09-05T00:00:00.000Z",
  "11:55": "2013-09-12T00:00:00.000Z",
  "11:56": "2013-09-19T00:00:00.000Z",
  "11:57": "2013-09-26T00:00:00.000Z",
  "11:58": "2013-10-03T00:00:00.000Z",
  "11:59": "2013-10-10T00:00:00.000Z",
  "11:60": "2013-10-24T00:00:00.000Z",
  "11:61": "2013-10-31T00:00:00.000Z",
  "11:62": "2013-11-07T00:00:00.000Z",
  "11:63": "2013-11-14T00:00:00.000Z",
  "11:64": "2013-11-21T00:00:00.000Z",
  "11:65": "2013-11-28T00:00:00.000Z",
  "11:66": "2013-12-05T00:00:00.000Z",
  "11:67": "2013-12-12T00:00:00.000Z",
  "11:68": "2013-12-19T00:00:00.000Z",
  "11:69": "2014-01-09T00:00:00.000Z",
  "11:70": "2014-01-16T00:00:00.000Z",
  "11:71": "2014-01-23T00:00:00.000Z"
};
  for (const ep of map.values()) {
    if (!ep.released && missingAirDates[`${ep.season}:${ep.episode}`]) ep.released = missingAirDates[`${ep.season}:${ep.episode}`];
  }

  // Every episode uses its own direct image URL from the static thumbnails map.
  const episodes = [...map.values()].sort((a, b) => a.season - b.season || a.episode - b.episode);
  for (const ep of episodes) {
    if (thumbnails[ep.id]) ep.thumbnail = thumbnails[ep.id];
  }
  return episodes;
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
    version: "2.4.3",
    name: "NaruCannon",
    description: showDescription,
    logo: showArtwork,
    resources: ["catalog", "meta", "stream"],
    types: ["series"],
    catalogs: [{ type: "series", id: "narucannon", name: "NaruCannon" }]
  });
});

app.get("/catalog/series/narucannon.json", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  refreshDiscovery();
  res.json({ metas: [{ id: "narucannon", type: "series", name: "NaruCannon", ...showMetadata }] });
});

function absoluteThumbnail(req, value) {
  if (!value) return undefined;
  return value.startsWith("/") ? `${req.protocol}://${req.get("host")}${value}?v=2.4.0` : value;
}

// Distinct promotional artwork for NaruCannon's custom season groupings.
// These are poster/key-art images, not episode screenshots.
const seasonPosterArtwork = {
  // Season 1 — Prologue / Land of Waves
  "1": "https://images.justwatch.com/poster/338299320/s718/temporada-1.jpg",
  // Season 2 — Chunin Exams / Leaf Destruction
  "2": "https://image.tmdb.org/t/p/original/iJ4MysaN3Ddqn2sT41uLSUqj6Yq.jpg",
  // Season 3 — Search for Tsunade
  "3": "https://m.media-amazon.com/images/S/pv-target-images/a15ada4642830ff28e69a20798fec6c433d223879022506a9885b8b7f848979c.jpg",
  // Season 4 — Sasuke Retrieval Mission
  "4": "https://artworks.thetvdb.com/banners/v4/season/15773/posters/61708b59e1e96.jpg",
  // Season 5 — Kazekage Rescue Mission
  "5": "https://image.tmdb.org/t/p/w780/tFvlSeNkED44sO9H34DUzhgnggH.jpg",
  // Season 6 — Tenchi Bridge Reconnaissance Mission
  "6": "https://image.tmdb.org/t/p/original/bAzkNrsZGh9XwmREpQWwrKDQM5G.jpg",
  // Season 7 — Akatsuki Suppression Mission
  "7": "https://image.tmdb.org/t/p/w780/efPzP41IeGuy5XbmKkW7h50pP24.jpg",
  // Season 8 — Itachi Pursuit Mission
  "8": "https://images.1screen.tv/poster/4656742f-9415-442d-b2c5-453889fa5a6f.jpeg",
  // Season 9 — Jiraiya's Tale / Pain's Assault
  "9": "https://m.media-amazon.com/images/S/pv-target-images/6c163b08b990be3018a21cf1c7d5a50e1b577e14586659af542e3777dc86faf3.jpg",
  // Season 10 — Five Kage Summit
  "10": "https://images.justwatch.com/poster/310346958/s718/saison-10.jpg",
  // Season 11 — Fourth Great Ninja War
  "11": "https://image.tmdb.org/t/p/original/nkrSgfWrmI23hmWebNU1TjX1dV7.jpg",
  // Season 12 — The Seventh Hokage and the Scarlet Spring
  "12": "https://assets.bubblebd.com/art/images/23008.jpeg",
  // Specials — official Kakashi: Shadow of the ANBU Black Ops key visual.
  "0": "https://naruto-official.com/special/anime_gallery/anime-gallery12.webp"
};

function seasonPosterFor(season) {
  if (season === 0) return seasonPosterArtwork["0"];
  return seasonPosterArtwork[String(season)] || showArtwork;
}

app.get("/meta/series/narucannon.json", async (req, res) => {
  try {
    res.setHeader("Cache-Control", "no-store");
    const episodes = await getAllEpisodes();
    const seasons = [...new Set(episodes.map(ep => ep.season))];
    const seasonPosters = Object.fromEntries(seasons.map(season => [String(season), seasonPosterFor(season)]));
    res.json({
      meta: {
        id: "narucannon",
        type: "series",
        name: "NaruCannon",
        ...showMetadata,
        app_extras: { ...showMetadata.app_extras, seasonPosters, seasonNames, seasonDescriptions, seasonVolumes },
        videos: episodes.map(ep => {
          const video = {
            id: ep.id,
            title: ep.title,
            name: ep.title,
            season: ep.season,
            episode: ep.episode,
            seasonPoster: seasonPosters[String(ep.season)]
          };
          if (ep.released) video.released = ep.released;
          if (ep.thumbnail) video.thumbnail = absoluteThumbnail(req, ep.thumbnail);
          else if (ep.season === 0) video.thumbnail = showArtwork;
          const overview = {"3:1": "Itachi and Kisame arrive in the Hidden Leaf, seeking Naruto and the power sealed within him.", "3:2": "Sasuke confronts Itachi, whose Sharingan reveals the gulf between the two brothers.", "3:3": "Sasuke attacks his brother with Chidori as Jiraiya intervenes to protect Naruto.", "3:4": "Sasuke confronts the painful memories of his clan and his desire for revenge.", "3:5": "Jiraiya begins teaching Naruto a new technique using a water balloon to develop chakra rotation.", "3:6": "Naruto struggles to burst the water balloon while learning to control his chakra.", "3:7": "Naruto continues his training as Jiraiya searches for Tsunade.", "3:8": "Tsunade faces a painful choice when Orochimaru offers to restore the people she has lost.", "3:9": "Naruto challenges Tsunade after she dismisses the dream of becoming Hokage.", "3:10": "Tsunade offers Naruto her treasured necklace if he can master the Rasengan.", "3:11": "Tsunade weighs Orochimaru’s offer against her memories and her responsibility to the village.", "3:12": "The proposed deal with Orochimaru breaks down as the opposing ninja prepare to clash.", "4:1": "Tsunade assesses the injuries suffered by the Leaf ninja, leaving Rock Lee facing a difficult decision about his future.", "4:2": "The Hidden Leaf looks toward its future as Tsunade takes on the responsibilities of Hokage.", "4:3": "Might Guy encourages Rock Lee as the young ninja considers a risky operation.", "4:4": "Sasuke challenges Naruto, and their rivalry escalates into a confrontation on the hospital rooftop.", "4:5": "Sasuke struggles with his rivalry with Naruto and the growing temptation of Orochimaru’s power.", "4:6": "The Sound Four approach Sasuke with an invitation to seek greater power from Orochimaru.", "4:7": "Shikamaru assembles a team of young ninja to retrieve Sasuke before he reaches Orochimaru.", "4:8": "The retrieval squad encounters the Sound Four and must find a way past their defenses.", "4:9": "The squad faces a dangerous setback as the Sound ninja threaten to derail the pursuit.", "4:10": "Choji stays behind to fight Jirobo, using his clan’s secret pills to protect his friends.", "4:11": "Choji pushes himself to his limits as he remembers his friendship with Shikamaru.", "4:12": "Neji takes on Kidomaru so the remaining squad can continue pursuing Sasuke.", "4:13": "Kidomaru searches for a weakness in Neji’s Byakugan while Neji struggles to survive.", "4:14": "Neji risks everything to overcome Kidomaru and keep the retrieval mission alive.", "4:15": "The pursuit continues as Orochimaru’s need for a new vessel becomes urgent.", "4:16": "The retrieval squad encounters another dangerous opponent as Kimimaro enters the conflict.", "4:17": "Kiba and Akamaru combine their techniques against the dangerous brothers Sakon and Ukon.", "4:18": "The scattered Leaf ninja face separate battles against the Sound’s strongest fighters.", "4:19": "Shikamaru relies on strategy to survive his confrontation with Tayuya.", "4:20": "Rock Lee arrives to confront Kimimaro, giving Naruto a chance to continue after Sasuke.", "4:21": "Rock Lee faces Kimimaro’s formidable abilities as the retrieval mission reaches a critical stage.", "4:22": "The Sand siblings arrive to aid the Leaf ninja in their battles against the Sound."}[`${ep.season}:${ep.episode}`] || episodeOverviews[`${ep.season}:${ep.episode}`];
          if (overview) { video.overview = overview; video.description = overview; }
          // Only pass through measured values if the upstream file source has them.
          const measuredRuntime = runtimeOverrides.get(ep.id) || ep.runtime;
          if (typeof measuredRuntime === "string" && measuredRuntime) {
            // Nuvio interprets a bare "22:43" as hours:minutes. Convert
            // scanner output (minutes:seconds) to the expected minute label.
            const mmss = measuredRuntime.match(/^(\d+):(\d{2})$/);
            if (mmss) {
              const totalSeconds = Number(mmss[1]) * 60 + Number(mmss[2]);
              video.runtime = `${Math.round(totalSeconds / 60)} min`;
            } else {
              video.runtime = measuredRuntime;
            }
          } else if (Number.isFinite(measuredRuntime) && measuredRuntime > 0) {
            video.runtime = `${Math.round(measuredRuntime / 60)} min`;
          }
          if (Number.isFinite(ep.rating) && ep.rating >= 0 && ep.rating <= 10) video.rating = ep.rating;
          return video;
        })
      }
    });
  } catch (error) {
    console.error("Meta request failed:", error);
    res.status(500).json({ error: "Could not load NaruCannon from Pixeldrain" });
  }
});

// Stremio stream resource. Resolve the episode's actual Pixeldrain filesystem path
// and return it as a playable MP4 URL. Pixeldrain supports HTTP byte ranges on this endpoint.
app.get("/stream/series/:id.json", async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    const id = String(req.params.id || "");
    if (!/^narucannon:(?:0|[1-9]|1[0-2]):[1-9][0-9]*$/.test(id)) {
      return res.status(400).json({ streams: [], error: "Invalid NaruCannon episode ID" });
    }
    const episode = await findPixeldrainEpisode(id);
    if (!episode || !episode.url) {
      return res.status(404).json({ streams: [], error: "Episode file not found in the Pixeldrain library" });
    }
    return res.json({
      streams: [{
        name: "NaruCannon",
        title: `${episode.title || id} · Pixeldrain`,
        url: episode.url
      }]
    });
  } catch (error) {
    console.error("Stream lookup failed:", error);
    return res.status(502).json({ streams: [], error: "Could not resolve the Pixeldrain episode" });
  }
});

function pixeldrainFileUrl(filePath) {
  return `${PIXELDRAIN_API}/${filePath.replace(`/CEG3sGRE/`, "").split("/").map(encodeURIComponent).join("/")}`;
}

async function findPixeldrainEpisode(id) {
  const parts = id.split(":");
  if (parts.length !== 3 || parts[0] !== "narucannon") return null;
  const seasonNumber = Number(parts[1]);
  const episodeNumber = Number(parts[2]);
  if (!Number.isInteger(seasonNumber) || !Number.isInteger(episodeNumber)) return null;
  const root = await getFolder();

  const seasonFolder = root.children.find(item => {
    if (item.type !== "dir") return false;
    if (seasonNumber === 0) return item.name.trim().toLowerCase() === "specials";
    const match = item.name.match(/^(\d+(?:\.\d+)?)\s*-\s*(.+)$/);
    return match && Number(match[1]) === seasonNumber;
  });
  if (!seasonFolder) return null;

  const folder = await getFolder(seasonFolder.path.replace(`/CEG3sGRE/`, ""));
  let files = folder.children.filter(file => file.type === "file" && file.name.toLowerCase().endsWith(".mp4"));
  if (seasonNumber === 0) {
    const subtitled = files.filter(file => /\(Sub\)\.mp4$/i.test(file.name));
    if (subtitled.length) files = subtitled;
    files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  }
  for (let index = 0; index < files.length; index++) {
    const file = files[index];
    const match = file.name.match(/\s(\d+)\s+\(Sub\)\.mp4$/i)
      || file.name.match(/(?:episode|ep|e)[ ._-]*(\d+)/i);
    const fileEpisode = match ? Number(match[1]) : (seasonNumber === 0 ? index + 1 : null);
    if (fileEpisode !== episodeNumber) continue;
    return {
      id,
      title: file.name.replace(/^\[NaruCannon Recut\]\s*/i, "").replace(/\s*\d+\s+\(Sub\)\.mp4$/i, "").replace(/\s*\(Sub\)\.mp4$/i, "").replace(/\.mp4$/i, ""),
      season: seasonNumber,
      episode: episodeNumber,
      url: pixeldrainFileUrl(file.path)
    };
  }
  return null;
}

// Runtime scanner: read MP4 movie-header metadata using small HTTP byte ranges.
// This avoids native FFmpeg/FFprobe binaries and never downloads the full episode.
async function fetchByteRange(url, start, end) {
  const response = await fetch(url, {
    headers: {
      "Range": `bytes=${start}-${end}`,
      "User-Agent": "NaruCannonRuntimeScanner/1.0"
    },
    signal: AbortSignal.timeout(12000)
  });
  if (response.status !== 206) {
    await response.body?.cancel();
    throw new Error(`Pixeldrain range request returned HTTP ${response.status}; expected 206`);
  }
  const contentRange = response.headers.get("content-range") || "";
  const match = contentRange.match(/^bytes (\d+)-(\d+)\/(\d+)$/i);
  if (!match) {
    await response.body?.cancel();
    throw new Error(`Pixeldrain returned an invalid Content-Range: ${contentRange || "missing"}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  return {
    buffer,
    rangeStart: Number(match[1]),
    rangeEnd: Number(match[2]),
    totalSize: Number(match[3]),
    contentType: response.headers.get("content-type") || null
  };
}

function readBoxHeader(buffer, offset, absoluteOffset = 0) {
  if (offset + 8 > buffer.length) return null;
  let size = buffer.readUInt32BE(offset);
  const type = buffer.toString("ascii", offset + 4, offset + 8);
  let headerSize = 8;
  if (size === 1) {
    if (offset + 16 > buffer.length) return null;
    const large = buffer.readBigUInt64BE(offset + 8);
    if (large > BigInt(Number.MAX_SAFE_INTEGER)) return null;
    size = Number(large);
    headerSize = 16;
  } else if (size === 0) {
    size = buffer.length - offset;
  }
  if (size < headerSize) return null;
  return { type, size, headerSize, offset, absoluteOffset: absoluteOffset + offset };
}

function findMovieDuration(buffer, absoluteStart = 0) {
  // Normal case: the buffer begins on an MP4 box boundary.
  let offset = 0;
  while (offset + 8 <= buffer.length) {
    const box = readBoxHeader(buffer, offset, absoluteStart);
    if (!box || offset + box.size > buffer.length) break;
    if (box.type === "moov") {
      const end = offset + box.size;
      let childOffset = offset + box.headerSize;
      while (childOffset + 8 <= end) {
        const child = readBoxHeader(buffer, childOffset, absoluteStart);
        if (!child || childOffset + child.size > end) break;
        if (child.type === "mvhd") {
          const p = childOffset + child.headerSize;
          if (p + 20 > end) throw new Error("MP4 movie header is truncated");
          const version = buffer[p];
          let timescale, duration;
          if (version === 1) {
            if (p + 32 > end) throw new Error("MP4 version-1 movie header is truncated");
            timescale = buffer.readUInt32BE(p + 20);
            const raw = buffer.readBigUInt64BE(p + 24);
            duration = Number(raw);
          } else if (version === 0) {
            timescale = buffer.readUInt32BE(p + 12);
            duration = buffer.readUInt32BE(p + 16);
          } else {
            throw new Error(`Unsupported MP4 movie-header version: ${version}`);
          }
          if (!timescale || !Number.isFinite(duration) || duration <= 0) {
            throw new Error("MP4 movie header contains an invalid duration");
          }
          return duration / timescale;
        }
        childOffset += child.size;
      }
    }
    offset += box.size;
  }

  // Tail ranges may start mid-file, so locate a complete moov box by its type.
  for (let i = 4; i <= buffer.length - 8; i++) {
    if (buffer.toString("ascii", i, i + 4) !== "moov") continue;
    const size32 = buffer.readUInt32BE(i - 4);
    let boxStart = i - 4;
    let headerSize = 8;
    let boxSize = size32;
    if (size32 === 1 && i + 12 <= buffer.length) {
      const large = buffer.readBigUInt64BE(i + 4);
      if (large > BigInt(Number.MAX_SAFE_INTEGER)) continue;
      boxSize = Number(large);
      headerSize = 16;
    }
    if (boxSize < headerSize || boxStart + boxSize > buffer.length) continue;
    let childOffset = boxStart + headerSize;
    const boxEnd = boxStart + boxSize;
    while (childOffset + 8 <= boxEnd) {
      const child = readBoxHeader(buffer, childOffset, absoluteStart);
      if (!child || childOffset + child.size > boxEnd) break;
      if (child.type === "mvhd") {
        const p = childOffset + child.headerSize;
        const version = buffer[p];
        let timescale, duration;
        if (version === 1 && p + 32 <= boxEnd) {
          timescale = buffer.readUInt32BE(p + 20);
          duration = Number(buffer.readBigUInt64BE(p + 24));
        } else if (version === 0 && p + 20 <= boxEnd) {
          timescale = buffer.readUInt32BE(p + 12);
          duration = buffer.readUInt32BE(p + 16);
        } else continue;
        if (timescale && duration > 0) return duration / timescale;
      }
      childOffset += child.size;
    }
  }
  return null;
}

async function probeRuntime(url) {
  const first = await fetchByteRange(url, 0, 2 * 1024 * 1024 - 1);
  let seconds = findMovieDuration(first.buffer, first.rangeStart);
  let method = "initial-range";
  if (!seconds) {
    const tailSize = Math.min(4 * 1024 * 1024, first.totalSize);
    const tail = await fetchByteRange(url, Math.max(0, first.totalSize - tailSize), first.totalSize - 1);
    seconds = findMovieDuration(tail.buffer, tail.rangeStart);
    method = "tail-range";
  }
  if (!seconds) {
    const tailSize = Math.min(16 * 1024 * 1024, first.totalSize);
    const tail = await fetchByteRange(url, Math.max(0, first.totalSize - tailSize), first.totalSize - 1);
    seconds = findMovieDuration(tail.buffer, tail.rangeStart);
    method = "extended-tail-range";
  }
  if (!Number.isFinite(seconds) || seconds <= 0) throw new Error("Could not find the MP4 duration header in the beginning or end of the file.");
  return { seconds: Math.round(seconds), runtime: `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`, method };
}

app.get("/runtime-test", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.type("html").send(`<!doctype html>
<html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>NaruCannon runtime scanner</title>
<style>
body{font:16px system-ui;max-width:620px;margin:28px auto;padding:0 16px;background:#111;color:#eee}
input,button{box-sizing:border-box;width:100%;padding:13px;margin:7px 0;border-radius:8px;border:1px solid #555;font:inherit}
input{background:#222;color:#fff}button{background:#eee;color:#111;font-weight:650}button:disabled{opacity:.55}
#episodes{background:#202020;border-radius:9px;padding:12px;margin-top:12px;max-height:48vh;overflow:auto}
#episodes ol{margin:8px 0;padding-left:30px}#episodes li{padding:3px 0}small{color:#aaa}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#222;padding:12px;border-radius:8px}
</style>
<h2>NaruCannon runtime scanner</h2>
<p>Choose one season to scan individually, or use Scan All Remaining Seasons. Successful scans are saved in this browser and automatically restored to the addon after a server restart. Keep this page open until the scan finishes.</p>
<label>Season number<input id="season" type="number" min="0" max="12" value="3"></label>
<label>Secret key<input id="key" type="password" autocomplete="off" placeholder="RUNTIME_SCAN_KEY"></label>
<button id="load" type="button">Load episode list</button>
<section id="episodes" hidden></section>
<button id="scan" type="button" disabled>Scan this season</button>
<button id="scan-all" type="button">Scan All Remaining Seasons</button>
<pre id="result">Ready when you are.</pre>
<script>
const seasonEl=document.getElementById('season'),keyEl=document.getElementById('key');
const loadBtn=document.getElementById('load'),scanBtn=document.getElementById('scan'),scanAllBtn=document.getElementById('scan-all');
const list=document.getElementById('episodes'),out=document.getElementById('result');
let loadedSeason=null;
function credentials(){const season=Number(seasonEl.value),key=keyEl.value.trim();if(!Number.isInteger(season)||season<0||season>12){out.textContent='Enter a season number from 0 to 12.';return null;}if(!key){out.textContent='Enter your Render runtime scan key.';return null;}return {season,key};}
seasonEl.addEventListener('change',()=>{loadedSeason=null;scanBtn.disabled=true;list.hidden=true;});
loadBtn.addEventListener('click',async()=>{const c=credentials();if(!c)return;loadBtn.disabled=true;loadBtn.textContent='Loading…';scanBtn.disabled=true;out.textContent='Fetching the episode list…';list.hidden=true;try{const r=await fetch('/admin/runtime-episodes?season='+c.season,{headers:{'x-runtime-scan-key':c.key},cache:'no-store'});const data=await r.json();if(!r.ok)throw new Error(data.error||('HTTP '+r.status));loadedSeason=c.season;list.replaceChildren();const heading=document.createElement('strong');heading.textContent='Season '+data.season+': '+data.count+' episodes found';list.appendChild(heading);if(data.episodes.length){const ol=document.createElement('ol');for(const ep of data.episodes){const li=document.createElement('li');li.textContent='Episode '+ep.episode+' — '+ep.title+(ep.runtime?' — '+ep.runtime:'');ol.appendChild(li);}list.appendChild(ol);}else{const p=document.createElement('p');p.textContent='No episodes were discovered for this season.';list.appendChild(p);}list.hidden=false;scanBtn.disabled=data.count===0;out.textContent='Episode list loaded. Check the numbers above, then scan the season.';}catch(e){out.textContent='Could not load episode list: '+e.message;}finally{loadBtn.disabled=false;loadBtn.textContent='Load episode list';}});
async function runScan(season,key){
  const headers={'x-runtime-scan-key':key};
  const start=await fetch('/admin/runtime-scan/start?season='+season+'&limit=250',{headers,cache:'no-store'});
  const job=await start.json();if(!start.ok)throw new Error(job.error||('HTTP '+start.status));
  let state;
  do {
    await new Promise(resolve=>setTimeout(resolve,900));
    const response=await fetch('/admin/runtime-scan/status?id='+encodeURIComponent(job.id),{headers,cache:'no-store'});
    state=await response.json();if(!response.ok)throw new Error(state.error||('HTTP '+response.status));
    out.textContent=(season===0?'Specials':'Season '+season)+': '+state.completed+'/'+state.total+' checked\n'+state.successful+' runtimes found; '+state.failed+' unavailable.\nRuntimes are being saved as they are found…';
  } while(!state.done);
  if(state.error)throw new Error(state.error);
  const measured=state.results.filter(item=>item&&item.id&&item.runtime);
  if(measured.length) await saveRuntimeResults(measured,key);
  return state;
}
scanBtn.addEventListener('click',async()=>{const c=credentials();if(!c)return;if(loadedSeason!==c.season){out.textContent='Load the episode list for this season first.';return;}scanBtn.disabled=true;loadBtn.disabled=true;scanBtn.textContent='Scanning…';try{const result=await runScan(c.season,c.key);out.textContent='Scan complete: '+result.successful+'/'+result.total+' runtimes found; '+result.failed+' unavailable.\nThe addon metadata has been updated automatically.';loadBtn.click();}catch(e){out.textContent='Scan failed: '+e.message;}finally{scanBtn.disabled=false;loadBtn.disabled=false;scanBtn.textContent='Scan this season';}});

async function saveRuntimeResults(items,key){
  const saved=JSON.parse(localStorage.getItem('narucannon-runtime-results-v1')||'{}');
  for(const item of items){if(item&&item.id&&item.runtime)saved[item.id]=item.runtime;}
  localStorage.setItem('narucannon-runtime-results-v1',JSON.stringify(saved));
  const r=await fetch('/admin/runtime-overrides',{method:'POST',headers:{'content-type':'application/json','x-runtime-scan-key':key},body:JSON.stringify({results:Object.entries(saved).map(([id,runtime])=>({id,runtime}))})});
  const sync=await r.json();
  if(!r.ok)throw new Error(sync.error||('Could not sync saved runtimes to addon (HTTP '+r.status+')'));
  return {count:Object.keys(saved).length,persisted:sync.persisted===true};
}
async function restoreSavedRuntimes(){
  const saved=JSON.parse(localStorage.getItem('narucannon-runtime-results-v1')||'{}');
  const count=Object.keys(saved).length;
  if(!count)return;
  out.textContent='Found '+count+' saved runtimes in this browser. Enter your key and press Restore saved runtimes to sync them after a restart.';
}
const restoreBtn=document.createElement('button');restoreBtn.type='button';restoreBtn.textContent='Restore saved runtimes';scanAllBtn.insertAdjacentElement('beforebegin',restoreBtn);
restoreBtn.addEventListener('click',async()=>{const key=keyEl.value.trim();if(!key){out.textContent='Enter your Render runtime scan key.';return;}restoreBtn.disabled=true;try{const saved=JSON.parse(localStorage.getItem('narucannon-runtime-results-v1')||'{}');const r=await fetch('/admin/runtime-overrides',{method:'POST',headers:{'content-type':'application/json','x-runtime-scan-key':key},body:JSON.stringify({results:Object.entries(saved).map(([id,runtime])=>({id,runtime}))})});const d=await r.json();if(!r.ok)throw new Error(d.error||('HTTP '+r.status));out.textContent='Restored '+d.restored+' saved runtimes to the addon.'+(d.persisted?' Runtime file persisted on the server.':' Server file persistence unavailable; configure a mounted persistent disk.');}catch(e){out.textContent='Restore failed: '+e.message;}finally{restoreBtn.disabled=false;}});
scanAllBtn.addEventListener('click',async()=>{const key=keyEl.value.trim();if(!key){out.textContent='Enter your Render runtime scan key.';return;}scanAllBtn.disabled=true;scanBtn.disabled=true;loadBtn.disabled=true;restoreBtn.disabled=true;const summary=[];let total=0,success=0,failed=0;const seasons=Array.from({length:13},(_,i)=>i);try{for(const season of seasons){const result=await runScan(season,key);total+=result.total;success+=result.successful;failed+=result.failed;summary.push((season===0?'Specials':'S'+season)+': '+result.successful+'/'+result.total+' runtimes found');}out.textContent='All scans finished.\n'+summary.join('\n')+'\n\nTOTAL: '+success+'/'+total+' runtimes found; '+failed+' unavailable.\nEvery successful runtime has been saved automatically to the addon.';}catch(e){out.textContent='Stopped: '+e.message+'\n'+summary.join('\n')+'\nPartial total: '+success+'/'+total+' successful; '+failed+' unavailable.';}finally{scanAllBtn.disabled=false;loadBtn.disabled=false;restoreBtn.disabled=false;scanBtn.disabled=loadedSeason===null;}});
restoreSavedRuntimes();
</script></html>`);
});

app.get("/admin/runtime-episodes", async (req, res) => {
  if (!RUNTIME_SCAN_KEY || req.get("x-runtime-scan-key") !== RUNTIME_SCAN_KEY) return res.sendStatus(404);
  res.setHeader("Cache-Control", "no-store");
  try {
    const season = Number(req.query.season);
    if (!Number.isInteger(season) || season < 0 || season > 12) return res.status(400).json({ error: "Invalid season number" });
    const all = await getAllEpisodes();
    const episodes = all.filter(ep => ep.season === season).sort((a,b) => a.episode-b.episode)
      .map(ep => ({ id: ep.id, episode: ep.episode, title: ep.title || `Episode ${ep.episode}`, runtime: runtimeOverrides.get(ep.id) || null, runtimeKnown: runtimeOverrides.has(ep.id) }));
    res.json({ season, count: episodes.length, episodes });
  } catch (error) {
    console.error("Runtime episode list failed:", error);
    res.status(500).json({ error: "Could not load episode list", detail: error.message });
  }
});

app.post("/admin/runtime-overrides", (req, res) => {
  if (!RUNTIME_SCAN_KEY || req.get("x-runtime-scan-key") !== RUNTIME_SCAN_KEY) return res.sendStatus(404);
  const results = Array.isArray(req.body?.results) ? req.body.results : [];
  if (results.length > 2500) return res.status(413).json({ error: "Too many runtime records" });
  let restored = 0;
  for (const item of results) {
    if (!item || typeof item.id !== "string" || !/^narucannon:(?:0|[1-9]|1[0-2]):[1-9][0-9]*$/.test(item.id)) continue;
    if (typeof item.runtime !== "string" || !/^\d{1,3}:\d{2}$/.test(item.runtime)) continue;
    runtimeOverrides.set(item.id, item.runtime);
    restored++;
  }
  const persisted = saveRuntimeOverrides();
  res.setHeader("Cache-Control", "no-store");
  res.json({ restored, persisted });
});

const runtimeScanJobs = new Map();

async function executeRuntimeScan(job) {
  const queue = [...job.targets];
  async function worker() {
    while (queue.length) {
      const ep = queue.shift();
      try {
        const source = ep.url ? ep : await findPixeldrainEpisode(ep.id);
        if (!source || !source.url) throw new Error("Matching Pixeldrain file was not found");
        const measured = await probeRuntime(source.url);
        runtimeOverrides.set(ep.id, measured.runtime);
        job.results.push({ id: ep.id, title: ep.title || source.title, ...measured });
        job.successful++;
      } catch (error) {
        job.results.push({ id: ep.id, title: ep.title, error: error.message });
        job.failed++;
      }
      job.completed++;
      job.persisted = saveRuntimeOverrides();
    }
  }
  await Promise.all(Array.from({ length: Math.min(5, queue.length || 1) }, worker));
  job.done = true;
  job.finishedAt = Date.now();
  job.persisted = saveRuntimeOverrides();
}

function makeRuntimeScanJob(season, limit) {
  const all = getAllEpisodes();
  return all.then(episodes => {
    const targets = episodes.filter(ep => ep.season === season && !runtimeOverrides.has(ep.id)).slice(0, limit);
    const id = crypto.randomUUID();
    const job = { id, season, total: targets.length, completed: 0, successful: 0, failed: 0, done: false, persisted: true, targets, results: [], createdAt: Date.now() };
    runtimeScanJobs.set(id, job);
    executeRuntimeScan(job).catch(error => { console.error("Background runtime scan failed:", error); job.error = error.message; job.done = true; job.finishedAt = Date.now(); });
    for (const [jobId, oldJob] of runtimeScanJobs) if (oldJob.done && Date.now() - (oldJob.finishedAt || oldJob.createdAt) > 30 * 60 * 1000) runtimeScanJobs.delete(jobId);
    return job;
  });
}

app.get("/admin/runtime-scan/start", async (req, res) => {
  if (!RUNTIME_SCAN_KEY || req.get("x-runtime-scan-key") !== RUNTIME_SCAN_KEY) return res.sendStatus(404);
  try {
    const season = Number(req.query.season);
    if (!Number.isInteger(season) || season < 0 || season > 12) return res.status(400).json({ error: "Invalid season number" });
    const limit = Math.max(1, Math.min(250, Number(req.query.limit) || 250));
    const job = await makeRuntimeScanJob(season, limit);
    res.setHeader("Cache-Control", "no-store");
    res.status(202).json({ id: job.id, season, total: job.total, message: "Runtime scan started" });
  } catch (error) {
    console.error("Runtime scan start failed:", error);
    res.status(500).json({ error: "Could not start runtime scan", detail: error.message });
  }
});

app.get("/admin/runtime-scan/status", (req, res) => {
  if (!RUNTIME_SCAN_KEY || req.get("x-runtime-scan-key") !== RUNTIME_SCAN_KEY) return res.sendStatus(404);
  const job = runtimeScanJobs.get(String(req.query.id || ""));
  if (!job) return res.status(404).json({ error: "Scan not found or expired" });
  res.setHeader("Cache-Control", "no-store");
  res.json({ id: job.id, season: job.season, total: job.total, completed: job.completed, successful: job.successful, failed: job.failed, done: job.done, persisted: job.persisted, error: job.error || null, results: job.done ? job.results : undefined });
});

// Legacy route now starts a background scan and returns immediately.
app.get("/admin/runtime-scan", async (req, res) => {
  if (!RUNTIME_SCAN_KEY || req.get("x-runtime-scan-key") !== RUNTIME_SCAN_KEY) return res.sendStatus(404);
  try {
    const season = Number(req.query.season);
    if (!Number.isInteger(season) || season < 0 || season > 12) return res.status(400).json({ error: "Invalid season number" });
    const limit = Math.max(1, Math.min(250, Number(req.query.limit) || 250));
    const job = await makeRuntimeScanJob(season, limit);
    res.setHeader("Cache-Control", "no-store");
    res.status(202).json({ id: job.id, season, total: job.total, message: "Runtime scan started; poll /admin/runtime-scan/status?id=" + job.id });
  } catch (error) {
    res.status(500).json({ error: "Runtime scan failed to start", detail: error.message });
  }
});


// Start the HTTP server on Render's assigned port.
app.listen(PORT, "0.0.0.0", () => {
  console.log(`NaruCannon addon listening on port ${PORT}`);
});
