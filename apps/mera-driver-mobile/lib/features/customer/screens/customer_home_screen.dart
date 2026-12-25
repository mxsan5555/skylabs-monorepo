import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/demo_data.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/adaptive_grid.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/page_body.dart';
import '../../../shared/widgets/shell/app_shell.dart';
import '../../../shared/widgets/shell/shell_top_bar.dart';
import '../../shell/shell_configs.dart';
import '../customer_demo.dart';
import '../widgets/driver_summary_card.dart';

/// Customer home: current booking, search, quick filters, nearby drivers
/// (Stitch: customer, frame 1).
class CustomerHomeScreen extends StatelessWidget {
  const CustomerHomeScreen({
    super.key,
    this.openDrawerOnStart = false,
    this.hasActiveBooking = true,
  });

  final bool openDrawerOnStart;
  final bool hasActiveBooking;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    const driver = CustomerDemo.suresh;

    return AppShell(
      config: ShellConfigs.customer,
      currentRoute: AppRoutes.customerHome,
      title: AppStrings.helloName(DemoData.customerName.split(' ').first),
      openDrawerOnStart: openDrawerOnStart,
      actions: [
        ShellActionButton(
          icon: Icons.notifications_outlined,
          tooltip: AppStrings.notifications,
          onPressed: () => context.push(AppRoutes.notifications),
        ),
      ],
      body: PageBody(
        fullWidth: true,
        children: [
          if (hasActiveBooking)
            Card.filled(
              margin: EdgeInsets.zero,
              color: colors.primaryContainer,
              clipBehavior: Clip.antiAlias,
              child: ListTile(
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.groupGap,
                  vertical: AppSpacing.groupInner,
                ),
                textColor: colors.onPrimaryContainer,
                iconColor: colors.onPrimaryContainer,
                leading: PersonAvatar(name: driver.name),
                title: Text(driver.name),
                subtitle: Text(
                  '${AppStrings.onTheWay} · '
                  '${AppStrings.arrivingIn(CustomerDemo.arrivingMinutes)}',
                ),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => context.push(AppRoutes.customerTrip),
              ),
            ),
          SearchAnchor.bar(
            barHintText: AppStrings.findDriverNearYou,
            suggestionsBuilder: (context, controller) {
              final query = controller.text.toLowerCase();
              return [
                for (final d in CustomerDemo.drivers)
                  if (d.name.toLowerCase().contains(query))
                    ListTile(
                      leading: PersonAvatar(name: d.name),
                      title: Text(d.name),
                      onTap: () {
                        controller.closeView(d.name);
                        context.push(AppRoutes.driverProfile);
                      },
                    ),
              ];
            },
          ),
          Wrap(
            spacing: AppSpacing.groupInner,
            runSpacing: AppSpacing.groupInner,
            children: [
              for (final filter in AppStrings.quickFilters)
                ActionChip(
                  label: Text(filter),
                  onPressed: () => context.push(AppRoutes.searchResults),
                ),
            ],
          ),
          Row(
            children: [
              Expanded(
                child: Semantics(
                  header: true,
                  child: Text(
                    AppStrings.driversNear(CustomerDemo.city),
                    style: theme.textTheme.titleMedium,
                  ),
                ),
              ),
              TextButton(
                onPressed: () => context.push(AppRoutes.searchResults),
                child: const Text(AppStrings.seeAll),
              ),
            ],
          ),
          AdaptiveGrid(
            children: [
              for (final d in CustomerDemo.drivers.take(3))
                DriverSummaryCard(
                  driver: d,
                  onTap: () => context.push(AppRoutes.driverProfile),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
