import 'package:flutter/material.dart';

import '../../core/layout/window_size.dart';

/// Centres [child] and sizes it to the size class of the width it is given
/// (not the whole window, so it also fits beside a rail or drawer): full
/// width on phones, a fluid centred column on tablets and desktop.
class ContentWidth extends StatelessWidget {
  const ContentWidth({super.key, required this.child, this.fullWidth = false});

  final Widget child;

  /// Lists and grids use the whole width (they add columns instead).
  final bool fullWidth;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) => Align(
        alignment: Alignment.topCenter,
        // Take the child's height, so it also works in loosely sized slots
        // such as Scaffold.bottomNavigationBar.
        heightFactor: 1,
        child: FractionallySizedBox(
          widthFactor: fullWidth
              ? 1
              : WindowSize.fromWidth(constraints.maxWidth).contentSpan,
          child: child,
        ),
      ),
    );
  }
}
