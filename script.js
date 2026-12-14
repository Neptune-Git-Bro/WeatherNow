/* WeatherNow — Week 4 final upgrade
   Live weather by Open-Meteo. Preferences and saved places stay in this browser. */
const $ = (id) => document.getElementById(id);
const STORE = { theme: "weathernow-theme", unit: "weathernow-unit", saved: "weathernow-saved", recent: "weathernow-recent", last: "weathernow-last-weather" };
let unit = localStorage.getItem(STORE.unit) || "C";
let weatherData = null;
let currentPlace = null;
let isLoading = false;

const el = {
  form: $("search-form"), input: $("city-search"), button: $("search-button"), message: $("search-message"),
  title: $("current-title"), date: $("current-date"), condition: $("current-condition"), icon: $("current-icon"),
  temp: $("current-temperature"), feels: $("feels-like"), humidity: $("humidity"), wind: $("wind-speed"),
  uv: $("uv-index"), visibility: $("visibility"), hourly: $("hourly-forecast"), daily: $("forecast-grid"),
  sunrise: $("sunrise"), sunset: $("sunset"), rain: $("rain-probability"), gusts: $("wind-gusts"),
  direction: $("wind-direction"), saved: $("saved-cities"), recentRow: $("recent-row"), recent: $("recent-cities"),
  save: $("save-city"), theme: $("theme-toggle"), unit: $("unit-toggle"), assistant: $("assistant-advice"),
  assistantSummary: $("assistant-summary"), suggestions: $("city-suggestions")
};

const savedCities = readStore(STORE.saved, []);
const recentCities = readStore(STORE.recent, []);

