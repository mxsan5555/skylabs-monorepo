import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/fare_breakdown.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/spaced_column.dart';
import '../customer_demo.dart';

/// A completed booking that still needs payment
/// (Stitch: customer, frame 16).
class BookingDetailScreen extends StatelessWidget {
  const BookingDetailScreen({super.key, this.driver = CustomerDemo.suresh});

  final DriverListing driver;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    const breakdown = FareBreakdown(lines: CustomerDemo.finalLines);

    return FlowScaffold(
      title: CustomerDemo.bookingWhen,
      actions: [
        PopupMenuButton<String>(
          tooltip: AppStrings.moreOptions,
          onSelected: (route) => context.push(route),
          itemBuilder: (context) => const [
            PopupMenuItem(
              value: AppRoutes.customerSupport,
              child: Text(AppStrings.getHelp),
            ),
          ],
        ),
      ],
      body: SpacedColumn(
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              StatusChip(
                label: AppStrings.paymentDue,
                background: colors.tertiaryContainer,
                foreground: colors.onTertiaryContainer,
              ),
              const SizedBox(height: AppSpacing.groupInner),
              Text(CustomerDemo.route, style: theme.textTheme.titleMedium),
            ],
          ),
          PersonTile(
            name: driver.name,
            phone: AppStrings.ratingAt(
              driver.rating,
              CustomerDemo.vehicleSummary,
            ),
            callTooltip: AppStrings.callPerson(driver.firstName),
            onCall: () {},
          ),
          CardList(
            children: [
              for (final (label, time) in CustomerDemo.timeline)
                ListTile(
                  leading: const StepStatusIcon(done: true),
                  title: Text(label),
                  trailing: Text(
                    time,
                    style: theme.textTheme.labelMedium?.copyWith(
                      color: colors.onSurfaceVariant,
                    ),
                  ),
                ),
            ],
          ),
          breakdown,
        ],
      ),
      bottomBar: FilledButton(
        onPressed: () => context.push(AppRoutes.tripComplete),
        child: Text(AppStrings.pay(AppStrings.rupees(breakdown.total))),
      ),
    );
  }
}
