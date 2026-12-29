import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:meradriver/core/theme/app_color_schemes.dart';
import 'package:meradriver/core/theme/app_theme.dart';

void main() {
  final themes = {
    'light': (AppTheme.light(), AppExtendedColors.light),
    'lightMediumContrast': (
      AppTheme.lightMediumContrast(),
      AppExtendedColors.lightMediumContrast,
    ),
    'lightHighContrast': (
      AppTheme.lightHighContrast(),
      AppExtendedColors.lightHighContrast,
    ),
    'dark': (AppTheme.dark(), AppExtendedColors.dark),
    'darkMediumContrast': (
      AppTheme.darkMediumContrast(),
      AppExtendedColors.darkMediumContrast,
    ),
    'darkHighContrast': (
      AppTheme.darkHighContrast(),
      AppExtendedColors.darkHighContrast,
    ),
  };

  for (final MapEntry(key: name, value: (theme, expected)) in themes.entries) {
    test('$name theme carries its custom colours', () {
      expect(theme.extension<AppExtendedColors>(), same(expected));
    });
  }

  test('lerp blends custom colours between themes', () {
    final mid = AppExtendedColors.light.lerp(AppExtendedColors.dark, 0.5);
    expect(
      mid.success,
      Color.lerp(
        AppExtendedColors.light.success,
        AppExtendedColors.dark.success,
        0.5,
      ),
    );
  });
}