function readStore(key, fallback) {
  try { const value = JSON.parse(localStorage.getItem(key)); return Array.isArray(value) ? value : fallback; }
  catch { return fallback; }
}
function writeStore(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Private browsing/storage limits */ }
}
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
}
function celsius(value) { return unit === "C" ? Math.round(value) : Math.round(value * 9 / 5 + 32); }
function temp(value) { return value == null ? "--°" : celsius(value) + "°"; }
function speed(value) { return value == null ? "--" : Math.round(value) + " km/h"; }
function timeLabel(value, timeZone) {
  if (!value) return "--:--";
  const date = new Date(value);
  return new Intl.DateTimeFormat([], { hour: "numeric", minute: "2-digit", ...(timeZone ? { timeZone } : {}) }).format(date);
}
function clockLabel(timeZone) {
  if (!timeZone) return "Local time unavailable";
  try {
    return new Intl.DateTimeFormat([], { hour: "numeric", minute: "2-digit", hour12: true, timeZone }).format(new Date());
  } catch {
    return "Local time unavailable";
  }
}
function updateLocalClocks() {
  document.querySelectorAll("[data-local-clock]").forEach((node) => {
    node.textContent = clockLabel(node.dataset.timezone);
  });
  if (weatherData?.data?.timezone && currentPlace) {
    const zone = weatherData.data.timezone;
    const date = new Intl.DateTimeFormat([], { weekday: "long", month: "long", day: "numeric", timeZone: zone }).format(new Date());
    el.date.textContent = date + " · " + clockLabel(zone) + " local time";
  }
}
async function fetchTimezone(place) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: place.latitude, longitude: place.longitude,
    current: "temperature_2m", timezone: "auto", forecast_days: "1"
  });
  const response = await fetch(url);
  if (!response.ok) throw new Error("Timezone lookup failed");
  const data = await response.json();
  if (!data.timezone) throw new Error("Timezone unavailable");
  return data.timezone;
}
async function resolveSavedTimezones() {
  const missing = savedCities.filter((place) => !place.timezone);
  await Promise.all(missing.map(async (place) => {
    try { place.timezone = await fetchTimezone(place); }
    catch { /* Keep the saved city usable even if its clock cannot be resolved. */ }
  }));
  writeStore(STORE.saved, savedCities);
  renderSaved();
  updateLocalClocks();
}
function weatherInfo(code, isDay = true) {
  if (code === 0) return { label: isDay ? "Clear sky" : "Clear night", icon: isDay ? "☀️" : "🌙" };
  if (code === 1) return { label: "Mostly clear", icon: isDay ? "🌤️" : "🌙" };
  if (code === 2) return { label: "Partly cloudy", icon: "⛅" };
  if (code === 3) return { label: "Overcast", icon: "☁️" };
  if ([45,48].includes(code)) return { label: "Fog", icon: "🌫️" };
  if ([51,53,55,56,57].includes(code)) return { label: "Drizzle", icon: "🌦️" };
  if ([61,63,65,66,67,80,81,82].includes(code)) return { label: "Rain", icon: "🌧️" };
  if ([71,73,75,77,85,86].includes(code)) return { label: "Snow", icon: "❄️" };
  if ([95,96,99].includes(code)) return { label: "Thunderstorm", icon: "⛈️" };
  return { label: "Conditions unavailable", icon: "🌡️" };
}
function directionName(degrees) {
  if (degrees == null) return "Wind direction unavailable";
  return ["N","NE","E","SE","S","SW","W","NW"][Math.round(degrees / 45) % 8] + " wind";
}
function setMessage(message, type = "") {
  el.message.textContent = message;
  el.message.dataset.type = type;
}
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  el.theme.textContent = theme === "dark" ? "☀️" : "🌙";
  el.theme.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#101827" : "#f4f7fc");
}
function initTheme() {
  const stored = localStorage.getItem(STORE.theme);
  const preferred = window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  applyTheme(stored || preferred);
}
function cityLabel(place) {
  return [place.name, place.admin1, place.country].filter(Boolean).join(", ");
}
function cityKey(place) {
  return [place.name, place.country].join("|").toLowerCase();
}
async function findCity(name) {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({ name, count: "8", language: "en", format: "json" });
  const response = await fetch(url);
  if (!response.ok) throw new Error("City search is temporarily unavailable. Try again in a moment.");
  const data = await response.json();
  if (!data.results?.length) throw new Error('We could not find "' + name + '". Check the spelling and try again.');
  const exact = data.results.find((item) => item.name.toLowerCase() === name.trim().toLowerCase());
  return exact || data.results[0];
}
let suggestionTimer;
let suggestionResults = [];
let activeSuggestion = -1;
let suggestionRequest = 0;
function closeSuggestions() {
  if (!el.suggestions) return;
  el.suggestions.hidden = true;
  el.suggestions.innerHTML = "";
  suggestionResults = [];
  activeSuggestion = -1;
}
function selectSuggestion(index) {
  const place = suggestionResults[index];
  if (!place) return;
  el.input.value = place.name;
  closeSuggestions();
  loadPlace(place);
}
async function showSuggestions(query) {
  const requestId = ++suggestionRequest;
  if (query.length < 2) { closeSuggestions(); return; }
  el.suggestions.innerHTML = '<p class="suggestion-empty">Finding locations…</p>';
  el.suggestions.hidden = false;
  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.search = new URLSearchParams({name:query,count:"6",language:"en",format:"json"});
    const response = await fetch(url);
    if (!response.ok) throw new Error("Search unavailable");
    const data = await response.json();
    if (requestId !== suggestionRequest) return;
    suggestionResults = data.results || [];
    activeSuggestion = -1;
    el.suggestions.innerHTML = suggestionResults.length ? suggestionResults.map((place,index) =>
      '<button type="button" class="suggestion-option" role="option" aria-selected="false" data-suggestion="' + index + '"><span class="suggestion-pin">⌖</span><span class="suggestion-copy"><strong>' + escapeHTML(place.name) + '</strong><small>' + escapeHTML([place.admin1,place.country].filter(Boolean).join(", ")) + '</small></span><span class="suggestion-arrow">↗</span></button>'
    ).join("") : '<p class="suggestion-empty">No matching locations found. Try another spelling.</p>';
    el.suggestions.hidden = false;
  } catch {
    if (requestId === suggestionRequest) {
      el.suggestions.innerHTML = '<p class="suggestion-empty">Suggestions unavailable right now. You can still press Search.</p>';
      el.suggestions.hidden = false;
    }
  }
}
el.input.addEventListener("input", () => {
  clearTimeout(suggestionTimer);
  suggestionTimer = setTimeout(() => showSuggestions(el.input.value.trim()), 250);
});
el.input.addEventListener("keydown", (event) => {
  if (event.key === "Escape") { closeSuggestions(); return; }
  if (!suggestionResults.length) return;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    activeSuggestion = (activeSuggestion + (event.key === "ArrowDown" ? 1 : -1) + suggestionResults.length) % suggestionResults.length;
    el.suggestions.querySelectorAll(".suggestion-option").forEach((button,index) => {
      button.setAttribute("aria-selected", String(index === activeSuggestion));
      if (index === activeSuggestion) button.scrollIntoView({block:"nearest"});
    });
  } else if (event.key === "Enter" && activeSuggestion >= 0) {
    event.preventDefault();
    selectSuggestion(activeSuggestion);
  }
});
el.suggestions?.addEventListener("mousedown", event => event.preventDefault());
el.suggestions?.addEventListener("click", event => {
  const button = event.target.closest("[data-suggestion]");
  if (button) selectSuggestion(Number(button.dataset.suggestion));
});
document.addEventListener("click", event => {
  if (!event.target.closest(".search-form") && !event.target.closest(".suggestions")) closeSuggestions();
});

