import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../shared/widgets/chip_group_card.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../../../shared/widgets/spaced_column.dart';
import '../customer_demo.dart';

/// Full-screen search filters (Stitch: customer, frame 2).
class SearchFiltersScreen extends StatefulWidget {
  const SearchFiltersScreen({super.key});

  @override
  State<SearchFiltersScreen> createState() => _SearchFiltersScreenState();
}

class _SearchFiltersScreenState extends State<SearchFiltersScreen> {
  static const _defaults = {
    'shift': {'Morning'},
    'length': {'Hourly'},
    'way': {'One way'},
    'vehicle': {'Sedan'},
    'language': {'Hindi'},
  };

  final _near = TextEditingController(text: CustomerDemo.near);
  bool _rightNow = true;
  late Map<String, Set<String>> _groups = _copyDefaults();

  static Map<String, Set<String>> _copyDefaults() => {
    for (final e in _defaults.entries) e.key: {...e.value},
  };

  @override
  void dispose() {
    _near.dispose();
    super.dispose();
  }

  void _toggle(String group, String value) => setState(() {
    final set = _groups[group]!;
    set.contains(value) ? set.remove(value) : set.add(value);
  });

  void _reset() => setState(() {
    _groups = _copyDefaults();
    _rightNow = true;
    _near.text = CustomerDemo.near;
  });

  @override
  Widget build(BuildContext context) {
    ChipGroupCard group(String key, String title, List<String> options) =>
        ChipGroupCard(
          title: title,
          options: options,
          selected: _groups[key]!,
          onToggle: (v) => _toggle(key, v),
        );

    return FlowScaffold(
      title: AppStrings.findADriver,
      closeIcon: true,
      actions: [
        TextButton(onPressed: _reset, child: const Text(AppStrings.reset)),
      ],
      body: SpacedColumn(
        children: [
          TextField(
            controller: _near,
            decoration: InputDecoration(
              labelText: AppStrings.near,
              prefixIcon: const Icon(Icons.my_location),
              suffixIcon: TextButton(
                onPressed: () => _near.text = CustomerDemo.near,
                child: const Text(AppStrings.useMyLocation),
              ),
            ),
          ),
          Card.filled(
            margin: EdgeInsets.zero,
            color: Theme.of(context).colorScheme.surfaceContainer,
            clipBehavior: Clip.antiAlias,
            child: SwitchListTile(
              title: const Text(AppStrings.rightNow),
              subtitle: const Text(AppStrings.driversOnlineAndFree),
              value: _rightNow,
              onChanged: (v) => setState(() => _rightNow = v),
            ),
          ),
          group('shift', AppStrings.shift, AppStrings.filterShifts),
          group('length', AppStrings.jobLength, AppStrings.filterLengths),
          group('way', AppStrings.tripWay, AppStrings.filterTripWays),
          group('vehicle', AppStrings.vehicle, AppStrings.filterVehicles),
          ChipGroupCard(
            title: AppStrings.language,
            options: AppStrings.filterLanguages,
            selected: _groups['language']!,
            onToggle: (v) => _toggle('language', v),
            trailing: ActionChip(
              label: const Text(AppStrings.more),
              onPressed: () {},
            ),
          ),
        ],
      ),
      bottomBar: FilledButton(
        onPressed: () => context.push(AppRoutes.searchResults),
        child: Text(AppStrings.showDrivers(CustomerDemo.resultCount)),
      ),
    );
  }
}
