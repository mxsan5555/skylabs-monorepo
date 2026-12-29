import 'package:flutter/material.dart';

import '../../core/theme/app_tokens.dart';

/// Stand-in for the live map until a map engine is wired: a surface with a
/// pin, coloured from the theme so it works in light and dark.
class MapPlaceholder extends StatelessWidget {
  const MapPlaceholder({super.key, required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Semantics(
      image: true,
      label: label,
      child: ColoredBox(
        color: colors.surfaceContainerHighest,
        child: Center(
          child: Icon(
            Icons.location_on,
            size: AppSizes.emptyStateIcon,
            color: colors.primary,
          ),
        ),
      ),
    );
  }
}
