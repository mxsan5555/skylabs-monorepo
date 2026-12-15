import 'package:flutter/material.dart';

class MaterialTheme {
  final TextTheme textTheme;

  const MaterialTheme([this.textTheme = const TextTheme()]);

  static ColorScheme lightScheme() {
    return const ColorScheme(
      brightness: Brightness.light,
      primary: Color(0xff4e5b92),
      surfaceTint: Color(0xff4e5b92),
      onPrimary: Color(0xffffffff),
      primaryContainer: Color(0xffdde1ff),
      onPrimaryContainer: Color(0xff364479),
      secondary: Color(0xff6f5d0e),
      onSecondary: Color(0xffffffff),
      secondaryContainer: Color(0xfffbe187),
      onSecondaryContainer: Color(0xff544600),
      tertiary: Color(0xff8e4c32),
      onTertiary: Color(0xffffffff),
      tertiaryContainer: Color(0xffffdbce),
      onTertiaryContainer: Color(0xff71361d),
      error: Color(0xffba1a1a),
      onError: Color(0xffffffff),
      errorContainer: Color(0xffffdad6),
      onErrorContainer: Color(0xff93000a),
      surface: Color(0xfffbf8ff),
      onSurface: Color(0xff1a1b21),
      onSurfaceVariant: Color(0xff45464f),
      outline: Color(0xff767680),
      outlineVariant: Color(0xffc6c5d0),
      shadow: Color(0xff000000),
      scrim: Color(0xff000000),
      inverseSurface: Color(0xff2f3036),
      inversePrimary: Color(0xffb7c4ff),
      primaryFixed: Color(0xffdde1ff),
      onPrimaryFixed: Color(0xff05164b),
      primaryFixedDim: Color(0xffb7c4ff),
      onPrimaryFixedVariant: Color(0xff364479),
      secondaryFixed: Color(0xfffbe187),
      onSecondaryFixed: Color(0xff221b00),
      secondaryFixedDim: Color(0xffddc56e),
      onSecondaryFixedVariant: Color(0xff544600),
      tertiaryFixed: Color(0xffffdbce),
      onTertiaryFixed: Color(0xff370e00),
      tertiaryFixedDim: Color(0xffffb599),
      onTertiaryFixedVariant: Color(0xff71361d),
      surfaceDim: Color(0xffdbd9e0),
      surfaceBright: Color(0xfffbf8ff),
      surfaceContainerLowest: Color(0xffffffff),
      surfaceContainerLow: Color(0xfff4f2fa),
      surfaceContainer: Color(0xffefedf4),
      surfaceContainerHigh: Color(0xffe9e7ef),
      surfaceContainerHighest: Color(0xffe3e1e9),
    );
  }

  ThemeData light() => theme(lightScheme());

  static ColorScheme lightMediumContrastScheme() {
    return const ColorScheme(
      brightness: Brightness.light,
      primary: Color(0xff253367),
      surfaceTint: Color(0xff4e5b92),
      onPrimary: Color(0xffffffff),
      primaryContainer: Color(0xff5d6aa2),
      onPrimaryContainer: Color(0xffffffff),
      secondary: Color(0xff413500),
      onSecondary: Color(0xffffffff),
      secondaryContainer: Color(0xff7f6c1d),
      onSecondaryContainer: Color(0xffffffff),
      tertiary: Color(0xff5c260e),
      onTertiary: Color(0xffffffff),
      tertiaryContainer: Color(0xffa05b3f),
      onTertiaryContainer: Color(0xffffffff),
      error: Color(0xff740006),
      onError: Color(0xffffffff),
      errorContainer: Color(0xffcf2c27),
      onErrorContainer: Color(0xffffffff),
      surface: Color(0xfffbf8ff),
      onSurface: Color(0xff101116),
      onSurfaceVariant: Color(0xff35363e),
      outline: Color(0xff51525b),
      outlineVariant: Color(0xff6c6c76),
      shadow: Color(0xff000000),
      scrim: Color(0xff000000),
      inverseSurface: Color(0xff2f3036),
      inversePrimary: Color(0xffb7c4ff),
      primaryFixed: Color(0xff5d6aa2),
      onPrimaryFixed: Color(0xffffffff),
      primaryFixedDim: Color(0xff445288),
      onPrimaryFixedVariant: Color(0xffffffff),
      secondaryFixed: Color(0xff7f6c1d),
      onSecondaryFixed: Color(0xffffffff),
      secondaryFixedDim: Color(0xff655302),
      onSecondaryFixedVariant: Color(0xffffffff),
      tertiaryFixed: Color(0xffa05b3f),
      onTertiaryFixed: Color(0xffffffff),
      tertiaryFixedDim: Color(0xff834329),
      onTertiaryFixedVariant: Color(0xffffffff),
      surfaceDim: Color(0xffc7c6cd),
      surfaceBright: Color(0xfffbf8ff),
      surfaceContainerLowest: Color(0xffffffff),
      surfaceContainerLow: Color(0xfff4f2fa),
      surfaceContainer: Color(0xffe9e7ef),
      surfaceContainerHigh: Color(0xffdddce3),
      surfaceContainerHighest: Color(0xffd2d1d8),
    );
  }

