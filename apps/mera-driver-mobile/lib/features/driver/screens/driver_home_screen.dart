import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/demo_data.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/card_list.dart';
import '../../../shared/widgets/info_widgets.dart';
import '../../../shared/widgets/page_body.dart';
import '../../../shared/widgets/shell/app_shell.dart';
import '../../shell/shell_configs.dart';

/// Driver home: availability, open requests, today's numbers, next job
/// (Stitch: driver, frame 1).
class DriverHomeScreen extends StatefulWidget {
  const DriverHomeScreen({
    super.key,
    this.initiallyOnline = true,
    this.openRequests = DemoData.openRequests,
    this.openDrawerOnStart = false,
  });

  final bool initiallyOnline;
  final int openRequests;
  final bool openDrawerOnStart;

  @override
  State<DriverHomeScreen> createState() => _DriverHomeScreenState();
}

class _DriverHomeScreenState extends State<DriverHomeScreen> {
  late bool _online = widget.initiallyOnline;
  bool _rightNow = true;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final onCard = _online ? colors.onPrimaryContainer : colors.onSurface;

    return AppShell(
      config: ShellConfigs.driver,
      currentRoute: AppRoutes.driverHome,
      title: AppStrings.helloName(DemoData.driverFirstName),
      openDrawerOnStart: widget.openDrawerOnStart,
      body: PageBody(
        children: [
          Card.filled(
            margin: EdgeInsets.zero,
            color: _online ? colors.primaryContainer : colors.surfaceContainer,
            clipBehavior: Clip.antiAlias,
            child: Column(
              children: [
                SwitchListTile(
                  title: Text(
                    _online
                        ? AppStrings.youAreOnline
                        : AppStrings.youAreOffline,
                    style: theme.textTheme.titleLarge?.copyWith(color: onCard),
                  ),
                  subtitle: Text(
                    _online
                        ? AppStrings.waitingForRequests
                        : AppStrings.goOnlineToGetRequests,
                    style: TextStyle(color: onCard),
                  ),
                  value: _online,
                  onChanged: (v) => setState(() => _online = v),
                ),
                if (_online) ...[
                  Divider(height: 1, color: colors.outlineVariant),
                  SwitchListTile(
                    title: Text(
                      AppStrings.takeRightNowJobs,
                      style: TextStyle(color: onCard),
                    ),
                    value: _rightNow,
                    onChanged: (v) => setState(() => _rightNow = v),
                  ),
                ],
              ],
            ),
          ),
          if (_online && widget.openRequests > 0)
            CardList(
              children: [
                ListTile(
                  leading: Badge(
                    label: Text('${widget.openRequests}'),
                    child: const Icon(Icons.inbox_outlined),
                  ),
                  title: Text(AppStrings.newRequests(widget.openRequests)),
                  trailing: FilledButton.tonal(
                    onPressed: () => context.push(AppRoutes.driverRequest),
                    child: const Text(AppStrings.viewRequests),
                  ),
                ),
              ],
            ),
          ToneCard(
            color: colors.surfaceContainer,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Semantics(
                  header: true,
                  child: Text(
                    AppStrings.today,
                    style: theme.textTheme.titleMedium,
                  ),
                ),
                const SizedBox(height: AppSpacing.groupInner + 4),
                Row(
                  children: [
                    Expanded(
                      child: StatTile(
                        value: AppStrings.tripsCount(DemoData.todayTrips),
                        label: AppStrings.completed,
                      ),
                    ),
                    Expanded(
                      child: StatTile(
                        value: AppStrings.hours(DemoData.todayHours),
                        label: AppStrings.online,
                      ),
                    ),
                    Expanded(
                      child: StatTile(
                        value: AppStrings.rupees(DemoData.todayEarned),
                        label: AppStrings.earned,
                        color: colors.primary,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          CardList(
            children: [
              ListTile(
                leading: const Icon(Icons.event),
                title: Text(AppStrings.nextJob(DemoData.nextJobWhen)),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => context.push(AppRoutes.jobDetail),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
