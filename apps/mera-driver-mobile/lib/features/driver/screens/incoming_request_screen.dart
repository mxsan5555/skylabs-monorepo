import 'dart:async';

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/demo_data.dart';
import '../../../core/format.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../../../shared/widgets/info_widgets.dart';

/// A new job request with an answer timer (Stitch: driver, frame 2).
class IncomingRequestScreen extends StatefulWidget {
  const IncomingRequestScreen({
    super.key,
    this.secondsLeft = DemoData.requestSecondsLeft,
    this.windowSeconds = DemoData.requestWindowSeconds,
  });

  final int secondsLeft;
  final int windowSeconds;

  @override
  State<IncomingRequestScreen> createState() => _IncomingRequestScreenState();
}

class _IncomingRequestScreenState extends State<IncomingRequestScreen> {
  late int _secondsLeft = widget.secondsLeft;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (_secondsLeft <= 0) return timer.cancel();
      setState(() => _secondsLeft--);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _decline() async {
    final reason = await showModalBottomSheet<String>(
      context: context,
      showDragHandle: true,
      builder: (context) => SafeArea(
        child: ListView(
          shrinkWrap: true,
          children: [
            ListTile(
              title: Text(
                AppStrings.declineReasonTitle,
                style: Theme.of(context).textTheme.titleMedium,
              ),
            ),
            for (final reason in AppStrings.declineReasons)
              ListTile(
                title: Text(reason),
                onTap: () => Navigator.pop(context, reason),
              ),
          ],
        ),
      ),
    );
    if (reason != null && mounted) context.go(AppRoutes.driverHome);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    const name = DemoData.customerFirstName;

    return FlowScaffold(
      title: AppStrings.newRequest,
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          LinearProgressIndicator(
            value: _secondsLeft / widget.windowSeconds,
            borderRadius: BorderRadius.circular(AppRadius.card),
            semanticsLabel: AppStrings.answerWithin(formatClock(_secondsLeft)),
          ),
          const SizedBox(height: AppSpacing.groupInner),
          Text(
            AppStrings.answerWithin(formatClock(_secondsLeft)),
            style: theme.textTheme.labelLarge?.copyWith(color: colors.primary),
          ),
          const SizedBox(height: AppSpacing.groupInner),
          PersonTile(
            name: name,
            phone: DemoData.customerMaskedPhone,
            callTooltip: AppStrings.callPerson(name),
            onCall: () {},
          ),
          const SizedBox(height: AppSpacing.groupInner),
          CardList(
            children: [
              const ListTile(
                leading: Icon(Icons.schedule),
                title: Text(DemoData.requestPickup),
              ),
              ListTile(
                leading: const Icon(Icons.location_on_outlined),
                title: Text(AppStrings.dropAt(DemoData.requestDrop)),
              ),
              const ListTile(
                leading: Icon(Icons.route),
                title: Text(DemoData.requestTripType),
              ),
              const ListTile(
                leading: Icon(Icons.directions_car_outlined),
                title: Text(DemoData.requestVehicle),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.groupGap),
          CardList(
            children: [
              ListTile(
                leading: const Icon(Icons.notes),
                title: Text(AppStrings.notes(DemoData.requestNotes)),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.groupGap),
          ToneCard(
            color: colors.primaryContainer,
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    AppStrings.youEarn,
                    style: theme.textTheme.titleMedium?.copyWith(
                      color: colors.onPrimaryContainer,
                    ),
                  ),
                ),
                Text(
                  AppStrings.rupees(DemoData.requestEarning),
                  style: theme.textTheme.headlineSmall?.copyWith(
                    color: colors.primary,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      bottomBar: Row(
        children: [
          Expanded(
            child: OutlinedButton(
              onPressed: _decline,
              child: const Text(AppStrings.decline),
            ),
          ),
          const SizedBox(width: AppSpacing.groupInner + 4),
          Expanded(
            child: FilledButton(
              onPressed: _secondsLeft > 0
                  ? () => context.push(AppRoutes.activeTrip)
                  : null,
              child: const Text(AppStrings.accept),
            ),
          ),
        ],
      ),
    );
  }
}
