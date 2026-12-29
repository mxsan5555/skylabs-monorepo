# design-tokens

One colour source per product, generated into every platform, so web and mobile look the same.

```
packages/design-tokens/
  src/generate.mjs           the generator (no dependencies)
  mera-driver/
    theme.json               source of truth: Material Theme Builder export (seed #1175BC)
    extended-colors.json     custom colours (success, warning) for all 6 schemes, written by --import
    tokens.config.json       where each platform's file is written
```

## Outputs for mera-driver

| Platform | File | Used by |
|---|---|---|
| Web (CSS variables, 6 schemes) | `apps/mera-driver/src/assets/theme/css/*.css` | Angular app, through `applyTheme()` |
| Flutter (`AppColorSchemes`, `AppExtendedColors`) | `apps/mera-driver-mobile/lib/core/theme/app_color_schemes.dart` | `AppTheme` in the Flutter app |

The output files are committed and marked as generated. Never edit them by hand.

## Use the colours

| Role | Web (Angular) | Flutter |
|---|---|---|
| Standard M3 roles | `var(--md-sys-color-primary)` | `Theme.of(context).colorScheme.primary` |
| Custom colours | `var(--md-sys-color-success)`, `--md-sys-color-on-success`, `--md-sys-color-success-container`, `--md-sys-color-on-success-container` (same for `warning`) | `Theme.of(context).extension<AppExtendedColors>()!.success`, `.onSuccess`, `.successContainer`, `.onSuccessContainer` (same for `warning`) |

Never put a hex value in a screen.

## Change the colours

1. In Material Theme Builder, change the seed or colours, or add a custom colour.
2. Export **Material Theme (JSON)** and **Web (CSS)** into one folder. The CSS is needed because the Builder writes custom colours and their contrast variants only there; its JSON keeps just their seed. The Flutter export is not needed: its contrast variants of custom colours repeat the standard values. The Builder's font choice is ignored; both apps use Roboto (see "Not here yet").
3. `node packages/design-tokens/src/generate.mjs --import=<export folder> mera-driver`
   This writes `theme.json` and `extended-colors.json`, then the web CSS and the Flutter file.
4. Delete the export folder and commit the sources and the generated files together.

`npx nx run design-tokens:check` fails when a generated file does not match its sources. Run it in CI.

## Add a product (for example myspadeal)

1. Create `packages/design-tokens/myspadeal/` with a `tokens.config.json` (copy the mera-driver one and change the output paths). Leave out an output key to skip that platform.
2. Run the import from step 3 above with `myspadeal`.

## Not here yet

Typography, shape and spacing tokens, and component themes (buttons, inputs, cards, navigation). They are added when the first feature screens need them, on both platforms at once.
