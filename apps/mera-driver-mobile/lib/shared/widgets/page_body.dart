import 'package:flutter/material.dart';

import '../../core/layout/window_size.dart';
import '../../core/theme/app_tokens.dart';
import 'content_width.dart';
import 'spaced_column.dart';

/// Scrolling page content inside the shell: fluid column with the size
/// class margins and an even gap between [children].
class PageBody extends StatelessWidget {
  const PageBody({super.key, required this.children, this.fullWidth = false});

  final List<Widget> children;

  /// See [ContentWidth.fullWidth].
  final bool fullWidth;

  @override
  Widget build(BuildContext context) {
    final margin = WindowSize.of(context).margin;
    return SingleChildScrollView(
      child: ContentWidth(
        fullWidth: fullWidth,
        child: Padding(
          padding: EdgeInsets.fromLTRB(
            margin,
            AppSpacing.groupInner,
            margin,
            AppSpacing.sectionGap,
          ),
          child: SpacedColumn(children: children),
        ),
      ),
    );
  }
}
