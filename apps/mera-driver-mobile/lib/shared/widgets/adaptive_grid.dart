import 'package:flutter/material.dart';

import '../../core/layout/window_size.dart';
import '../../core/theme/app_tokens.dart';

/// Equal-width cards in rows that grow with their content. Column count
/// follows the size class of the width it is given: 1 on phones, 2 on
/// tablets, 3 wider ([compactColumns] overrides the phone count).
class AdaptiveGrid extends StatelessWidget {
  const AdaptiveGrid({
    super.key,
    required this.children,
    this.compactColumns = 1,
  });

  final List<Widget> children;
  final int compactColumns;

  int _columns(WindowSize size) => switch (size) {
    WindowSize.compact => compactColumns,
    WindowSize.medium => compactColumns + 1,
    _ => compactColumns + 2,
  };

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final columns = _columns(WindowSize.fromWidth(constraints.maxWidth));
        final rows = <Widget>[];
        for (var start = 0; start < children.length; start += columns) {
          final cells = children.skip(start).take(columns).toList();
          rows.add(
            IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  for (var i = 0; i < columns; i++) ...[
                    if (i > 0) const SizedBox(width: AppSpacing.groupInner + 4),
                    Expanded(
                      child: i < cells.length
                          ? cells[i]
                          : const SizedBox.shrink(),
                    ),
                  ],
                ],
              ),
            ),
          );
        }
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            for (var i = 0; i < rows.length; i++) ...[
              if (i > 0) const SizedBox(height: AppSpacing.groupInner + 4),
              rows[i],
            ],
          ],
        );
      },
    );
  }
}
