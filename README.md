# WeatherNow — Read the sky

WeatherNow is a responsive weather app built with HTML, CSS and vanilla JavaScript.

**Live app:** https://weathernow-djj.pages.dev

## Features

- Search for cities worldwide with live location suggestions.
- Current weather conditions and feels-like temperature.
- 24-hour hourly forecast and seven-day outlook.
- Humidity, wind, UV index, visibility, sunrise, sunset and rain probability.
- Switch between Celsius and Fahrenheit; the selected unit is remembered.
- Save multiple cities with their names and coordinates in browser localStorage.
- Open a saved city directly from its city chip and remove it with its own remove button.
- Prevent duplicate saved cities.
- Remember the last searched city and show its cached forecast while refreshing live data.
- Light and dark themes.
- Keyboard-accessible city suggestions and visible keyboard focus styles.
- Built-in rule-based weather guide based on forecast data.
- Local-time display for saved cities.
- PWA manifest and offline shell caching.

## Screenshot

![WeatherNow mobile screenshot](./Screenshot_20261214_080502_Samsung%20Browser.jpg)

## Weather data

WeatherNow uses the free Open-Meteo Geocoding and Forecast APIs. No API key is required for the public service.

- Geocoding: https://geocoding-api.open-meteo.com/
- Forecast documentation: https://open-meteo.com/en/docs

The built-in weather guide uses deterministic rules based on forecast values. It is practical guidance, not an emergency alert service.

## Run locally

Open `index.html` in a browser with an internet connection. For service-worker/PWA testing, serve the folder from localhost or HTTPS.

## Privacy

Saved places, recent searches, theme, temperature unit and the last successful forecast are stored in this browser's localStorage. They are not synced to a WeatherNow account or sent to WeatherNow servers.

## Stack

HTML5 · CSS3 · Vanilla JavaScript · Fetch API · Open-Meteo · Web App Manifest · Service Worker
