import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/empty_state.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/page_body.dart';
import '../../../shared/widgets/shell/app_shell.dart';
import '../../shell/shell_configs.dart';
import '../customer_demo.dart';

/// Upcoming and past bookings (Stitch: customer, frame 15; empty state
/// from the app shell sheet).
class MyBookingsScreen extends StatelessWidget {
  const MyBookingsScreen({
    super.key,
    this.upcoming = CustomerDemo.upcoming,
    this.past = CustomerDemo.past,
  });

  final List<BookingSummary> upcoming;
  final List<BookingSummary> past;

  @override
  Widget build(BuildContext context) {
    Widget tab(List<BookingSummary> bookings) => bookings.isEmpty
        ? Center(
            child: EmptyState(
              icon: Icons.event_busy,
              title: AppStrings.noBookingsTitle,
              message: AppStrings.noBookingsBody,
              actionLabel: AppStrings.findDriver,
              onAction: () => context.push(AppRoutes.searchFilters),
            ),
          )
        : PageBody(
            children: [for (final b in bookings) BookingCard(booking: b)],
          );

    return AppShell(
      config: ShellConfigs.customer,
      currentRoute: AppRoutes.myBookings,
      title: AppStrings.myBookings,
      actions: const [],
      body: DefaultTabController(
        length: 2,
        child: Column(
          children: [
            const TabBar(
              tabs: [
                Tab(text: AppStrings.upcoming),
                Tab(text: AppStrings.past),
              ],
            ),
            Expanded(child: TabBarView(children: [tab(upcoming), tab(past)])),
          ],
        ),
      ),
    );
  }
}

/// One booking: driver, time, status, route, amount.
class BookingCard extends StatelessWidget {
  const BookingCard({super.key, required this.booking});

  final BookingSummary booking;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final (
      String label,
      Color bg,
      Color fg,
      String route,
    ) = switch (booking.status) {
      BookingStatus.onTheWay => (
        AppStrings.onTheWay,
        colors.primaryContainer,
        colors.onPrimaryContainer,
        AppRoutes.customerTrip,
      ),
      BookingStatus.confirmed => (
        AppStrings.confirmed,
        colors.secondaryContainer,
        colors.onSecondaryContainer,
        AppRoutes.bookingConfirmed,
      ),
      BookingStatus.paymentDue => (
        AppStrings.paymentDue,
        colors.tertiaryContainer,
        colors.onTertiaryContainer,
        AppRoutes.bookingDetail,
      ),
      BookingStatus.completed => (
        AppStrings.completed,
        colors.surfaceContainerHighest,
        colors.onSurfaceVariant,
        AppRoutes.bookingDetail,
      ),
      BookingStatus.cancelled => (
        AppStrings.cancelled,
        colors.surfaceContainerHighest,
        colors.onSurfaceVariant,
        AppRoutes.bookingDetail,
      ),
    };

    return Card.filled(
      margin: EdgeInsets.zero,
      color: colors.surfaceContainer,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => context.push(route),
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.groupGap),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              PersonAvatar(name: booking.driver),
              const SizedBox(width: AppSpacing.groupInner + 4),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(booking.driver, style: theme.textTheme.titleMedium),
                    Text(
                      booking.when,
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: AppSpacing.groupInner),
                    StatusChip(label: label, background: bg, foreground: fg),
                    const SizedBox(height: AppSpacing.groupInner),
                    Text(booking.route, style: theme.textTheme.bodyMedium),
                  ],
                ),
              ),
              Text(
                AppStrings.rupees(booking.amount),
                style: theme.textTheme.titleMedium?.copyWith(
                  color: colors.primary,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
