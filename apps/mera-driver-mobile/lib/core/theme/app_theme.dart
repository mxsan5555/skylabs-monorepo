import 'package:flutter/material.dart';

import 'app_color_schemes.dart';
import 'app_tokens.dart';

/// Builds the app's Material 3 themes from the generated colour schemes.
/// Colours come from packages/design-tokens/mera-driver, shared with the web app.
abstract final class AppTheme {
  static ThemeData light() => _build(AppColorSchemes.light);
  static ThemeData lightMediumContrast() =>
      _build(AppColorSchemes.lightMediumContrast);
  static ThemeData lightHighContrast() =>
      _build(AppColorSchemes.lightHighContrast);
  static ThemeData dark() => _build(AppColorSchemes.dark);
  static ThemeData darkMediumContrast() =>
      _build(AppColorSchemes.darkMediumContrast);
  static ThemeData darkHighContrast() =>
      _build(AppColorSchemes.darkHighContrast);

  static const _buttonMinSize = Size(64, AppSizes.touchTarget);

  static ThemeData _build(ColorScheme colorScheme) => ThemeData(
    useMaterial3: true,
    brightness: colorScheme.brightness,
    colorScheme: colorScheme,
    scaffoldBackgroundColor: colorScheme.surface,
    canvasColor: colorScheme.surface,
    appBarTheme: AppBarTheme(
      backgroundColor: colorScheme.surface,
      surfaceTintColor: Colors.transparent,
    ),
    filledButtonTheme: const FilledButtonThemeData(
      style: ButtonStyle(minimumSize: WidgetStatePropertyAll(_buttonMinSize)),
    ),
    outlinedButtonTheme: const OutlinedButtonThemeData(
      style: ButtonStyle(minimumSize: WidgetStatePropertyAll(_buttonMinSize)),
    ),
    textButtonTheme: const TextButtonThemeData(
      style: ButtonStyle(
        minimumSize: WidgetStatePropertyAll(
          Size(AppSizes.touchTarget, AppSizes.touchTarget),
        ),
      ),
    ),
    inputDecorationTheme: const InputDecorationTheme(
      border: OutlineInputBorder(),
    ),
  );
}
