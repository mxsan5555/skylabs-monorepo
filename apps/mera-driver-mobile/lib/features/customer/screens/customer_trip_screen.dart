import 'dart:async';

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/format.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/map_panel_layout.dart';
import '../../../shared/widgets/pickup_code.dart';
import '../customer_demo.dart';

enum CustomerTripStage { onTheWay, arrived, inProgress }

/// The customer's live trip: map plus a panel per stage
/// (Stitch: customer, frames 9, 10 and 11).
class CustomerTripScreen extends StatefulWidget {
  const CustomerTripScreen({
    super.key,
    this.stage = CustomerTripStage.onTheWay,
    this.driver = CustomerDemo.suresh,
  });

  final CustomerTripStage stage;
  final DriverListing driver;

  @override
  State<CustomerTripScreen> createState() => _CustomerTripScreenState();
}

class _CustomerTripScreenState extends State<CustomerTripScreen> {
  int _freeWait = CustomerDemo.freeWaitSeconds;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    if (widget.stage == CustomerTripStage.arrived) {
      _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
        if (_freeWait <= 0) return timer.cancel();
        setState(() => _freeWait--);
      });
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final driver = widget.driver;
    final name = driver.firstName;
    final title = switch (widget.stage) {
      CustomerTripStage.onTheWay => AppStrings.isOnTheWay(name),
      CustomerTripStage.arrived => AppStrings.isHere(name),
      CustomerTripStage.inProgress => AppStrings.tripInProgress,
    };
    final person = PersonTile(
      name: driver.name,
      phone: widget.stage == CustomerTripStage.onTheWay
          ? AppStrings.ratingAt(driver.rating, CustomerDemo.driverStreet)
          : CustomerDemo.driverPhone,
      callTooltip: AppStrings.callPerson(name),
      onCall: () {},
    );
    const code = PickupCode(
      code: CustomerDemo.pickupCode,
      label: AppStrings.pickupCode,
    );
    const gap = SizedBox(height: AppSpacing.groupGap);

    final panel = switch (widget.stage) {
      CustomerTripStage.onTheWay => [
        StatusHeadline(
          status: AppStrings.onTheWay,
          headline: AppStrings.arrivingIn(CustomerDemo.arrivingMinutes),
        ),
        person,
        Text(
          AppStrings.pickupCode,
          style: Theme.of(context).textTheme.titleSmall,
        ),
        const SizedBox(height: AppSpacing.groupInner),
        code,
        gap,
        OutlinedButton(
          onPressed: () => context.push(AppRoutes.cancelBooking),
          child: const Text(AppStrings.cancelBooking),
        ),
      ],
      CustomerTripStage.arrived => [
        StatusHeadline(
          status: AppStrings.statusArrived,
          headline: AppStrings.shareCode(name),
        ),
        gap,
        code,
        gap,
        IconNote(
          icon: Icons.schedule,
          text: AppStrings.freeWaitLeft(formatClock(_freeWait)),
        ),
        person,
      ],
      CustomerTripStage.inProgress => [
        StatusHeadline(
          status: AppStrings.inProgress,
          headline: AppStrings.headingTo(CustomerDemo.drop),
          line: AppStrings.minutesRemaining(CustomerDemo.minutesRemaining),
        ),
        person,
        gap,
        OutlinedButton.icon(
          onPressed: () {},
          icon: const Icon(Icons.share_outlined),
          label: const Text(AppStrings.shareTrip),
        ),
      ],
    };

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          tooltip: AppStrings.back,
          onPressed: () => Navigator.maybePop(context),
        ),
        title: Text(title),
        actions: [
          if (widget.stage == CustomerTripStage.inProgress)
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
      ),
      body: MapPanelLayout(
        mapLabel: AppStrings.mapPlaceholder,
        children: panel,
      ),
    );
  }
}
