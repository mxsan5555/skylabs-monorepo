import 'dart:async';

import 'package:flutter/material.dart';

import '../../../core/app_strings.dart';
import '../../../core/format.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/spaced_column.dart';
import '../customer_demo.dart';

/// Waiting for the driver to accept, with the request's time left
/// (Stitch: customer, frame 6).
class RequestWaitingScreen extends StatefulWidget {
  const RequestWaitingScreen({
    super.key,
    this.driver = CustomerDemo.suresh,
    this.secondsLeft = CustomerDemo.requestSecondsLeft,
  });

  final DriverListing driver;
  final int secondsLeft;

  @override
  State<RequestWaitingScreen> createState() => _RequestWaitingScreenState();
}

class _RequestWaitingScreenState extends State<RequestWaitingScreen> {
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

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final driver = widget.driver;
    final expires = AppStrings.expiresInClock(formatClock(_secondsLeft));

    return FlowScaffold(
      title: AppStrings.requestSent,
      body: SpacedColumn(
        children: [
          Column(
            children: [
              const SizedBox(height: AppSpacing.sectionGap),
              CircularProgressIndicator(
                value: _secondsLeft / CustomerDemo.requestWindowSeconds,
                semanticsLabel: expires,
              ),
              const SizedBox(height: AppSpacing.groupGap),
              Semantics(
                header: true,
                child: Text(
                  AppStrings.waitingFor(driver.firstName),
                  style: theme.textTheme.titleLarge,
                ),
              ),
              Text(
                expires,
                style: theme.textTheme.bodyMedium?.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                ),
              ),
            ],
          ),
          CardList(
            children: [
              ListTile(
                leading: PersonAvatar(name: driver.name),
                title: Text('${driver.name}, ${driver.rating}'),
                subtitle: const Text(CustomerDemo.bookingWhen),
              ),
              const ListTile(
                leading: Icon(Icons.route),
                title: Text(CustomerDemo.route),
              ),
            ],
          ),
        ],
      ),
      footer: OutlinedButton(
        onPressed: () => Navigator.maybePop(context),
        child: const Text(AppStrings.cancelRequest),
      ),
    );
  }
}
