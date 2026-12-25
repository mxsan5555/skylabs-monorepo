import 'package:flutter/material.dart';

import '../../core/app_strings.dart';
import '../../core/theme/app_tokens.dart';
import 'info_widgets.dart';

/// Fare lines, a divider and the total in `primary`, with an optional note.
class FareBreakdown extends StatelessWidget {
  const FareBreakdown({super.key, required this.lines, this.title, this.note});

  final List<(String, int)> lines;
  final String? title;
  final String? note;

  int get total => lines.fold(0, (sum, line) => sum + line.$2);

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;

    Widget row(String label, String amount, {bool strong = false}) => Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Expanded(
            child: Text(
              label,
              style: strong
                  ? theme.textTheme.titleMedium
                  : theme.textTheme.bodyMedium?.copyWith(
                      color: colors.onSurfaceVariant,
                    ),
            ),
          ),
          Text(
            amount,
            style: strong
                ? theme.textTheme.titleLarge?.copyWith(color: colors.primary)
                : theme.textTheme.bodyMedium,
          ),
        ],
      ),
    );

    return ToneCard(
      color: colors.surfaceContainer,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (title != null) ...[
            Semantics(
              header: true,
              child: Text(title!, style: theme.textTheme.titleMedium),
            ),
            const SizedBox(height: AppSpacing.groupInner),
          ],
          for (final (label, amount) in lines)
            row(label, AppStrings.rupees(amount)),
          const Divider(),
          row(AppStrings.total, AppStrings.rupees(total), strong: true),
          if (note != null) ...[
            const SizedBox(height: AppSpacing.groupInner),
            Text(
              note!,
              style: theme.textTheme.bodySmall?.copyWith(
                color: colors.onSurfaceVariant,
              ),
            ),
          ],
        ],
      ),
    );
  }
}