  ThemeData lightMediumContrast() => theme(lightMediumContrastScheme());

  static ColorScheme lightHighContrastScheme() {
    return const ColorScheme(
      brightness: Brightness.light,
      primary: Color(0xff1a285c),
      surfaceTint: Color(0xff4e5b92),
      onPrimary: Color(0xffffffff),
      primaryContainer: Color(0xff39467b),
      onPrimaryContainer: Color(0xffffffff),
      secondary: Color(0xff352b00),
      onSecondary: Color(0xffffffff),
      secondaryContainer: Color(0xff574800),
      onSecondaryContainer: Color(0xffffffff),
      tertiary: Color(0xff4f1c05),
      onTertiary: Color(0xffffffff),
      tertiaryContainer: Color(0xff74381f),
      onTertiaryContainer: Color(0xffffffff),
      error: Color(0xff600004),
      onError: Color(0xffffffff),
      errorContainer: Color(0xff98000a),
      onErrorContainer: Color(0xffffffff),
      surface: Color(0xfffbf8ff),
      onSurface: Color(0xff000000),
      onSurfaceVariant: Color(0xff000000),
      outline: Color(0xff2a2c34),
      outlineVariant: Color(0xff484951),
      shadow: Color(0xff000000),
      scrim: Color(0xff000000),
      inverseSurface: Color(0xff2f3036),
      inversePrimary: Color(0xffb7c4ff),
      primaryFixed: Color(0xff39467b),
      onPrimaryFixed: Color(0xffffffff),
      primaryFixedDim: Color(0xff212f63),
      onPrimaryFixedVariant: Color(0xffffffff),
      secondaryFixed: Color(0xff574800),
      onSecondaryFixed: Color(0xffffffff),
      secondaryFixedDim: Color(0xff3d3200),
      onSecondaryFixedVariant: Color(0xffffffff),
      tertiaryFixed: Color(0xff74381f),
      onTertiaryFixed: Color(0xffffffff),
      tertiaryFixedDim: Color(0xff58220b),
      onTertiaryFixedVariant: Color(0xffffffff),
      surfaceDim: Color(0xffb9b8bf),
      surfaceBright: Color(0xfffbf8ff),
      surfaceContainerLowest: Color(0xffffffff),
      surfaceContainerLow: Color(0xfff2f0f7),
      surfaceContainer: Color(0xffe3e1e9),
      surfaceContainerHigh: Color(0xffd5d3db),
      surfaceContainerHighest: Color(0xffc7c6cd),
    );
  }

  ThemeData lightHighContrast() => theme(lightHighContrastScheme());

