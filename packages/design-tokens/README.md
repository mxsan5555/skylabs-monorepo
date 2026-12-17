# design-tokens

One colour source per product, generated into every platform, so web and mobile look the same.

```
packages/design-tokens/
  src/generate.mjs           the generator (no dependencies)
  mera-driver/
    theme.json               source of truth: Material Theme Builder export (seed #1175BC)
    tokens.config.json       where each platform's file is written
```

## Outputs for mera-driver

| Platform | File | Used by |
|---|---|---|
| Web (CSS variables, 6 schemes) | `apps/mera-driver/src/assets/theme/css/*.css` | Angular app, through `applyTheme()` |
| Flutter (`AppColorSchemes`) | `apps/mera-driver-mobile/lib/core/theme/app_color_schemes.dart` | `AppTheme` in the Flutter app |

The output files are committed and marked as generated. Never edit them by hand.

## Change the colours

1. In Material Theme Builder, change the seed or colours and export JSON (Material Theme Builder, Export, Material Theme (JSON)).
2. Replace `mera-driver/theme.json` with the export.
3. `npx nx run design-tokens:generate`
4. Commit the JSON and the generated files together.

`npx nx run design-tokens:check` fails when a generated file does not match `theme.json`. Run it in CI.

## Add a product (for example myspadeal)

1. Create `packages/design-tokens/myspadeal/` with its `theme.json` and a `tokens.config.json` (copy the mera-driver one and change the output paths). Leave out an output key to skip that platform.
2. Run `npx nx run design-tokens:generate`.

## Not here yet

Typography, shape and spacing tokens, and component themes (buttons, inputs, cards, navigation). They are added when the first feature screens need them, on both platforms at once.