async function fetchWeather(place) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: place.latitude, longitude: place.longitude,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,precipitation,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index",
    hourly: "temperature_2m,precipitation_probability,weather_code,wind_speed_10m,visibility",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max,wind_speed_10m_max",
    temperature_unit: "celsius", wind_speed_unit: "kmh", timezone: "auto", forecast_days: "7", forecast_hours: "24"
  });
  const response = await fetch(url);
  if (!response.ok) throw new Error("Weather data could not be loaded. Please try again.");
  const data = await response.json();
  if (!data.current || !data.hourly || !data.daily) throw new Error("The weather service returned incomplete data.");
  return data;
}
function rememberRecent(place) {
  const item = { name: place.name, country: place.country || "", admin1: place.admin1 || "", latitude: place.latitude, longitude: place.longitude };
  const next = [item, ...recentCities.filter((p) => cityKey(p) !== cityKey(item))].slice(0, 5);
  recentCities.splice(0, recentCities.length, ...next);
  writeStore(STORE.recent, recentCities);
  renderRecent();
}
async function loadPlace(place, message = "") {
  if (isLoading) return;
  isLoading = true;
  el.button.disabled = true;
  el.button.textContent = "Loading...";
  setMessage(message || "Loading live weather for " + cityLabel(place) + "...");
  try {
    const data = await fetchWeather(place);
    currentPlace = { name: place.name, country: place.country || "", admin1: place.admin1 || "", latitude: place.latitude, longitude: place.longitude, timezone: data.timezone || place.timezone || "" };
    weatherData = { location: currentPlace, data };
    try { localStorage.setItem(STORE.last, JSON.stringify(weatherData)); } catch { /* Continue without offline snapshot */ }
    rememberRecent(currentPlace);
    renderDashboard();
    setMessage("Live weather updated for " + cityLabel(currentPlace) + ".", "success");
  } catch (error) {
    setMessage(error.message || "Something went wrong. Please try again.", "error");
  } finally {
    isLoading = false;
    el.button.disabled = false;
    el.button.textContent = "Search";
  }
}
function renderCurrent(c, hourly = weatherData?.data?.hourly) {
  const info = weatherInfo(c.weather_code, c.is_day === 1);
  el.title.textContent = cityLabel(currentPlace);
  const zone = weatherData?.data?.timezone || currentPlace.timezone;
  el.date.textContent = new Intl.DateTimeFormat([], { weekday: "long", month: "long", day: "numeric", ...(zone ? { timeZone: zone } : {}) }).format(new Date()) + (zone ? " · " + clockLabel(zone) + " local time" : "");
  el.condition.textContent = info.label;
  el.icon.textContent = info.icon;
  el.temp.innerHTML = escapeHTML(temp(c.temperature_2m)) + '<span>' + unit + '</span>';
  el.feels.textContent = "Feels like " + temp(c.apparent_temperature);
  el.humidity.textContent = Math.round(c.relative_humidity_2m) + "%";
  el.wind.textContent = speed(c.wind_speed_10m);
  el.uv.textContent = c.uv_index == null ? "Unavailable" : c.uv_index.toFixed(1);
  const visibilityIndex = hourly.time.findIndex((time) => time.slice(0, 13) === c.time.slice(0, 13));
  const visibility = visibilityIndex >= 0 ? hourly.visibility?.[visibilityIndex] : null;
  el.visibility.textContent = visibility == null ? "Unavailable" : (visibility / 1000).toFixed(1) + " km";
  el.gusts.textContent = speed(c.wind_gusts_10m);
  el.direction.textContent = directionName(c.wind_direction_10m);
  el.save.setAttribute("aria-pressed", String(isSaved(currentPlace)));
  el.save.classList.toggle("is-saved", isSaved(currentPlace));
  el.save.innerHTML = isSaved(currentPlace) ? "★ <span>Saved</span>" : "☆ <span>Save city</span>";
}
function renderHourly(hourly) {
  const now = Date.now();
  let start = hourly.time.findIndex((time) => new Date(time).getTime() >= now - 30 * 60 * 1000);
  if (start < 0) start = 0;
  const end = Math.min(start + 24, hourly.time.length);
  const cards = [];
  for (let i = start; i < end; i++) {
    const hour = new Date(hourly.time[i]);
    const info = weatherInfo(hourly.weather_code[i], hour.getHours() >= 6 && hour.getHours() < 18);
    cards.push('<article class="hour-card"><p>' + (i === start ? "Now" : timeLabel(hourly.time[i])) + '</p><span>' + info.icon + '</span><strong>' + temp(hourly.temperature_2m[i]) + '</strong><small>☂ ' + (hourly.precipitation_probability[i] ?? 0) + '%</small></article>');
  }
  el.hourly.innerHTML = cards.join("") || '<p class="muted">Hourly forecast unavailable.</p>';
}
function renderDaily(daily) {
  el.daily.innerHTML = daily.time.map((date, i) => {
    const day = i === 0 ? "Today" : new Date(date + "T12:00:00").toLocaleDateString([], { weekday: "short" });
    const info = weatherInfo(daily.weather_code[i]);
    return '<article class="forecast-card ' + (i === 0 ? "today" : "") + '"><p class="day">' + day + '</p><span class="forecast-icon">' + info.icon + '</span><p class="forecast-condition">' + info.label + '</p><p class="forecast-temp">' + temp(daily.temperature_2m_max[i]) + ' <span>' + temp(daily.temperature_2m_min[i]) + '</span></p><small>☂ ' + (daily.precipitation_probability_max[i] ?? 0) + '%</small></article>';
  }).join("");
}
function renderSunAndRain(daily) {
  el.sunrise.textContent = timeLabel(daily.sunrise?.[0]);
  el.sunset.textContent = timeLabel(daily.sunset?.[0]);
  el.rain.textContent = (daily.precipitation_probability_max?.[0] ?? 0) + "%";
}
function buildAdvice(data) {
  const c = data.current, d = data.daily;
  const rain = d.precipitation_probability_max?.[0] ?? 0;
  const uv = Math.max(c.uv_index ?? 0, d.uv_index_max?.[0] ?? 0);
  const gust = c.wind_gusts_10m ?? 0;
  const code = c.weather_code;
  const items = [];
  if ([95,96,99].includes(code)) items.push(["warning", "Thunderstorm nearby", "Outdoor plans may be disrupted. Move indoors if thunder is heard and follow local safety guidance.", "The current weather code indicates a thunderstorm."]);
  if (rain >= 60 || (c.precipitation ?? 0) > 0) items.push(["rain", "Take an umbrella", "A rain shower is possible today, so carrying an umbrella or light rain jacket is a sensible choice.", "Today's highest forecast rain probability is " + rain + "%."]);
  else if (rain >= 30) items.push(["rain", "Keep rain gear handy", "There is some chance of rain. Check the sky before heading out for a long trip.", "Today's rain probability is " + rain + "%."]);
  if (uv >= 6) items.push(["sun", "Protect yourself from the sun", "Use shade, sunscreen and protective clothing during stronger sunlight hours.", "The forecast UV index reaches " + uv.toFixed(1) + "."]);
  if (gust >= 40) items.push(["wind", "Be mindful of strong gusts", "Secure loose outdoor items and take care around trees or exposed areas.", "Current wind gusts are around " + Math.round(gust) + " km/h."]);
  if (c.apparent_temperature >= 32) items.push(["heat", "Dress light and stay hydrated", "Choose breathable clothing, drink water and take breaks in a cool place.", "It feels like " + Math.round(c.apparent_temperature) + "°C."]);
  if (c.apparent_temperature <= 12) items.push(["cold", "Consider an extra layer", "A light jacket or warm layer may make time outdoors more comfortable.", "It feels like " + Math.round(c.apparent_temperature) + "°C."]);
  if (!items.length) items.push(["good", "A good day to get outside", "Conditions look relatively settled. Enjoy your plans and check again before longer outdoor activities.", "No high rain, UV, wind or temperature triggers were detected in the available data."]);
  const summary = weatherInfo(code, c.is_day === 1).label + " in " + currentPlace.name + ", with a feels-like temperature of " + Math.round(c.apparent_temperature) + "°C.";
  el.assistantSummary.textContent = summary;
  el.assistant.innerHTML = items.map(([type, title, advice, reason]) => '<article class="advice-item ' + type + '"><span class="advice-symbol">' + ({warning:"⚠",rain:"☂",sun:"☀",wind:"↗",heat:"♨",cold:"❄",good:"✓"}[type]) + '</span><div><strong>' + title + '</strong><p>' + advice + '</p><small>Why: ' + reason + '</small></div></article>').join("");
}
function renderDashboard() {
  if (!weatherData) return;
  const data = weatherData.data;
  renderCurrent(data.current, data.hourly);
  renderHourly(data.hourly);
  renderDaily(data.daily);
  renderSunAndRain(data.daily);
  buildAdvice(data);
}
function isSaved(place) { return savedCities.some((item) => cityKey(item) === cityKey(place)); }
function renderSaved() {
  const quickCities = $("quick-city-list");
  if (quickCities) quickCities.innerHTML = savedCities.length ? savedCities.map((place) => '<button type="button" class="quick-city-button" data-quick-city="' + escapeHTML(cityKey(place)) + '"><strong>' + escapeHTML(place.name) + '</strong><small>' + escapeHTML([place.admin1, place.country].filter(Boolean).join(", ")) + '</small></button>').join("") : '<p class="quick-empty">Save a city and it will appear here.</p>';
  if (!savedCities.length) {
    el.saved.innerHTML = '<p class="muted small">Save a city to keep it close.</p>';
    return;
  }
  el.saved.innerHTML = savedCities.map((place) => '<div class="saved-chip"><button type="button" class="city-chip" data-city="' + escapeHTML(cityKey(place)) + '">' + escapeHTML(place.name) + '<small>' + escapeHTML(place.country) + '</small><small class="saved-local-time" data-local-clock data-timezone="' + escapeHTML(place.timezone || "") + '">' + (place.timezone ? escapeHTML(clockLabel(place.timezone)) : "Local time loading…") + '</small></button><button type="button" class="remove-city" data-remove="' + escapeHTML(cityKey(place)) + '" aria-label="Remove ' + escapeHTML(place.name) + '">×</button></div>').join("");
}
function renderRecent() {
  el.recentRow.hidden = !recentCities.length;
  el.recent.innerHTML = recentCities.map((place) => '<button type="button" class="recent-chip" data-recent="' + escapeHTML(cityKey(place)) + '">' + escapeHTML(place.name) + '</button>').join("");
}
function findStoredPlace(key, list) { return list.find((place) => cityKey(place) === key); }

