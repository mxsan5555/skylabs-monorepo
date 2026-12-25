import 'package:flutter/material.dart';

import '../../core/layout/window_size.dart';
import '../../core/theme/app_tokens.dart';
import 'map_placeholder.dart';

/// Live-trip layout: map plus a scrolling panel. Phones stack them half and
/// half with a rounded panel top; wider windows put them side by side.
class MapPanelLayout extends StatelessWidget {
  const MapPanelLayout({
    super.key,
    required this.mapLabel,
    required this.children,
  });

  final String mapLabel;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final compact = WindowSize.of(context).isCompact;
    final map = MapPlaceholder(label: mapLabel);
    final panel = _Panel(roundedTop: compact, children: children);
    return compact
        ? Column(
            children: [
              Expanded(child: map),
              Expanded(child: panel),
            ],
          )
        : Row(
            children: [
              Expanded(child: map),
              Expanded(child: panel),
            ],
          );
  }
}

class _Panel extends StatelessWidget {
  const _Panel({required this.roundedTop, required this.children});

  final bool roundedTop;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final margin = WindowSize.of(context).margin;
    return Card.filled(
      margin: EdgeInsets.zero,
      color: Theme.of(context).colorScheme.surfaceContainerLow,
      shape: roundedTop
          ? const RoundedRectangleBorder(
              borderRadius: BorderRadius.vertical(
                top: Radius.circular(AppRadius.card * 2),
              ),
            )
          : const RoundedRectangleBorder(),
      child: SafeArea(
        top: false,
        child: SingleChildScrollView(
          padding: EdgeInsets.fromLTRB(
            margin,
            AppSpacing.sectionGap,
            margin,
            AppSpacing.sectionGap,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: children,
          ),
        ),
      ),
    );
  }
}
