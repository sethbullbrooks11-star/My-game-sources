const axios = require("axios");
const cheerio = require("cheerio");

const JSON_URL =
  "https://githubusercontent.com";

let cachedGames = null;

async function loadGamesFromJson() {
  if (cachedGames) return cachedGames;
  try {
    const { data } = await axios.get(JSON_URL);
    const list = Array.isArray(data) ? data : data.games || [];

    cachedGames = list.map((g) => {
      // Handle different possible key names in all_games.json
      const rawName = g.name || g.title || "Unknown Game";
      const cleanName = rawName.split("Free Download")[0].trim();

      return {
        name: cleanName,
        thumbnail_link: g.thumbnail_link || g.image || "",
        categories: g.categories || ["all"],
        url: g.url || g.link || "",
        download_links: [],
      };
    });

    return cachedGames;
  } catch (err) {
    console.error("Failed to load all_games.json:", err);
    return [];
  }
}

module.exports = {
  name: "SteamRIP (Full Catalog)",
  categories: ["all"],
  capabilities: {
    hasCategoryPagination: true,
    hasSearchPagination: true,
  },

  async get_homepage_games() {
    const games = await loadGamesFromJson();
    // Return the first 50 games so the homepage doesn't lag from rendering 4,983 cards at once
    return games.slice(0, 50);
  },

  async search_games(query, page_number = 1) {
    const games = await loadGamesFromJson();
    const q = query.toLowerCase().trim();
    const filtered = games.filter((g) => g.name.toLowerCase().includes(q));

    const pageSize = 40;
    const start = (page_number - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  },

  async get_games_by_category(category, page_number = 1) {
    const games = await loadGamesFromJson();
    const pageSize = 40;
    const start = (page_number - 1) * pageSize;
    return games.slice(start, start + pageSize);
  },

  async get_game_details(url) {
    try {
      const res = await axios.get(url);
      const $ = cheerio.load(res.data);
      const download_links = [];

      $("a").each((_, el) => {
        if ($(el).text().trim() === "DOWNLOAD HERE") {
          let dl = $(el).attr("href");
          if (dl) {
            if (dl.startsWith("//")) dl = "https:" + dl;
            download_links.push(dl);
          }
        }
      });

      // Also grab the cover image from the game page if missing in JSON
      const img =
        $("div.entry-content img").first().attr("data-src") ||
        $("div.entry-content img").first().attr("src") ||
        "";

      return { download_links, thumbnail_link: img };
    } catch (err) {
      return { download_links: [] };
    }
  },
};
