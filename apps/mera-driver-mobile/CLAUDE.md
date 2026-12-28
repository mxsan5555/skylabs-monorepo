# CLAUDE.md

Guidance for Claude Code when working in `apps/mera-driver-mobile`.

## Project

**mera-driver-mobile** is the Flutter app for mera-driver customers and drivers. It lives in the skylabs Nx monorepo next to the Angular web app (`apps/mera-driver`) and the Express API (`apps/mera-driver-api`). Staff use the Angular web portal only, so this app has no staff screens.

State today: static screens built from the Google Stitch exports in `docs/mera-driver/screens/design/` (app shell: customer and driver home, drawers, My bookings empty state; sign in and verify code with their error states) and a Material 3 showcase. Stitch exports are layout references only: take structure, copy, icons and spacing from them, never their colours. Debug builds open `/screens`, a gallery of every screen and state; it and `/showcase` are left out of release builds. Copy lives in `lib/core/app_strings.dart`, spacing and sizes in `lib/core/theme/app_tokens.dart`, sample data in `lib/core/demo_data.dart` until the API is wired. There is no state management yet.

Dart SDK `^3.12.0` (Flutter 3.44 or newer). Platform folders: android, ios, web, macos, linux, windows. The product targets Android and iOS. The other folders are unused scaffolding.

## Where the requirements are

Start at `docs/mera-driver/README.md` (feature specs, roles, pricing config, system design). Build a feature from its spec and make the same acceptance table in that spec pass on the API, the web and this app. If the behaviour changes, update the spec in the same commit.

## Commands

Run from the repo root through Nx, or run `flutter` directly in this folder.

```bash
npx nx run mera-driver-mobile:pub-get     # flutter pub get
npx nx run mera-driver-mobile:lint        # flutter analyze --no-pub
npx nx run mera-driver-mobile:test        # flutter test --no-pub
npx nx run mera-driver-mobile:format      # dart format lib test
npx nx run mera-driver-mobile:build       # flutter build appbundle
npx nx run mera-driver-mobile:build-apk   # flutter build apk

flutter run                               # run on a device or emulator (from this folder)
```

`lint` and `test` use `--no-pub`, so run `pub-get` first on a fresh checkout and whenever `pubspec.yaml` changes. On Windows, Flutter can fail with "Flutter failed to delete a directory ... ephemeral\Packages\.packages" when it re-runs pub over existing generated folders. If you see it, delete `ios/Flutter/ephemeral` and `macos/Flutter/ephemeral` (generated, git-ignored) and run again.

## Architecture

```
lib/
  main.dart              app entry point, MaterialApp root
  core/                  theme, router, constants
  features/<feature>/    screens/, widgets/ (feature-local), providers/ (Riverpod)
  shared/                reusable widgets and utilities (to be created)
```

- Routing: `go_router`, configured in `lib/core/router.dart`.
- State management: Riverpod (`flutter_riverpod`). It is not installed yet. Add it with `flutter pub add flutter_riverpod` before writing providers.
- API: a Dart client in `lib/data/api/` generated from `packages/api-contract/mera-driver/openapi.json` (swagger_parser, Dio, Retrofit, json_serializable). Never edit it by hand and never write request code per endpoint. Add a path to `include_paths` in `swagger_parser.yaml`, then run `npx nx run mera-driver-mobile:generate-api`. After editing generated inputs or pubspec, run `pub-get` first.
- Reusable pieces go in `lib/shared/widgets`, not as private classes inside a screen file.
- No hard-coded user-facing strings, colours or spacing in screens. Colours come from the theme, spacing and shape from shared tokens.

## Design

- Material 3: `ThemeData(useMaterial3: true)`, a single seed colour `#1175BC`, shared with the web app. Colours come from `packages/design-tokens/mera-driver/` (`theme.json` + `extended-colors.json`). `lib/core/theme/app_color_schemes.dart` is generated from them (never edit it by hand); custom colours (success, warning) are `Theme.of(context).extension<AppExtendedColors>()!`. To change colours follow `packages/design-tokens/README.md`. `lib/core/theme/app_theme.dart` builds the `ThemeData` from the generated schemes. Typography, shape, spacing and component themes are not tokenised yet.
- Look and feel match the web app. Text may differ.
- Responsive by M3 window size class (`lib/core/layout/window_size.dart`, the only place breakpoints and page margins live): compact (phone) uses the Stitch pill bottom bar and modal drawer, medium (tablet) a navigation rail, expanded and wider (desktop) a permanent drawer. Single-column flows wrap in `ContentWidth`, which takes a share of the width per class. Never put a pixel width or breakpoint in a screen.
- The `/showcase` route lists the M3 components in use. Keep it out of production builds.

## Flutter and Dart conventions

- Prefer `const` constructors.
- Dart 3.x static access shorthand is enabled (`.fromSeed(...)` when the type is inferred). This is intentional.
- `analysis_options.yaml` extends `package:flutter_lints/flutter.yaml`. Keep `flutter analyze` clean before committing.
- Tests: widget tests in `test/`. Add a test for each screen's acceptance criteria from its spec.
