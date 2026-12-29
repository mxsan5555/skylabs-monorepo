import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/demo_data.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/chip_group_card.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../onboarding_steps.dart';

/// Onboarding step 3: how the driver wants to work
/// (Stitch: driver-onboarding, frame 3). The vehicle group needs at least
/// one choice; every other group may stay empty (accept any).
class JobPreferencesScreen extends StatefulWidget {
  const JobPreferencesScreen({
    super.key,
    this.initialShifts = const {'Morning', 'Day'},
    this.initialLengths = const {'Hourly', 'Daily'},
    this.initialTripWays = const {'One way', 'Round trip'},
    this.initialVehicles = const {'Car'},
    this.initialStates = const {...DemoData.preferredStates},
  });

  final Set<String> initialShifts;
  final Set<String> initialLengths;
  final Set<String> initialTripWays;
  final Set<String> initialVehicles;
  final Set<String> initialStates;

  @override
  State<JobPreferencesScreen> createState() => _JobPreferencesScreenState();
}

class _JobPreferencesScreenState extends State<JobPreferencesScreen> {
  bool _startRightAway = true;
  late final _shifts = {...widget.initialShifts};
  late final _lengths = {...widget.initialLengths};
  late final _tripWays = {...widget.initialTripWays};
  late final _vehicles = {...widget.initialVehicles};
  late final _states = {...widget.initialStates};
  late final _stateOptions = [...widget.initialStates];

  void _toggle(Set<String> group, String value) {
    setState(
      () => group.contains(value) ? group.remove(value) : group.add(value),
    );
  }

  List<String> get _remainingStates =>
      DemoData.moreStates.where((s) => !_stateOptions.contains(s)).toList();

  Future<void> _addState() async {
    final remaining = _remainingStates;
    final picked = await showModalBottomSheet<String>(
      context: context,
      showDragHandle: true,
      builder: (context) => SafeArea(
        child: ListView(
          shrinkWrap: true,
          children: [
            for (final state in remaining)
              ListTile(
                title: Text(state),
                onTap: () => Navigator.pop(context, state),
              ),
          ],
        ),
      ),
    );
    if (picked == null) return;
    setState(() {
      _stateOptions.add(picked);
      _states.add(picked);
    });
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final vehicleMissing = _vehicles.isEmpty;

    return FlowScaffold(
      title: AppStrings.howYouWork,
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const OnboardingProgress(step: OnboardingStep.preferences),
          const SizedBox(height: AppSpacing.groupInner),
          Text(
            AppStrings.skipGroupHint,
            style: theme.textTheme.bodyMedium?.copyWith(
              color: colors.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: AppSpacing.groupGap),
          Card.filled(
            margin: EdgeInsets.zero,
            color: colors.surfaceContainer,
            clipBehavior: Clip.antiAlias,
            child: SwitchListTile(
              title: const Text(AppStrings.startRightAway),
              value: _startRightAway,
              onChanged: (v) => setState(() => _startRightAway = v),
            ),
          ),
          const SizedBox(height: AppSpacing.groupGap),
          ChipGroupCard(
            title: AppStrings.shift,
            options: AppStrings.shiftOptions,
            selected: _shifts,
            onToggle: (v) => _toggle(_shifts, v),
          ),
          const SizedBox(height: AppSpacing.groupGap),
          ChipGroupCard(
            title: AppStrings.jobLength,
            options: AppStrings.jobLengthOptions,
            selected: _lengths,
            onToggle: (v) => _toggle(_lengths, v),
          ),
          const SizedBox(height: AppSpacing.groupGap),
          ChipGroupCard(
            title: AppStrings.tripWay,
            options: AppStrings.tripWayOptions,
            selected: _tripWays,
            onToggle: (v) => _toggle(_tripWays, v),
          ),
          const SizedBox(height: AppSpacing.groupGap),
          ChipGroupCard(
            title: AppStrings.vehicle,
            options: AppStrings.vehicleOptions,
            selected: _vehicles,
            onToggle: (v) => _toggle(_vehicles, v),
            errorText: vehicleMissing ? AppStrings.pickVehicle : null,
          ),
          const SizedBox(height: AppSpacing.groupGap),
          ChipGroupCard(
            title: AppStrings.states,
            options: _stateOptions,
            selected: _states,
            onToggle: (v) => _toggle(_states, v),
            trailing: _remainingStates.isNotEmpty
                ? ActionChip(
                    avatar: const Icon(Icons.add),
                    label: const Text(AppStrings.addState),
                    onPressed: _addState,
                  )
                : null,
          ),
        ],
      ),
      bottomBar: FilledButton(
        onPressed: vehicleMissing
            ? null
            : () => context.push(AppRoutes.onboardingSubmit),
        child: const Text(AppStrings.nextFee),
      ),
    );
  }
}
