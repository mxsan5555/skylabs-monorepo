import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/demo_data.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/map_panel_layout.dart';
import '../../../shared/widgets/otp_code_field.dart';

enum TripStatus { accepted, onTheWay, arrived, started }

/// The trip in progress: map plus a panel whose main action follows the
/// trip status (Stitch: driver, frame 3; actions from the active-trip spec).
/// Phones stack map over panel; wider windows put them side by side.
class ActiveTripScreen extends StatefulWidget {
  const ActiveTripScreen({super.key, this.initialStatus = TripStatus.arrived});

  static const codeLength = 4;

  final TripStatus initialStatus;

  @override
  State<ActiveTripScreen> createState() => _ActiveTripScreenState();
}

class _ActiveTripScreenState extends State<ActiveTripScreen> {
  late TripStatus _status = widget.initialStatus;
  String _code = '';

  Future<void> _endTrip() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text(AppStrings.endTrip),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text(AppStrings.back),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text(AppStrings.endTrip),
          ),
        ],
      ),
    );
    if ((confirmed ?? false) && mounted) context.go(AppRoutes.jobDetail);
  }

  (String label, VoidCallback? onPressed) get _action => switch (_status) {
    TripStatus.accepted => (
      AppStrings.startDrivingToPickup,
      () => setState(() => _status = TripStatus.onTheWay),
    ),
    TripStatus.onTheWay => (
      AppStrings.iveArrived,
      () => setState(() => _status = TripStatus.arrived),
    ),
    TripStatus.arrived => (
      AppStrings.verifyAndStart,
      _code.length == ActiveTripScreen.codeLength
          ? () => setState(() => _status = TripStatus.started)
          : null,
    ),
    TripStatus.started => (AppStrings.endTrip, _endTrip),
  };

  @override
  Widget build(BuildContext context) {
    const name = DemoData.customerFirstName;
    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          tooltip: AppStrings.back,
          onPressed: () => Navigator.maybePop(context),
        ),
        title: Text(AppStrings.tripWith(name)),
        actions: [
          PopupMenuButton<String>(
            tooltip: AppStrings.moreOptions,
            // Get help opens over the trip; Cancel trip leaves it.
            onSelected: (route) => route == AppRoutes.driverHome
                ? context.go(route)
                : context.push(route),
            itemBuilder: (context) => const [
              PopupMenuItem(
                value: AppRoutes.driverSupport,
                child: Text(AppStrings.getHelp),
              ),
              PopupMenuItem(
                value: AppRoutes.driverHome,
                child: Text(AppStrings.cancelTrip),
              ),
            ],
          ),
        ],
      ),
      body: MapPanelLayout(
        mapLabel: AppStrings.mapPlaceholder,
        children: _panel(context),
      ),
    );
  }

  List<Widget> _panel(BuildContext context) {
    const name = DemoData.customerFirstName;
    final arrived = _status == TripStatus.arrived;
    final action = _action;

    final (String badge, String headline, String? line) = switch (_status) {
      TripStatus.accepted => (
        AppStrings.statusAccepted,
        AppStrings.goToPickup,
        DemoData.pickupArea,
      ),
      TripStatus.onTheWay => (
        AppStrings.statusOnTheWay,
        AppStrings.goToPickup,
        DemoData.pickupArea,
      ),
      TripStatus.arrived => (
        AppStrings.statusArrived,
        AppStrings.askForCode(name),
        null,
      ),
      TripStatus.started => (
        AppStrings.statusStarted,
        AppStrings.onTrip,
        AppStrings.dropAt(DemoData.jobDrop),
      ),
    };

    return [
      StatusHeadline(status: badge, headline: headline, line: line),
      PersonTile(
        name: name,
        phone: DemoData.customerMaskedPhone,
        callTooltip: AppStrings.callPerson(name),
        onCall: () {},
      ),
      if (arrived) ...[
        IconNote(
          icon: Icons.schedule,
          text: AppStrings.waiting(
            DemoData.waitingTime,
            DemoData.waitingFreeMinutes,
          ),
        ),
        const SizedBox(height: AppSpacing.groupGap),
        OtpCodeField(
          groupLabel: AppStrings.tripCodeLabel,
          digitLabel: AppStrings.digitLabel,
          length: ActiveTripScreen.codeLength,
          onChanged: (code) => setState(() => _code = code),
        ),
      ],
      const SizedBox(height: AppSpacing.groupGap),
      FilledButton(onPressed: action.$2, child: Text(action.$1)),
    ];
  }
}
