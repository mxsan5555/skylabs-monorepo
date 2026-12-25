import 'package:flutter/material.dart';

import '../../../core/theme/app_tokens.dart';
import 'badged_icon.dart';
import 'shell_config.dart';

/// Tablet navigation: M3 navigation rail with the primary action as its
/// leading FAB and the same destinations as the phone bottom bar.
class ShellRail extends StatelessWidget {
  const ShellRail({
    super.key,
    required this.items,
    required this.selectedIndex,
    required this.primaryAction,
    required this.onSelect,
  });

  final List<ShellDestination> items;
  final int selectedIndex;
  final ShellDestination primaryAction;
  final ValueChanged<ShellDestination> onSelect;

  @override
  Widget build(BuildContext context) {
    return NavigationRail(
      selectedIndex: selectedIndex < 0 ? null : selectedIndex,
      labelType: NavigationRailLabelType.all,
      groupAlignment: -1,
      leading: Padding(
        padding: const EdgeInsets.only(bottom: AppSpacing.groupGap),
        child: FloatingActionButton(
          elevation: 0,
          tooltip: primaryAction.label,
          onPressed: () => onSelect(primaryAction),
          child: Icon(primaryAction.icon),
        ),
      ),
      destinations: [
        for (final item in items)
          NavigationRailDestination(
            icon: BadgedIcon(icon: item.icon, count: item.badgeCount),
            selectedIcon: BadgedIcon(
              icon: item.selectedIcon,
              count: item.badgeCount,
            ),
            label: Text(item.label),
          ),
      ],
      onDestinationSelected: (i) => onSelect(items[i]),
    );
  }
}