el.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = el.input.value.trim();
  if (!name) { setMessage("Enter a city name first.", "error"); el.input.focus(); return; }
  try {
    closeSuggestions();
    isLoading = true;
    el.button.disabled = true;
    el.button.textContent = "Searching...";
    setMessage("Finding " + name + "...");
    const place = await findCity(name);
    isLoading = false;
    await loadPlace(place);
    if (weatherData) el.input.value = "";
  } catch (error) {
    isLoading = false;
    el.button.disabled = false;
    el.button.textContent = "Search";
    setMessage(error.message, "error");
  }
});
el.unit.addEventListener("click", () => {
  unit = unit === "C" ? "F" : "C";
  localStorage.setItem(STORE.unit, unit);
  el.unit.textContent = unit === "C" ? "°C / °F" : "°F / °C";
  renderDashboard();
});
el.theme.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem(STORE.theme, next);
  applyTheme(next);
});
el.save.addEventListener("click", () => {
  if (!currentPlace) return;
  const key = cityKey(currentPlace);
  if (isSaved(currentPlace)) {
    setMessage(cityLabel(currentPlace) + " is already in your saved places. Use the × button on its city chip to remove it.", "success");
    return;
  }
  savedCities.unshift({ ...currentPlace, timezone: weatherData?.data?.timezone || currentPlace.timezone || "" });
  writeStore(STORE.saved, savedCities);
  renderSaved();
  renderCurrent(weatherData.data.current, weatherData.data.hourly);
  setMessage(cityLabel(currentPlace) + " added to your saved places.", "success");
});
el.saved.addEventListener("click", (event) => {
  const remove = event.target.closest("[data-remove]");
  if (remove) {
    const index = savedCities.findIndex((place) => cityKey(place) === remove.dataset.remove);
    if (index >= 0) savedCities.splice(index, 1);
    writeStore(STORE.saved, savedCities);
    renderSaved();
    if (currentPlace && weatherData?.data) renderCurrent(weatherData.data.current, weatherData.data.hourly);
    return;
  }
  const button = event.target.closest("[data-city]");
  if (button) {
    const place = findStoredPlace(button.dataset.city, savedCities);
    if (place) loadPlace(place);
  }
});
el.recent.addEventListener("click", (event) => {
  const button = event.target.closest("[data-recent]");
  if (!button) return;
  const place = findStoredPlace(button.dataset.recent, recentCities);
  if (place) loadPlace(place);
});

