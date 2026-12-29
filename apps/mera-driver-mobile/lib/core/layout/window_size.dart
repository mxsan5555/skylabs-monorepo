import 'package:flutter/widgets.dart';

/// Material 3 window size classes
/// (https://m3.material.io/foundations/layout/applying-layout/window-size-classes).
/// The only place the app knows about breakpoints; screens ask for the class
/// and adapt, they never hold widths of their own.
enum WindowSize {
  /// Phones in portrait.
  compact(minWidth: 0, margin: 16, contentSpan: 1),

  /// Tablets in portrait, foldables, phones in landscape.
  medium(minWidth: 600, margin: 24, contentSpan: 3 / 4),

  /// Tablets in landscape, small desktop windows.
  expanded(minWidth: 840, margin: 24, contentSpan: 1 / 2),

  /// Desktop.
  large(minWidth: 1200, margin: 24, contentSpan: 1 / 3),

  /// Wide desktop.
  extraLarge(minWidth: 1600, margin: 24, contentSpan: 1 / 3);

  const WindowSize({
    required this.minWidth,
    required this.margin,
    required this.contentSpan,
  });

  /// Window width (dp) where this class starts.
  final double minWidth;

  /// Left and right page margin.
  final double margin;

  /// Share of the available width a single-column flow (form, empty state)
  /// takes: all of it on phones, a centred column on wider windows.
  final double contentSpan;

  static WindowSize fromWidth(double width) =>
      values.lastWhere((size) => width >= size.minWidth);

  static WindowSize of(BuildContext context) =>
      fromWidth(MediaQuery.sizeOf(context).width);

  bool get isCompact => this == compact;
  bool get isMedium => this == medium;

  /// Expanded and wider: room for a permanent navigation drawer.
  bool get hasPermanentNavigation => index >= expanded.index;
}
