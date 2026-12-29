import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/theme/app_tokens.dart';
import '../../../shared/widgets/adaptive_grid.dart';
import '../../../shared/widgets/flow_scaffold.dart';
import '../../../shared/widgets/spaced_column.dart';
import '../customer_demo.dart';
import '../widgets/driver_summary_card.dart';

/// Drivers matching the search, with removable filter chips and sort
/// (Stitch: customer, frame 3).
class SearchResultsScreen extends StatefulWidget {
  const SearchResultsScreen({super.key});

  @override
  State<SearchResultsScreen> createState() => _SearchResultsScreenState();
}

class _SearchResultsScreenState extends State<SearchResultsScreen> {
  final _filters = [...CustomerDemo.activeFilters];
  String _sort = AppStrings.sortOptions.first;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return FlowScaffold(
      title: AppStrings.driversNear(CustomerDemo.city),
      fullWidth: true,
      actions: [
        IconButton(
          tooltip: AppStrings.filters,
          icon: const Icon(Icons.tune),
          onPressed: () => context.push(AppRoutes.searchFilters),
        ),
      ],
      body: SpacedColumn(
        children: [
          Wrap(
            spacing: AppSpacing.groupInner,
            runSpacing: AppSpacing.groupInner,
            children: [
              for (final filter in _filters)
                InputChip(
                  label: Text(filter),
                  onDeleted: () => setState(() => _filters.remove(filter)),
                ),
            ],
          ),
          Row(
            children: [
              Expanded(
                child: Text(
                  AppStrings.driversCount(CustomerDemo.resultCount),
                  style: theme.textTheme.titleSmall,
                ),
              ),
              PopupMenuButton<String>(
                initialValue: _sort,
                onSelected: (v) => setState(() => _sort = v),
                itemBuilder: (context) => [
                  for (final option in AppStrings.sortOptions)
                    PopupMenuItem(value: option, child: Text(option)),
                ],
                child: Padding(
                  padding: const EdgeInsets.all(AppSpacing.groupInner),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.sort),
                      const SizedBox(width: AppSpacing.groupInner),
                      Text(AppStrings.sortBy(_sort)),
                    ],
                  ),
                ),
              ),
            ],
          ),
          AdaptiveGrid(
            children: [
              for (final driver in CustomerDemo.drivers)
                DriverSummaryCard(
                  driver: driver,
                  showVehicles: true,
                  onTap: () => context.push(AppRoutes.driverProfile),
                  action: FilledButton.tonal(
                    onPressed: () => context.push(AppRoutes.driverProfile),
                    child: const Text(AppStrings.view),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