  static ColorScheme darkScheme() {
    return const ColorScheme(
      brightness: Brightness.dark,
      primary: Color(0xffb7c4ff),
      surfaceTint: Color(0xffb7c4ff),
      onPrimary: Color(0xff1f2d61),
      primaryContainer: Color(0xff364479),
      onPrimaryContainer: Color(0xffdde1ff),
      secondary: Color(0xffddc56e),
      onSecondary: Color(0xff3a3000),
      secondaryContainer: Color(0xff544600),
      onSecondaryContainer: Color(0xfffbe187),
      tertiary: Color(0xffffb599),
      onTertiary: Color(0xff552009),
      tertiaryContainer: Color(0xff71361d),
      onTertiaryContainer: Color(0xffffdbce),
      error: Color(0xffffb4ab),
      onError: Color(0xff690005),
      errorContainer: Color(0xff93000a),
      onErrorContainer: Color(0xffffdad6),
      surface: Color(0xff121318),
      onSurface: Color(0xffe3e1e9),
      onSurfaceVariant: Color(0xffc6c5d0),
      outline: Color(0xff90909a),
      outlineVariant: Color(0xff45464f),
      shadow: Color(0xff000000),
      scrim: Color(0xff000000),
      inverseSurface: Color(0xffe3e1e9),
      inversePrimary: Color(0xff4e5b92),
      primaryFixed: Color(0xffdde1ff),
      onPrimaryFixed: Color(0xff05164b),
      primaryFixedDim: Color(0xffb7c4ff),
      onPrimaryFixedVariant: Color(0xff364479),
      secondaryFixed: Color(0xfffbe187),
      onSecondaryFixed: Color(0xff221b00),
      secondaryFixedDim: Color(0xffddc56e),
      onSecondaryFixedVariant: Color(0xff544600),
      tertiaryFixed: Color(0xffffdbce),
      onTertiaryFixed: Color(0xff370e00),
      tertiaryFixedDim: Color(0xffffb599),
      onTertiaryFixedVariant: Color(0xff71361d),
      surfaceDim: Color(0xff121318),
      surfaceBright: Color(0xff38393f),
      surfaceContainerLowest: Color(0xff0d0e13),
      surfaceContainerLow: Color(0xff1a1b21),
      surfaceContainer: Color(0xff1f1f25),
      surfaceContainerHigh: Color(0xff292a2f),
      surfaceContainerHighest: Color(0xff34343a),
    );
  }

  ThemeData dark() => theme(darkScheme());

  static ColorScheme darkMediumContrastScheme() {
    return const ColorScheme(
      brightness: Brightness.dark,
      primary: Color(0xffd4dbff),
      surfaceTint: Color(0xffb7c4ff),
      onPrimary: Color(0xff122155),
      primaryContainer: Color(0xff818ec8),
      onPrimaryContainer: Color(0xff000000),
      secondary: Color(0xfff4db81),
      onSecondary: Color(0xff2e2500),
      secondaryContainer: Color(0xffa5903e),
      onSecondaryContainer: Color(0xff000000),
      tertiary: Color(0xffffd3c3),
      onTertiary: Color(0xff471602),
      tertiaryContainer: Color(0xffca7d5f),
      onTertiaryContainer: Color(0xff000000),
      error: Color(0xffffd2cc),
      onError: Color(0xff540003),
      errorContainer: Color(0xffff5449),
      onErrorContainer: Color(0xff000000),
      surface: Color(0xff121318),
      onSurface: Color(0xffffffff),
      onSurfaceVariant: Color(0xffdcdbe6),
      outline: Color(0xffb1b1bb),
      outlineVariant: Color(0xff8f8f99),
      shadow: Color(0xff000000),
      scrim: Color(0xff000000),
      inverseSurface: Color(0xffe3e1e9),
      inversePrimary: Color(0xff37457a),
      primaryFixed: Color(0xffdde1ff),
      onPrimaryFixed: Color(0xff000c3a),
      primaryFixedDim: Color(0xffb7c4ff),
      onPrimaryFixedVariant: Color(0xff253367),
      secondaryFixed: Color(0xfffbe187),
      onSecondaryFixed: Color(0xff161100),
      secondaryFixedDim: Color(0xffddc56e),
      onSecondaryFixedVariant: Color(0xff413500),
      tertiaryFixed: Color(0xffffdbce),
      onTertiaryFixed: Color(0xff260700),
      tertiaryFixedDim: Color(0xffffb599),
      onTertiaryFixedVariant: Color(0xff5c260e),
      surfaceDim: Color(0xff121318),
      surfaceBright: Color(0xff44444a),
      surfaceContainerLowest: Color(0xff06070c),
      surfaceContainerLow: Color(0xff1c1d23),
      surfaceContainer: Color(0xff27272d),
      surfaceContainerHigh: Color(0xff323238),
      surfaceContainerHighest: Color(0xff3d3d43),
    );
  }

