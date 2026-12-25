import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/adaptive_grid.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/spaced_column.dart';
import '../customer_demo.dart';
import '../widgets/driver_summary_card.dart';

/// The driver declined; offer nearby alternatives
/// (Stitch: customer, frame 7).
class RequestDeclinedScreen extends StatelessWidget {
  const RequestDeclinedScreen({super.key, this.driver = CustomerDemo.suresh});

  final DriverListing driver;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final alternatives = CustomerDemo.drivers
        .where((d) => d.estimate != null)
        .toList();

    return FlowScaffold(
      title: AppStrings.requestDeclined,
      fullWidth: true,
      body: SpacedColumn(
        children: [
          ToneCard(
            color: colors.surfaceContainer,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(Icons.info_outline, color: colors.onSurfaceVariant),
                const SizedBox(width: AppSpacing.groupInner + 4),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        AppStrings.notAvailable(driver.firstName),
                        style: theme.textTheme.titleMedium,
                      ),
                      Text(
                        AppStrings.couldNotTake,
                        style: theme.textTheme.bodyMedium?.copyWith(
                          color: colors.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          Semantics(
            header: true,
            child: Text(
              AppStrings.availableNearby,
              style: theme.textTheme.titleMedium,
            ),
          ),
          AdaptiveGrid(
            children: [
              for (final d in alternatives)
                DriverSummaryCard(
                  driver: d,
                  showVehicles: true,
                  price: d.estimate,
                  action: FilledButton.tonal(
                    onPressed: () => context.push(AppRoutes.requestWaiting),
                    child: const Text(AppStrings.sendRequest),
                  ),
                ),
            ],
          ),
        ],
      ),
      footer: OutlinedButton(
        onPressed: () => context.go(AppRoutes.searchResults),
        child: const Text(AppStrings.backToSearch),
      ),
    );
  }
}
