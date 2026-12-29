/// Spacing, size and shape tokens shared by every screen. Page margins
/// and breakpoints live in `core/layout/window_size.dart`.
/// Values follow the Stitch reference sheets (layout only; colours come from
/// the generated colour schemes).
abstract final class AppSpacing {
  /// Gap between items inside one group (label and field, icon and text).
  static const double groupInner = 8;

  /// Gap between controls in one section.
  static const double groupGap = 16;

  /// Gap between sections of a screen.
  static const double sectionGap = 24;
}

abstract final class AppSizes {
  static const double touchTarget = 48;
  static const double navBarHeight = 56;
  static const double logo = 40;
  static const double emptyStateIcon = 48;
  static const double brandIcon = 18;
  static const double otpCellHeight = 56;
  static const double avatar = 40;
  static const double avatarLarge = 72;
  static const double chartHeight = 120;
  static const double ratingStar = 36;
}

abstract final class AppRadius {
  static const double card = 12;
}