  ThemeData darkMediumContrast() => theme(darkMediumContrastScheme());

  static ColorScheme darkHighContrastScheme() {
    return const ColorScheme(
      brightness: Brightness.dark,
      primary: Color(0xffeeefff),
      surfaceTint: Color(0xffb7c4ff),
      onPrimary: Color(0xff000000),
      primaryContainer: Color(0xffb2c0fd),
      onPrimaryContainer: Color(0xff00072c),
      secondary: Color(0xffffefbf),
      onSecondary: Color(0xff000000),
      secondaryContainer: Color(0xffd9c26a),
      onSecondaryContainer: Color(0xff0f0b00),
      tertiary: Color(0xffffece6),
      onTertiary: Color(0xff000000),
      tertiaryContainer: Color(0xffffb091),
      onTertiaryContainer: Color(0xff1c0400),
      error: Color(0xffffece9),
      onError: Color(0xff000000),
      errorContainer: Color(0xffffaea4),
      onErrorContainer: Color(0xff220001),
      surface: Color(0xff121318),
      onSurface: Color(0xffffffff),
      onSurfaceVariant: Color(0xffffffff),
      outline: Color(0xfff0effa),
      outlineVariant: Color(0xffc2c2cc),
      shadow: Color(0xff000000),
      scrim: Color(0xff000000),
      inverseSurface: Color(0xffe3e1e9),
      inversePrimary: Color(0xff37457a),
      primaryFixed: Color(0xffdde1ff),
      onPrimaryFixed: Color(0xff000000),
      primaryFixedDim: Color(0xffb7c4ff),
      onPrimaryFixedVariant: Color(0xff000c3a),
      secondaryFixed: Color(0xfffbe187),
      onSecondaryFixed: Color(0xff000000),
      secondaryFixedDim: Color(0xffddc56e),
      onSecondaryFixedVariant: Color(0xff161100),
      tertiaryFixed: Color(0xffffdbce),
      onTertiaryFixed: Color(0xff000000),
      tertiaryFixedDim: Color(0xffffb599),
      onTertiaryFixedVariant: Color(0xff260700),
      surfaceDim: Color(0xff121318),
      surfaceBright: Color(0xff4f5056),
      surfaceContainerLowest: Color(0xff000000),
      surfaceContainerLow: Color(0xff1f1f25),
      surfaceContainer: Color(0xff2f3036),
      surfaceContainerHigh: Color(0xff3b3b41),
      surfaceContainerHighest: Color(0xff46464c),
    );
  }

  ThemeData darkHighContrast() => theme(darkHighContrastScheme());

  ThemeData theme(ColorScheme colorScheme) => ThemeData(
    useMaterial3: true,
    brightness: colorScheme.brightness,
    colorScheme: colorScheme,
    textTheme: textTheme.apply(
      bodyColor: colorScheme.onSurface,
      displayColor: colorScheme.onSurface,
    ),
    scaffoldBackgroundColor: colorScheme.surface,
    canvasColor: colorScheme.surface,
  );

  List<ExtendedColor> get extendedColors => [];
}

class ExtendedColor {
  final Color seed, value;
  final ColorFamily light;
  final ColorFamily lightHighContrast;
  final ColorFamily lightMediumContrast;
  final ColorFamily dark;
  final ColorFamily darkHighContrast;
  final ColorFamily darkMediumContrast;

  const ExtendedColor({
    required this.seed,
    required this.value,
    required this.light,
    required this.lightHighContrast,
    required this.lightMediumContrast,
    required this.dark,
    required this.darkHighContrast,
    required this.darkMediumContrast,
  });
}

class ColorFamily {
  const ColorFamily({
    required this.color,
    required this.onColor,
    required this.colorContainer,
    required this.onColorContainer,
  });

  final Color color;
  final Color onColor;
  final Color colorContainer;
  final Color onColorContainer;
}
