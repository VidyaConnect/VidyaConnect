# VidyaConnect Mobile Frontend

This folder contains the React Native mobile frontend for VidyaConnect using Expo Router.

## Setup

1. Install dependencies:

   ```bash
   cd mobile-front-end
   npm install
   ```

2. Start the Expo development server:

   ```bash
   npm run start
   ```

The mobile app uses `EXPO_PUBLIC_API_BASE_URL` for API requests, falling back to
`expo.extra.apiBaseUrl` in `app.json`. It derives the communication API URL from
that host and uses port `3009`. If the communication service is hosted elsewhere,
set `EXPO_PUBLIC_COMMUNICATION_API_BASE_URL` to its `/api/communication` URL.

For Android emulators, set `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:3000`.
For a physical device, use the computer's LAN IP instead of `localhost` (for
example, `http://192.168.1.20:3000`) and keep both devices on the same network.
Restart Expo after changing the URL.

## Project structure

- `src/app` - Expo Router pages and route layout
- `src/components` - reusable UI components
- `src/constants` - shared theme and route constants
- `src/context` - application context and auth state
- `src/features` - domain-specific feature modules
- `src/services` - HTTP client and backend service helpers
- `src/types` - shared TypeScript models
- `src/utils` - utility helpers

## Next steps

The mobile frontend is scaffolded for attendance, role-aware navigation, and backend integration. Next, implement attendance APIs, upload flows, and push notifications.
