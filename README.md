# WeatherNow — Live Weather Dashboard

WeatherNow is a responsive weather application built with HTML, CSS and vanilla JavaScript. It uses Open-Meteo for live weather and geocoding, and browser storage for personal preferences.

## Week 4 features

- Live city search and current weather.
- 24-hour hourly forecast with temperature and precipitation probability.
- Seven-day forecast with daily rain probability.
- Sunrise, sunset, UV index, visibility, wind direction and wind gusts.
- Celsius/Fahrenheit display toggle.
- Save and remove favourite cities; switch between saved locations.
- Recent searches stored locally in the browser.
- Dark and light themes, respecting the device preference on first visit.
- Built-in Smart Weather Assistant with rule-based advice based on actual forecast values.
- Loading, error and offline-last-forecast handling.
- Responsive layout and PWA install metadata/service worker.

## APIs and data

WeatherNow uses the free Open-Meteo Geocoding and Forecast APIs. No API key is required for the public service.

- Geocoding: https://geocoding-api.open-meteo.com/
- Forecast documentation: https://open-meteo.com/en/docs

The Smart Weather Assistant does not call a paid AI service. Its recommendations are deterministic rules based on returned weather fields. It is practical guidance, not an emergency alert service.

## Run locally

1. Clone the repository.
2. Open `index.html` in a browser with an internet connection.
3. For PWA/service-worker testing, serve the folder from localhost or HTTPS.

## Storage and privacy

Saved cities, recent searches, theme, unit and the last successful forecast are stored in the browser's localStorage. They are not synced to an account or sent to WeatherNow servers.

## Built with

HTML5 · CSS3 · Vanilla JavaScript · Fetch API · Open-Meteo · Web App Manifest · Service Worker