document.querySelector(".quick-rail")?.addEventListener("click", (event) => {
  const cityButton = event.target.closest("[data-quick-city]");
  if (!cityButton) return;
  const place = findStoredPlace(cityButton.dataset.quickCity, savedCities);
  if (place) loadPlace(place);
});
document.querySelectorAll("[data-scroll]").forEach((button) => {
  button.addEventListener("click", () => {
    const target = document.querySelector(button.dataset.scroll);
    if (!target) return;
    document.querySelectorAll(".nav-button").forEach((item) => item.classList.toggle("is-active", item.dataset.scroll === button.dataset.scroll));
    target.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",block:"start"});
    if (button.dataset.scroll === "#theme-toggle") setTimeout(() => $("theme-toggle")?.focus(), 350);
  });
});
document.querySelector(".sidebar-brand")?.addEventListener("click", (event) => {
  event.preventDefault();
  document.querySelector("#current-weather")?.scrollIntoView({behavior:"smooth",block:"start"});
});

initTheme();
el.unit.textContent = unit === "C" ? "°C / °F" : "°F / °C";
renderSaved();
renderRecent();
resolveSavedTimezones();
try {
  const cached = JSON.parse(localStorage.getItem(STORE.last) || "null");
  if (cached?.location && cached?.data) {
    currentPlace = cached.location;
    weatherData = cached;
    renderDashboard();
    setMessage("Showing your last saved forecast while we refresh the live data.");
  }
} catch { /* Ignore invalid cache */ }
loadPlace(currentPlace || { name: "Lagos", country: "Nigeria", latitude: 6.5244, longitude: 3.3792 });
setInterval(updateLocalClocks, 60 * 1000);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}));
}
