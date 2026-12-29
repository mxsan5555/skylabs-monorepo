import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/pickup_code.dart';
import '../../../shared/widgets/spaced_column.dart';
import '../customer_demo.dart';

/// The driver accepted: pickup code, driver, places, estimate
/// (Stitch: customer, frame 8).
class BookingConfirmedScreen extends StatelessWidget {
  const BookingConfirmedScreen({super.key, this.driver = CustomerDemo.suresh});

  final DriverListing driver;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final total = CustomerDemo.estimateLines.fold(0, (s, l) => s + l.$2);

    return FlowScaffold(
      title: AppStrings.bookingConfirmed,
      body: SpacedColumn(
        children: [
          ToneCard(
            color: colors.primaryContainer,
            child: Row(
              children: [
                Icon(Icons.check_circle, color: colors.primary),
                const SizedBox(width: AppSpacing.groupInner + 4),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        AppStrings.accepted(driver.firstName),
                        style: theme.textTheme.titleMedium?.copyWith(
                          color: colors.onPrimaryContainer,
                        ),
                      ),
                      Text(
                        CustomerDemo.bookingWhen,
                        style: theme.textTheme.bodyMedium?.copyWith(
                          color: colors.onPrimaryContainer,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          Text(
            AppStrings.shareCodeWith(driver.firstName),
            style: theme.textTheme.titleSmall,
          ),
          const PickupCode(
            code: CustomerDemo.pickupCode,
            label: AppStrings.pickupCode,
          ),
          PersonTile(
            name: driver.name,
            phone: CustomerDemo.driverPhone,
            callTooltip: AppStrings.callPerson(driver.firstName),
            onCall: () {},
          ),
          CardList(
            children: [
              const ListTile(
                leading: Icon(Icons.my_location),
                title: Text(AppStrings.pickup),
                subtitle: Text(CustomerDemo.homeShort),
              ),
              const ListTile(
                leading: Icon(Icons.location_on_outlined),
                title: Text(AppStrings.drop),
                subtitle: Text(CustomerDemo.drop),
              ),
              const ListTile(
                leading: Icon(Icons.directions_car_outlined),
                title: Text(AppStrings.vehicle),
                subtitle: Text(CustomerDemo.vehicleSummary),
              ),
              ListTile(
                leading: const Icon(Icons.payments_outlined),
                title: Text(AppStrings.estimated(AppStrings.rupees(total))),
                subtitle: const Text(AppStrings.payAfterTrip),
              ),
            ],
          ),
        ],
      ),
      footer: OutlinedButton(
        onPressed: () => context.push(AppRoutes.cancelBooking),
        child: const Text(AppStrings.cancelBooking),
      ),
    );
  }
}
