<!-- Updated readme.md -->
# TeraBox Database

This project is a simple web-based viewer for a TeraBox storage database containing movies and TV series.

## Features
- Role-based login: Administrators access desktop view (`index.html`), users access mobile-optimized view (`mobile/index.html`).
- The application starts with `login.html`. After successful validation, it redirects to the appropriate page based on role.
- Pages are protected: Direct access without proper role redirects to login.
- Search functionality for movies and series.
- Storage usage visualization.
- Card-based display in mobile view for search results.
- Logout option in both views.

## Folder Structure
- `root/database/` - JSON files (movies_db.json, tv_series.json, storage.json, users.json).
- `root/posters/` - Poster images.
- `root/mobile/` - Mobile-specific files (index.html, script.js, styles.css).
- `root/` - Desktop files (index.html, Script.js, Styles.css), login.html, coming soon.jpg, readme.md.

## Setup
- Open `login.html` to start.
- Use sample credentials from `users.json`.

Note: This is client-side only; no server-side security.