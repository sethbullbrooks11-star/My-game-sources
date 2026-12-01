const JSON_URL = "https://githubusercontent.com";

async function getGames() {
  const response = await fetch(JSON_URL);
  return await response.json();
}

module.exports = { getGames };
