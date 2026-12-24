import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/demo_data.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/page_body.dart';
import '../../../shared/widgets/shell/app_shell.dart';
import '../../../shared/widgets/shell/shell_top_bar.dart';
import '../../shell/shell_configs.dart';
import '../trip_summary.dart';

/// The driver's trips by status (Stitch: driver, frame 5).
class TripsScreen extends StatelessWidget {
  const TripsScreen({super.key, this.initialTab = 1});

  /// 0 Upcoming, 1 Completed, 2 Cancelled.
  final int initialTab;

  @override
  Widget build(BuildContext context) {
    const totals = DemoTrips.totals;
    final lists = [
      DemoTrips.upcoming,
      DemoTrips.completed,
      DemoTrips.cancelled,
    ];

    return AppShell(
      config: ShellConfigs.driver,
      currentRoute: AppRoutes.driverTrips,
      title: AppStrings.trips,
      actions: [
        ShellActionButton(
          icon: Icons.search,
          tooltip: AppStrings.searchTrips,
          onPressed: () {},
        ),
      ],
      body: DefaultTabController(
        length: lists.length,
        initialIndex: initialTab,
        child: Column(
          children: [
            TabBar(
              tabs: [
                Tab(text: AppStrings.upcomingCount(totals.upcoming)),
                Tab(text: AppStrings.completedCount(totals.completed)),
                Tab(text: AppStrings.cancelledCount(totals.cancelled)),
              ],
            ),
            Expanded(
              child: TabBarView(
                children: [
                  for (final trips in lists)
                    PageBody(
                      children: [
                        Semantics(
                          header: true,
                          child: Text(
                            DemoData.tripMonth,
                            style: Theme.of(context).textTheme.titleSmall,
                          ),
                        ),
                        for (final trip in trips) TripCard(trip: trip),
                      ],
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// One trip: status, date, customer, route, amount, rating.
class TripCard extends StatelessWidget {
  const TripCard({super.key, required this.trip});

  final TripSummary trip;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final (String status, Color bg, Color fg) = switch (trip.state) {
      TripState.upcoming => (
        AppStrings.upcoming,
        colors.secondaryContainer,
        colors.onSecondaryContainer,
      ),
      TripState.completed => (
        AppStrings.completed,
        colors.primaryContainer,
        colors.onPrimaryContainer,
      ),
      TripState.cancelled => (
        AppStrings.cancelled,
        colors.surfaceContainerHighest,
        colors.onSurfaceVariant,
      ),
    };
    final muted = theme.textTheme.bodyMedium?.copyWith(
      color: colors.onSurfaceVariant,
    );

    return Card.filled(
      margin: EdgeInsets.zero,
      color: colors.surfaceContainer,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => context.push(AppRoutes.jobDetail),
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.groupGap),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Wrap(
                      spacing: AppSpacing.groupInner,
                      runSpacing: AppSpacing.groupInner,
                      children: [
                        StatusChip(
                          label: status,
                          background: bg,
                          foreground: fg,
                        ),
                        if (trip.penalty)
                          StatusChip(
                            label: AppStrings.penalty,
                            background: colors.tertiaryContainer,
                            foreground: colors.onTertiaryContainer,
                          ),
                      ],
                    ),
                    const SizedBox(height: AppSpacing.groupInner),
                    Text(trip.when, style: muted),
                    Text(trip.customer, style: theme.textTheme.titleMedium),
                    Text(
                      AppStrings.routeFromTo(trip.from, trip.to),
                      style: muted,
                    ),
                  ],
                ),
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  if (trip.amount > 0)
                    Text(
                      AppStrings.rupees(trip.amount),
                      style: theme.textTheme.titleMedium?.copyWith(
                        color: colors.primary,
                      ),
                    ),
                  if (trip.rating != null)
                    StarRating(
                      count: trip.rating!,
                      semanticLabel: AppStrings.starsOutOf(trip.rating!, 5),
                    ),
                ],
              ),
              const SizedBox(width: AppSpacing.groupInner),
              Icon(Icons.chevron_right, color: colors.onSurfaceVariant),
            ],
          ),
        ),
      ),
    );
  }
}
