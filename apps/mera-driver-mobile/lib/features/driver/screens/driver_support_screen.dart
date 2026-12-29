import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/layout/window_size.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/spaced_column.dart';

/// Driver help: search, topics, last-trip help, common questions
/// (Stitch: driver, frame 8).
class DriverSupportScreen extends StatelessWidget {
  const DriverSupportScreen({super.key});

  static const _topics = [
    (Icons.badge_outlined, AppStrings.topicKyc),
    (Icons.currency_rupee, AppStrings.topicEarnings),
    (Icons.directions_car_outlined, AppStrings.topicTrips),
    (Icons.shield_outlined, AppStrings.topicSafety),
  ];

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    // 2 by 2 on phones, one row of 4 where there is room.
    final columns = WindowSize.of(context).isCompact ? 2 : _topics.length;

    return FlowScaffold(
      title: AppStrings.support,
      body: SpacedColumn(
        children: [
          SearchAnchor.bar(
            barHintText: AppStrings.searchHelp,
            suggestionsBuilder: (context, controller) {
              final query = controller.text.toLowerCase();
              return [
                for (final (question, _) in AppStrings.faqs)
                  if (question.toLowerCase().contains(query))
                    ListTile(
                      title: Text(question),
                      onTap: () => controller.closeView(question),
                    ),
              ];
            },
          ),
          // Rows of equal-width cards that grow with their text.
          SpacedColumn(
            gap: AppSpacing.groupInner + 4,
            children: [
              for (var row = 0; row < _topics.length; row += columns)
                IntrinsicHeight(
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      for (final (i, (icon, label))
                          in _topics.skip(row).take(columns).indexed) ...[
                        if (i > 0)
                          const SizedBox(width: AppSpacing.groupInner + 4),
                        Expanded(
                          child: _TopicCard(icon: icon, label: label),
                        ),
                      ],
                    ],
                  ),
                ),
            ],
          ),
          ToneCard(
            color: colors.surfaceContainer,
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    AppStrings.lastTripProblem,
                    style: theme.textTheme.bodyLarge,
                  ),
                ),
                const SizedBox(width: AppSpacing.groupInner),
                FilledButton.tonal(
                  onPressed: () => context.push(AppRoutes.jobDetail),
                  child: const Text(AppStrings.getHelp),
                ),
              ],
            ),
          ),
          CardList(
            title: AppStrings.commonQuestions,
            children: [
              for (final (question, answer) in AppStrings.faqs)
                ExpansionTile(
                  title: Text(question),
                  shape: const Border(),
                  childrenPadding: const EdgeInsets.fromLTRB(
                    AppSpacing.groupGap,
                    0,
                    AppSpacing.groupGap,
                    AppSpacing.groupGap,
                  ),
                  expandedAlignment: Alignment.centerLeft,
                  children: [
                    Text(
                      answer,
                      style: theme.textTheme.bodyMedium?.copyWith(
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
            ],
          ),
        ],
      ),
      footer: FilledButton(
        onPressed: () {},
        child: const Text(AppStrings.messageSupport),
      ),
    );
  }
}

class _TopicCard extends StatelessWidget {
  const _TopicCard({required this.icon, required this.label});

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    return Card.filled(
      margin: EdgeInsets.zero,
      color: colors.secondaryContainer,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        // Topic pages are a later Stitch export.
        onTap: () {},
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.groupGap),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(icon, color: colors.onSecondaryContainer),
              const SizedBox(height: AppSpacing.groupInner + 4),
              Text(
                label,
                style: theme.textTheme.titleSmall?.copyWith(
                  color: colors.onSecondaryContainer,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
