import 'package:flutter/material.dart';

import '../../core/theme/app_tokens.dart';

/// Read-only one-time code, one outlined card per digit (the customer shows
/// it to the driver). Read out as the whole code.
class PickupCode extends StatelessWidget {
  const PickupCode({super.key, required this.code, required this.label});

  final String code;
  final String label;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Semantics(
      label: '$label ${code.split('').join(' ')}',
      excludeSemantics: true,
      child: Row(
        children: [
          for (final (i, digit) in code.split('').indexed) ...[
            if (i > 0) const SizedBox(width: AppSpacing.groupInner),
            Expanded(
              child: Card.outlined(
                margin: EdgeInsets.zero,
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    vertical: AppSpacing.groupGap,
                  ),
                  child: Text(
                    digit,
                    textAlign: TextAlign.center,
                    style: theme.textTheme.headlineMedium?.copyWith(
                      color: theme.colorScheme.primary,
                    ),
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
