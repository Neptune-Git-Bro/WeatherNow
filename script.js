/*
 * WeatherNow — Week 3
 * Live weather and seven-day forecasts powered by Open-Meteo.
 * No API key is required.
 */

let unit = "C";
let weatherData = null;

const elements = {
  city: document.getElementById("current-title"),
  date: document.getElementById("current-date"),
  condition: document.getElementById("current-condition"),
  icon: document.getElementById("current-icon"),
  temperature: document.getElementById("current-temperature"),
  feelsLike: document.getElementById("feels-like"),
  wind: document.getElementById("wind-speed"),
  humidity: document.getElementById("humidity"),
  uv: document.getElementById("uv-index"),
  forecast: document.getElementById("forecast-grid"),
  toggle: document.getElementById("unit-toggle"),
  form: document.querySelector(".search-form"),
  searchInput: document.getElementById("city-search"),
  searchButton: document.getElementById("search-button"),
  message: document.getElementById("search-message")
};

function toFahrenheit(celsius) {
  return Math.round((celsius * 9) / 5 + 32);
}

function formatTemperature(celsius) {
  const value = unit === "C" ? Math.round(celsius) : toFahrenheit(celsius);
  return `${value}°${unit}`;
}

function getWeatherInfo(code, isDay = true) {
  if (code === 0) return { label: isDay ? "Clear sky" : "Clear night", emoji: isDay ? "☀️" : "🌙" };
  if (code === 1) return { label: "Mainly clear", emoji: isDay ? "🌤️" : "🌙" };
  if (code === 2) return { label: "Partly cloudy", emoji: "⛅" };
  if (code === 3) return { label: "Overcast", emoji: "☁️" };
  if ([45, 48].includes(code)) return { label: "Fog", emoji: "🌫️" };
  if ([51, 53, 55, 56, 57].includes(code)) return { label: "Drizzle", emoji: "🌦️" };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: "Rain", emoji: "🌧️" };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: "Snow", emoji: "❄️" };
  if ([95, 96, 99].includes(code)) return { label: "Thunderstorm", emoji: "⛈️" };
  return { label: "Conditions unavailable", emoji: "🌡️" };
}

function formatDay(dateString, index) {
  if (index === 0) return "Today";
  return new Date(`${dateString}T12:00:00`).toLocaleDateString("en", { weekday: "short" });
}

function renderCurrent(data) {
  const info = getWeatherInfo(data.weather_code, data.is_day === 1);
  elements.city.textContent = `${weatherData.location.name}, ${weatherData.location.country}`;
  elements.date.textContent = new Date(`${data.time.slice(0, 10)}T12:00:00`).toLocaleDateString("en", {
    weekday: "long", month: "long", day: "numeric"
  });
  elements.condition.textContent = info.label;
  elements.icon.textContent = info.emoji;
  elements.temperature.innerHTML = `${formatTemperature(data.temperature_2m).replace("°" + unit, "")}<span>°${unit}</span>`;
  elements.feelsLike.textContent = `Feels like ${formatTemperature(data.apparent_temperature)}`;
  elements.wind.textContent = `${Math.round(data.wind_speed_10m)} km/h`;
  elements.humidity.textContent = `${Math.round(data.relative_humidity_2m)}%`;
  elements.uv.textContent = data.uv_index == null ? "Unavailable" : data.uv_index.toFixed(1);
}

function renderForecast(daily) {
  elements.forecast.innerHTML = daily.time.map((date, index) => {
    const info = getWeatherInfo(daily.weather_code[index]);
    return `
      <article class="forecast-card ${index === 0 ? "today" : ""}">
        <p class="day">${formatDay(date, index)}</p>
        <span class="forecast-icon" aria-hidden="true">${info.emoji}</span>
        <p class="forecast-condition">${info.label}</p>
        <p class="forecast-temp">${formatTemperature(daily.temperature_2m_max[index])} <span>${formatTemperature(daily.temperature_2m_min[index])}</span></p>
      </article>
    `;
  }).join("");
}

function renderDashboard() {
  if (!weatherData) return;
  renderCurrent(weatherData.current);
  renderForecast(weatherData.daily);
  elements.toggle.textContent = unit === "C" ? "Show °F" : "Show °C";
  elements.toggle.setAttribute("aria-label", `Switch to ${unit === "C" ? "Fahrenheit" : "Celsius"}`);
}

async function findCity(cityName) {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({
    name: cityName,
    count: "1",
    language: "en",
    format: "json"
  });
  const response = await fetch(url);
  if (!response.ok) throw new Error("City search is temporarily unavailable. Please try again.");
  const result = await response.json();
  if (!result.results || result.results.length === 0) {
    throw new Error(`We couldn't find "${cityName}". Check the spelling and try another city.`);
  }
  return result.results[0];
}

async function getWeather(place) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,uv_index",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    temperature_unit: "celsius",
    wind_speed_unit: "kmh",
    timezone: "auto",
    forecast_days: "7"
  });
  const response = await fetch(url);
  if (!response.ok) throw new Error("We couldn't load the weather right now. Please try again.");
  const result = await response.json();
  if (!result.current || !result.daily) throw new Error("The weather service returned incomplete data. Please try again.");
  return result;
}

async function loadCityWeather(cityName) {
  elements.searchButton.disabled = true;
  elements.searchButton.textContent = "Loading...";
  elements.message.textContent = `Finding live weather for ${cityName}...`;

  try {
    const place = await findCity(cityName);
    const result = await getWeather(place);
    weatherData = {
      location: {
        name: place.name,
        country: place.country || place.country_code || "Location",
        admin1: place.admin1 || ""
      },
      current: result.current,
      daily: result.daily
    };
    renderDashboard();
    const area = place.admin1 ? `, ${place.admin1}` : "";
    elements.message.textContent = `Live weather loaded for ${place.name}${area}, ${place.country || ""}.`;
  } catch (error) {
    elements.message.textContent = error.message || "Something went wrong. Please try again.";
  } finally {
    elements.searchButton.disabled = false;
    elements.searchButton.innerHTML = 'Search <span aria-hidden="true">→</span>';
  }
}

elements.form.addEventListener("submit", event => {
  event.preventDefault();
  const city = elements.searchInput.value.trim();
  if (!city) {
    elements.message.textContent = "Please enter a city name before searching.";
    elements.searchInput.focus();
    return;
  }
  loadCityWeather(city);
});

elements.toggle.addEventListener("click", () => {
  if (!weatherData) return;
  unit = unit === "C" ? "F" : "C";
  renderDashboard();
});

loadCityWeather("Lagos");