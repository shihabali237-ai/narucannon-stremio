const express = require("express");

const app = express();
const PORT = process.env.PORT || 8080;
const PIXELDRAIN_ID = "CEG3sGRE";
const PIXELDRAIN_API = `https://pixeldrain.net/api/filesystem/${PIXELDRAIN_ID}`;
const CACHE_TTL = 10 * 60 * 1000;

const showDescription =
  "Naruto Uzumaki is a young ninja with a dream of becoming Hokage. NaruCannon Recut presents the story in a streamlined format, cutting filler, excessive recaps and unnecessary repetition while keeping the main story intact.";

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
  "narucannon:3:1": "https://animehistory.org/uploads/screencaps/naruto-episode-081-return-of-the-morning-mist/cap_19-28_ff08.jpg"
};

// Direct, individually selected screenshot URLs for Seasons 3–12.
const seasonThumbnails = {
  3: [
    "https://animehistory.org/uploads/screencaps/naruto-episode-081-return-of-the-morning-mist/cap_19-28_ff08.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-082-eye-to-eye-sharingan-vs-sharingan_/cap_06-08_ea91.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-083-jiraiya-naruto_s-potential-disaster_/cap_06-08_95fe.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-084-roar_-chidori_-brother-vs-brother_/cap_06-08_0e73.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-085-hate-among-the-uchihas-the-last-of-the-clan_/cap_05-58_84f3.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-087-keep-on-training-pop-goes-the-water-balloon_/cap_06-02_36cd.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-088-focal-point-the-mark-of-the-leaf/cap_06-02_ab6f.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-089-an-impossible-choice-the-pain-within-tsunade_s-heart/cap_06-02_e72e.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-091-inheritance_-the-necklace-of-death_/cap_06-02_537a.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-092-a-dubious-offer_-tsunade_s-choice_/cap_06-02_c6d6.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-093-breakdown_-the-deal-is-off_/cap_06-15_eb19.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-096-deadlock_-sannin-showdown_/cap_06-06_bbd8.jpg",
  ],
  4: [
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-098-tsunade_s-warning-ninja-no-more_/cap_06-13_46dc.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-100-sensei-and-student-the-bond-of-the-shinobi/cap_06-06_c2d5.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-108-bitter-rivals-and-broken-bonds/cap_05-26_354b.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-109-an-invitation-from-the-sound/cap_05-26_7c58.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-111-sound-vs-leaf/cap_05-37_62dc.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-113-full-throttle-power_-choji_-ablaze_/cap_05-23_fac2.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-114-good-bye-old-friend--_-i_ll-always-believe-in-you_/cap_05-23_2344.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-116-360-degrees-of-vision-the-byakugan_s-blind-spot/cap_04-51_35b7.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-118-the-vessel-arrives-too-late/cap_03-24_3536.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-119-miscalculation-a-new-enemy-appears_/cap_08-06_e622.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-121-to-each-his-own-battle/cap_05-12_abe5.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-123-the-leaf_s-handsome-devil_/cap_04-54_dcae.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-125-the-sand-shinobi-allies-of-the-leaf/cap_04-54_1654.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-126-showdown-gaara-vs-kimimaro_/cap_04-54_020d.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-128-a-cry-on-deaf-ears/cap_00-06-36_0415.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-130-father-and-son_-the-broken-crest/cap_00-04-23_22d4.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-131-the-secrets-of-the-mangekyo-sharingan_/cap_00-04-31_6f74.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-133-a-plea-from-a-friend/cap_04-57_a267.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-135-the-promise-that-could-not-be-kept/cap_04-50_2d2f.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-141-sakura_s-determination/cap_06-36_03dc.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-147-a-clash-of-fate-you-can_t-bring-me-down/cap_06-36_c868.jpg",
    "https://www.animehistory.org/uploads/screencaps/naruto-episode-220-departure/cap_00-04-47_c6f9.jpg",
  ],
  5: [
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E002-The-Akatsuki-Makes-Its-Move/cap_00-05-51_6c8f.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E004-The-Jinchuriki-of-Sand/cap_00-04-40_7fbb.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E007-Run-Kankuro/cap_00-04-40_0569.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E009-The-Jinchuriki-s-Tears/cap_00-04-40_1692.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E012-The-Retired-Granny-s-Resolve/cap_00-04-40_40f0.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E014-Naruto-s-Growth/cap_00-04-40_5201.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E017-The-Death-of-Gaara/cap_00-04-40_6959.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E019-Traps-Activate-Team-Guy-s-Enemy/cap_00-04-40_7235.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E021-Sasori-s-Real-Face/cap_00-04-40_4dd1.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E024-The-Third-Kazekage/cap_00-04-40_733b.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E026-Puppet-Fight-10-vs-100/cap_00-04-40_2dbf.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E029-Kakashi-Enlightened/cap_00-04-45_2e11.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E031-The-Legacy/cap_00-04-40_3b85.jpg",
  ],
  6: [
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E033-The-New-Target/cap_00-04-40_5952.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E035-An-Unnecessary-Addition/cap_00-04-40_2ab4.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E037-Untitled/cap_00-04-40_7aaa.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E039-The-Tenchi-Bridge/cap_00-04-40_0a49.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E041-The-Top-Secret-Mission-Begins/cap_00-04-40_04d9.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E043-Sakura-s-Tears/cap_00-04-40_6413.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E045-The-Consequences-of-Betrayal/cap_00-04-40_75c8.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E047-Infiltration-The-Den-of-the-Snake/cap_00-04-40_3c5d.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E049-Something-Important/cap_00-04-40_0523.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E051-Reunion/cap_00-04-40_310a.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E053-Title/cap_00-04-39_1e99.jpg",
  ],
  7: [
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E055-Wind/cap_00-04-50_288f.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E071-My-Friend/cap_00-04-40_32ad.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E073-Akatsuki-s-Invasion/cap_00-04-40_610b.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E075-The-Old-Monk-s-Prayer/cap_00-04-45_75ce.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E077-Climbing-Silver/cap_00-04-45_2c98.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E079-Unfulfilled-Scream/cap_00-04-49_53b8.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E081-Shattering-News/cap_00-04-45_0591.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E083-Target-Locked-On/cap_00-04-40_092a.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E085-The-Terrifying-Secret/cap_00-04-40_088e.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E087-When-You-Curse-Someone-You-Dig-Your-Own-Grave/cap_00-04-40_6146.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E089-The-Price-of-Power/cap_00-07-07_7540.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E112-A-Place-to-Return-To/cap_00-04-48_61da.jpg",
  ],
  8: [
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E090-A-Shinobi-s-Determination/cap_00-06-13_7cbf.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E113-The-Serpent-s-Pupil/cap_00-04-52_6b34.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E115-Zabuza-s-Blade/cap_00-04-43_5874.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E117-Jugo-of-the-Northern-Hideout/cap_00-04-43_618b.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E121-Assemble/cap_00-04-38_520b.jpg",
    "https://www.animehistory.org/uploads/screencaps/Naruto-Shippuden-E122-The-Hunt/cap_00-04-52_5edf.jpg",
    "htt