import 'package:flutter/material.dart';

import '../../../core/layout/window_size.dart';
import '../../../core/theme/app_tokens.dart';
import 'badged_icon.dart';
import 'shell_config.dart';

/// Phone bottom bar: a pill of icon destinations plus one filled
/// primary-action button beside it. Fills the window width.
class PillNavBar extends StatelessWidget {
  const PillNavBar({
    super.key,
    required this.label,
    required this.items,
    required this.selectedIndex,
    required this.primaryAction,
    required this.onSelect,
  });

  final String label;
  final List<ShellDestination> items;
  final int selectedIndex;
  final ShellDestination primaryAction;
  final ValueChanged<ShellDestination> onSelect;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final itemStyle = ButtonStyle(
      minimumSize: const WidgetStatePropertyAll(
        Size.square(AppSizes.touchTarget),
      ),
      backgroundColor: WidgetStateProperty.resolveWith(
        (states) => states.contains(WidgetState.selected)
            ? colors.secondaryContainer
            : null,
      ),
      foregroundColor: WidgetStateProperty.resolveWith(
        (states) => states.contains(WidgetState.selected)
            ? colors.primary
            : colors.onSurfaceVariant,
      ),
    );

    final margin = WindowSize.of(context).margin;

    return SafeArea(
      top: false,
      child: Padding(
        padding: EdgeInsets.fromLTRB(margin, 0, margin, AppSpacing.groupGap),
        child: Semantics(
          container: true,
          explicitChildNodes: true,
          label: label,
          child: Row(
            children: [
              Expanded(
                child: Container(
                  height: AppSizes.navBarHeight,
                  padding: const EdgeInsets.symmetric(horizontal: 6),
                  decoration: ShapeDecoration(
                    color: colors.surfaceContainer,
                    shape: StadiumBorder(
                      side: BorderSide(color: colors.outlineVariant),
                    ),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceAround,
                    children: [
                      for (var i = 0; i < items.length; i++)
                        Semantics(
                          selected: i == selectedIndex,
                          child: IconButton(
                            style: itemStyle,
                            isSelected: i == selectedIndex,
                            tooltip: items[i].label,
                            icon: BadgedIcon(
                              icon: items[i].icon,
                              count: items[i].badgeCount,
                            ),
                            selectedIcon: BadgedIcon(
                              icon: items[i].selectedIcon,
                              count: items[i].badgeCount,
                            ),
                            onPressed: () => onSelect(items[i]),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: AppSpacing.groupInner),
              IconButton.filled(
                style: IconButton.styleFrom(
                  minimumSize: const Size.square(AppSizes.touchTarget),
                ),
                tooltip: primaryAction.label,
                icon: Icon(primaryAction.icon),
                onPressed: () => onSelect(primaryAction),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
