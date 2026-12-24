import 'package:flutter/material.dart';

import '../../core/theme/app_tokens.dart';

/// "Step 1 of 4: Details" over an M3 linear progress bar.
class StepProgress extends StatelessWidget {
  const StepProgress({
    super.key,
    required this.label,
    required this.step,
    required this.total,
  });

  final String label;
  final int step;
  final int total;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          label,
          style: theme.textTheme.labelLarge?.copyWith(
            color: theme.colorScheme.onSurfaceVariant,
          ),
        ),
        const SizedBox(height: AppSpacing.groupInner),
        LinearProgressIndicator(
          value: step / total,
          semanticsLabel: label,
          borderRadius: BorderRadius.circular(AppRadius.card),
        ),
      ],
    );
  }
}
