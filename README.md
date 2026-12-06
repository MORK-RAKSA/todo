# Routine

Your time. Your money. Your life.

Routine is an iOS-first, offline personal organizer for tasks, water, focus, and finances. Today shows the next upcoming task and water progress. Planner holds the week and month calendars.

## Local development

Use Node 24.3 or newer within the Node 24 LTS line, pnpm 11.25.0, Xcode 26.4 or newer with an iPhone simulator, and CocoaPods.

```sh
pnpm install --frozen-lockfile
pnpm ios
```

If the shell selects Command Line Tools, run the iOS command with `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer`. After installing a compatible development build, `pnpm start` starts Metro.

## Checks

```sh
pnpm typecheck
pnpm lint
pnpm test --runInBand
pnpm exec expo export --platform ios
```

Local development builds use Metro. An installed release build bundles its JavaScript and assets for offline launch. Preferences and daily intentions are stored in the app’s SQLite database. A blank saved intention clears that day’s entry.

## iPhone Home Screen

Open [Routine on GitHub Pages](https://mork-raksa.github.io/todo/) in Safari. Tap **Share**, **Add to Home Screen**, turn on **Open as Web App** if shown, then tap **Add**. Open Routine from the Home Screen once while online to set up offline access.

The web app costs nothing to install and has no signing expiration. It stores data in the web app on your device. Data from the native iOS app stays in its own database. Background reminders are available in the native app. Clearing the web app’s site data deletes its local database.

Pushes to `main` deploy to GitHub Pages through GitHub Actions. To export a local build, run `pnpm build:web` and serve `dist/web` over HTTP on localhost.
