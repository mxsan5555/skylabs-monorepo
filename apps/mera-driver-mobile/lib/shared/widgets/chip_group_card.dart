import 'package:flutter/material.dart';

import '../../core/theme/app_tokens.dart';

/// Filled card with a title and a wrap of M3 filter chips (multi-select)
/// or choice chips ([single]).
/// [errorText] puts the card in its error state; [trailing] adds a chip
/// after the options (for example an "Add" assist chip).
class ChipGroupCard extends StatelessWidget {
  const ChipGroupCard({
    super.key,
    required this.title,
    required this.options,
    required this.selected,
    required this.onToggle,
    this.errorText,
    this.trailing,
    this.single = false,
  });

  final String title;
  final List<String> options;
  final Set<String> selected;
  final ValueChanged<String> onToggle;
  final String? errorText;
  final Widget? trailing;

  /// One choice only: M3 choice chips instead of filter chips.
  final bool single;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final hasError = errorText != null;

    return Card.filled(
      margin: EdgeInsets.zero,
      color: hasError ? colors.errorContainer : colors.surfaceContainer,
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.groupGap),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Semantics(
              header: true,
              child: Text(
                title,
                style: theme.textTheme.titleMedium?.copyWith(
                  color: hasError ? colors.onErrorContainer : colors.onSurface,
                ),
              ),
            ),
            const SizedBox(height: AppSpacing.groupInner),
            Wrap(
              spacing: AppSpacing.groupInner,
              runSpacing: AppSpacing.groupInner,
              children: [
                for (final option in options)
                  single
                      ? ChoiceChip(
                          label: Text(option),
                          selected: selected.contains(option),
                          onSelected: (_) => onToggle(option),
                        )
                      : FilterChip(
                          label: Text(option),
                          selected: selected.contains(option),
                          onSelected: (_) => onToggle(option),
                        ),
                ?trailing,
              ],
            ),
            if (hasError) ...[
              const SizedBox(height: AppSpacing.groupInner),
              Semantics(
                liveRegion: true,
                child: Text(
                  errorText!,
                  style: theme.textTheme.bodyMedium?.copyWith(
                    color: colors.onErrorContainer,
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
