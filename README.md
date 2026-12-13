# WeatherNow — Read the sky

WeatherNow is a responsive weather app built with HTML, CSS and vanilla JavaScript. This rebuild introduces a new visual direction while retaining the existing weather tools and Open-Meteo data integration.

## Features

- Live city search with location suggestions.
- Automatic local weather on first load (Lagos as the default fallback).
- Current conditions, feels-like temperature and weather details.
- 24-hour hourly forecast and seven-day outlook.
- Sunrise, sunset, rain probability, wind direction and gusts.
- Celsius/Fahrenheit toggle.
- Saved places and recent searches stored in the browser.
- Light and dark themes.
- Built-in rule-based weather guide using forecast data.
- Local-time display for saved cities.
- PWA manifest and offline shell caching.

## Data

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
