import 'package:flutter/material.dart';

/// M3 filled card on `surfaceContainer` holding rows (usually [ListTile]s)
/// split by dividers, with an optional heading row on top.
class CardList extends StatelessWidget {
  const CardList({super.key, required this.children, this.title});

  final String? title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Card.filled(
      margin: EdgeInsets.zero,
      color: theme.colorScheme.surfaceContainer,
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (title != null)
            ListTile(
              title: Semantics(
                header: true,
                child: Text(title!, style: theme.textTheme.titleMedium),
              ),
            ),
          for (var i = 0; i < children.length; i++) ...[
            if (i > 0 || title != null) const Divider(height: 1),
            children[i],
          ],
        ],
      ),
    );
  }
}

/// Leading status for a step row: filled check when done, empty circle
/// when not.
class StepStatusIcon extends StatelessWidget {
  const StepStatusIcon({super.key, required this.done});

  final bool done;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return done
        ? Icon(Icons.check_circle, color: colors.primary)
        : Icon(Icons.radio_button_unchecked, color: colors.outline);
  }
}
