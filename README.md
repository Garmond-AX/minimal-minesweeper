# Minimal Minesweeper

*Classic gameplay. Minimal design.*

A desktop-first Minesweeper game with a clean, monochromatic interface, light and dark themes, retro audio, and offline support. Built with vanilla HTML, CSS, and JavaScript, it runs in the browser or as an installable Progressive Web App (PWA).

## Play online

[Play Minimal Minesweeper](https://garmond-ax.github.io/minimal-minesweeper/)

## Screenshots

| Dark Mode | Light Mode |
| :---: | :---: |
| <img src="screenshots/dark-mode.png" width="400" alt="Dark Mode"> | <img src="screenshots/light-mode.png" width="400" alt="Light Mode"> |

## Features

- Classic Minesweeper rules with a guaranteed safe first reveal.
- Automatic reveal of connected empty squares and their numbered boundaries.
- Three standard difficulty levels and configurable custom boards.
- Light and dark themes with persistent preferences.
- English and Spanish interface, switchable during a game.
- Live mine counter, timer, and win/loss feedback.
- Automatic saving of the current board and progress.
- Per-difficulty statistics: completed games, win percentage, and best winning time.
- Synthesized sound effects and procedural retro background music with independent toggles and a music volume slider.
- Installable PWA with offline support.
- No framework, package manager, external runtime dependencies, or build step.

## Latest update — v1.0.1

- Visual press feedback on covered cells.
- Subtle feedback when clicking revealed cells.
- Brief blocked feedback when clicking flagged cells, with reduced-motion support.
- Improved cancellation when releasing the mouse outside the board.

This quality-of-life update preserves the original gameplay and existing saved data. Special thanks to Fika Apps for the helpful feedback!

## Getting started

### Play in a browser

Download or clone the project and open `index.html` in a modern desktop browser to play directly. For reliable offline support and installation, use the local server described below instead of the `file://` URL.

### Run locally

Requirements: Python 3 and a modern desktop browser.

From the project directory, run:

```bash
python3 serve.py
```

The server opens the default browser at [http://localhost:8765/](http://localhost:8765/). It listens on the local loopback interface only.

To open the page manually or select a different port:

```bash
python3 serve.py --no-browser
python3 serve.py 8080 --no-browser
```

On Windows, use `py -3 serve.py` if `python3` is unavailable.

Press `Ctrl+C` in the terminal to stop the server.

### Install as a desktop app

1. Start the local server.
2. Open `http://localhost:8765/` in a desktop browser that supports PWA installation, such as Chromium.
3. Select the install icon in the address bar or the browser's install-app menu.
4. Confirm the installation.
5. Launch Minimal Minesweeper from your operating system's application launcher.

After the service worker has successfully cached the game, you can stop the local server and reopen the installed app offline. Installation options and launcher integration depend on the browser and operating system.

## How to play

Reveal all squares that do not contain a mine. Each number indicates how many mines are adjacent to that square, including diagonals. Use flags to mark suspected mines.

- The first revealed square is always safe; mines are placed after that reveal.
- Empty squares reveal their connected empty region and surrounding numbered squares.
- Revealing a mine ends the game.
- Revealing every non-mine square wins the game and automatically flags all remaining mines.

### Controls

| Input | Action |
| --- | --- |
| Left click | Reveal a square |
| Right click | Place or remove a flag |
| N or F2 | Start a new game |
| Face button | Restart the current difficulty |
| Sound | Toggle game sound effects |
| Music | Toggle background music |
| Volume slider | Adjust background music volume |

## Difficulty levels

| Level | Columns × rows | Mines |
| --- | ---: | ---: |
| Beginner | 9 × 9 | 10 |
| Intermediate | 16 × 16 | 40 |
| Expert | 30 × 16 | 99 |
| Custom | 8–40 × 8–24 | 1 to total squares minus one |

Select **Custom** and enter three integers in the format `columns,rows,mines`, for example `20,12,40`. Values are constrained to the supported ranges. Custom games are excluded from standard difficulty statistics.

The timer starts on the first reveal. Final times are displayed in rounded seconds, while records are compared using the underlying millisecond values.

## Themes and audio

Choose **Dark** or **Light** to change the interface. Use the language button to switch between English and Spanish without restarting the current game.

Sound effects provide feedback for safe reveals, mine explosions, and victories. Background music and effects are synthesized using the Web Audio API; the bundled game requires no audio files. A first click or key press may be necessary before audio starts, due to browser autoplay restrictions.

## Saved data and privacy

Game progress, settings, and records are stored in the browser's local storage. There is no account, remote leaderboard, or database.

Data is specific to the browser profile and site origin. A local installation, a direct file URL, and a hosted copy of the game may have separate saves. Changing the local server port also changes the origin. Clearing site data can remove both saves and cached files.

The **Records** dialog allows resetting statistics for the standard difficulties.

## Technical overview

| Technology | Purpose |
| --- | --- |
| HTML | Game interface and controls |
| CSS | Board styling, layout, and theme variables |
| Vanilla JavaScript | Game state, board generation, rendering, localization, and statistics |
| Web Audio API | Sound effects and background music |
| Local Storage | Saving progress and preferences |
| Web App Manifest | PWA identity, launch configuration, and icons |
| Service Worker / Cache Storage | Caching game assets for offline use |
| Python standard library | Optional local development server |

The board is generated by randomly selecting mine locations from eligible cells, excluding the first reveal. Neighbor counts are calculated from the resulting mine map. Connected empty regions are opened using an iterative flood-fill traversal.

The service worker caches local assets during installation and serves the cached game when the server is unavailable. It removes older game cache versions when activated while retaining unrelated cache entries.

## Project structure

```text
minimal-minesweeper/
├── index.html             # Game interface
├── style.css              # Layout and light/dark themes
├── app.js                 # Game logic, audio, localization, and storage
├── manifest.webmanifest   # PWA configuration
├── sw.js                  # Service worker and offline caching
├── serve.py               # Optional local HTTP server
├── icons/
│   ├── icon-192.png
│   ├── icon-512.png
│   └── icon-maskable-512.png
└── README.md
```

## Development and updates

No compilation or installation step is required. Edit the HTML, CSS, or JavaScript files, then reload the game.

When modifying cached assets, increment the cache version `V` in `sw.js` so the installed app can receive the update. Keep the existing local storage key if you want to maintain compatibility with previously saved games.

If a browser continues showing an older version, confirm that the local server is serving the updated files, then perform a hard refresh. Avoid clearing all site data unless you intend to remove saved progress and preferences.

## Hosting

The game uses relative asset paths and can be hosted on a static HTTPS host, such as GitHub Pages. The Python server is optional and intended for local use only.

For browser-based game platforms that accept HTML5 ZIP files, package the playable files so that `index.html` is at the archive root. PWA installation and offline functionality may differ when the game is embedded in an iframe.

## Compatibility

Minimal Minesweeper is designed primarily for desktop computers with a mouse and keyboard. It can run as a web page in modern desktop browsers. PWA installation requires an appropriate browser and a secure context (HTTPS or localhost). Mobile layout and touch interaction are not a supported target.

The browser-based game and offline Chromium installation have been tested on CachyOS Linux.

## License

Minimal Minesweeper is distributed under a proprietary software license.

See [LICENSE.txt](LICENSE.txt) for the full license terms.

Copyright © 2026 Garmond-AX.

## Credits

Project by [Garmond-AX](https://github.com/Garmond-AX).
