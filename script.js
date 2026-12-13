/*
 * WeatherNow — Week 2
 * Sample weather is stored in Celsius. Values are converted only when rendered.
 */

const sampleWeather = {
  current: {
    city: "Lagos",
    country: "Nigeria",
    date: "2026-12-13",
    condition: "sunny",
    temperature: 29,
    feelsLike: 32,
    windSpeed: 14,
    humidity: 72,
    uvIndex: "Moderate"
  },
  daily: [
    { date: "2026-12-13", condition: "sunny", label: "Sunny", high: 31, low: 25 },
    { date: "2026-12-14", condition: "sunny", label: "Clear", high: 32, low: 25 },
    { date: "2026-12-15", condition: "cloudy", label: "Partly cloudy", high: 30, low: 24 },
    { date: "2026-12-16", condition: "rain", label: "Showers", high: 29, low: 24 },
    { date: "2026-12-17", condition: "rain", label: "Rain", high: 28, low: 23 },
    { date: "2026-12-18", condition: "cloudy", label: "Cloudy", high: 30, low: 24 },
    { date: "2026-12-19", condition: "sunny", label: "Sunny", high: 31, low: 25 }
  ]
};

let unit = "C";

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
  message: document.getElementById("search-message")
};

function toFahrenheit(celsius) {
  return Math.round((celsius * 9) / 5 + 32);
}

function formatTemperature(celsius) {
  const value = unit === "C" ? Math.round(celsius) : toFahrenheit(celsius);
  return `${value}°${unit}`;
}

function getWeatherEmoji(condition) {
  const emojis = {
    sunny: "☀️",
    clear: "☀️",
    cloudy: "☁️",
    "partly cloudy": "⛅",
    rain: "🌧️",
    rainy: "🌧️",
    showers: "🌦️",
    storm: "⛈️",
    snowy: "❄️"
  };

  return emojis[String(condition).toLowerCase()] || "🌤️";
}

function formatDay(dateString, index) {
  if (index === 0) return "Today";
  return new Date(`${dateString}T12:00:00`).toLocaleDateString("en-IN", {
    weekday: "short"
  });
}

function renderCurrent(data) {
  elements.city.textContent = `${data.city}, ${data.country}`;
  elements.date.textContent = new Date(`${data.date}T12:00:00`).toLocaleDateString("en-IN", {
    weekday: "long",
    month: "long",
    day: "numeric"
  });
  elements.condition.textContent = data.condition.replace(/^./, letter => letter.toUpperCase());
  elements.icon.textContent = getWeatherEmoji(data.condition);
  elements.temperature.innerHTML = `${unit === "C" ? Math.round(data.temperature) : toFahrenheit(data.temperature)}<span>°${unit}</span>`;
  elements.feelsLike.textContent = `Feels like ${formatTemperature(data.feelsLike)}`;
  elements.wind.textContent = `${data.windSpeed} km/h`;
  elements.humidity.textContent = `${data.humidity}%`;
  elements.uv.textContent = data.uvIndex;
}

function renderForecast(days) {
  elements.forecast.innerHTML = days.map((day, index) => `
    <article class="forecast-card ${index === 0 ? "today" : ""}">
      <p class="day">${formatDay(day.date, index)}</p>
      <span class="forecast-icon" aria-hidden="true">${getWeatherEmoji(day.condition)}</span>
      <p class="forecast-condition">${day.label}</p>
      <p class="forecast-temp">${formatTemperature(day.high)} <span>${formatTemperature(day.low)}</span></p>
    </article>
  `).join("");
}

function renderDashboard() {
  renderCurrent(sampleWeather.current);
  renderForecast(sampleWeather.daily);
  elements.toggle.textContent = unit === "C" ? "Show °F" : "Show °C";
  elements.toggle.setAttribute("aria-label", `Switch to ${unit === "C" ? "Fahrenheit" : "Celsius"}`);
}

elements.toggle.addEventListener("click", () => {
  unit = unit === "C" ? "F" : "C";
  renderDashboard();
});

elements.form.addEventListener("submit", event => {
  event.preventDefault();
  const city = elements.searchInput.value.trim();

  if (!city) {
    elements.message.textContent = "Please enter a city name before searching.";
    elements.searchInput.focus();
    return;
  }

  sampleWeather.current.city = city;
  elements.message.textContent = `Showing sample weather for ${city}. Live city data will be added in Week 3.`;
  renderCurrent(sampleWeather.current);
});

renderDashboard();
