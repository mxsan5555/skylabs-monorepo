import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/demo_data.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/spaced_column.dart';

/// One finished job: times, route, timeline, earnings, rating
/// (Stitch: driver, frame 4).
class JobDetailScreen extends StatelessWidget {
  const JobDetailScreen({super.key, this.showBackToHome = true});

  /// Shown right after "End trip".
  final bool showBackToHome;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    const name = DemoData.customerFirstName;
    const timeline = [
      AppStrings.jobAccepted,
      AppStrings.arrivedAtPickup,
      AppStrings.tripStarted,
      AppStrings.reachedDrop,
      AppStrings.tripCompleted,
    ];
    const earned = DemoData.jobFare - DemoData.jobPenalty;

    Widget moneyRow(
      String label,
      String amount, {
      Color? color,
      bool bold = false,
    }) {
      final style = bold
          ? theme.textTheme.titleMedium
          : theme.textTheme.bodyMedium;
      return Row(
        children: [
          Expanded(
            child: Text(
              label,
              style: style?.copyWith(color: colors.onPrimaryContainer),
            ),
          ),
          Text(
            amount,
            style: (bold ? theme.textTheme.titleLarge : style)?.copyWith(
              color: color ?? colors.onPrimaryContainer,
            ),
          ),
        ],
      );
    }

    return FlowScaffold(
      title: AppStrings.jobId(DemoData.jobId),
      actions: [
        PopupMenuButton<String>(
          tooltip: AppStrings.moreOptions,
          onSelected: (route) => context.push(route),
          itemBuilder: (context) => const [
            PopupMenuItem(
              value: AppRoutes.driverSupport,
              child: Text(AppStrings.getHelp),
            ),
          ],
        ),
      ],
      body: SpacedColumn(
        children: [
          ToneCard(
            color: colors.surfaceContainer,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                StatusChip(
                  label: AppStrings.completed,
                  background: colors.primaryContainer,
                  foreground: colors.onPrimaryContainer,
                ),
                const SizedBox(height: AppSpacing.groupInner),
                Text(DemoData.jobWindow, style: theme.textTheme.bodyLarge),
              ],
            ),
          ),
          PersonTile(
            name: name,
            phone: DemoData.customerMaskedPhone,
            callTooltip: AppStrings.callPerson(name),
            onCall: () {},
          ),
          const CardList(
            children: [
              ListTile(
                leading: Icon(Icons.trip_origin),
                title: Text(DemoData.jobPickup),
              ),
              ListTile(
                leading: Icon(Icons.location_on_outlined),
                title: Text(DemoData.jobDrop),
              ),
              ListTile(
                leading: Icon(Icons.schedule),
                title: Text(DemoData.jobDistance),
              ),
            ],
          ),
          CardList(
            children: [
              for (var i = 0; i < timeline.length; i++)
                ListTile(
                  leading: const StepStatusIcon(done: true),
                  title: Text(timeline[i]),
                  trailing: Text(
                    DemoData.jobTimeline[i],
                    style: theme.textTheme.labelMedium?.copyWith(
                      color: colors.onSurfaceVariant,
                    ),
                  ),
                ),
            ],
          ),
          ToneCard(
            color: colors.primaryContainer,
            child: Column(
              children: [
                moneyRow(
                  AppStrings.tripFare,
                  AppStrings.rupees(DemoData.jobFare),
                ),
                const SizedBox(height: AppSpacing.groupInner),
                moneyRow(
                  AppStrings.penalty,
                  AppStrings.minusRupees(DemoData.jobPenalty),
                  color: colors.error,
                ),
                Divider(color: colors.outlineVariant),
                moneyRow(
                  AppStrings.youEarned,
                  AppStrings.rupees(earned),
                  color: colors.primary,
                  bold: true,
                ),
              ],
            ),
          ),
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(AppStrings.ratedYou(name, DemoData.jobRating)),
            trailing: StarRating(
              count: DemoData.jobRating,
              semanticLabel: AppStrings.starsOutOf(DemoData.jobRating, 5),
            ),
          ),
        ],
      ),
      footer: showBackToHome
          ? FilledButton(
              onPressed: () => context.go(AppRoutes.driverHome),
              child: const Text(AppStrings.backToHome),
            )
          : null,
    );
  }
}
