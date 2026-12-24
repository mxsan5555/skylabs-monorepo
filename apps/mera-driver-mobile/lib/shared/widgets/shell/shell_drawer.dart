import 'package:flutter/material.dart';

import '../../../core/theme/app_tokens.dart';
import 'badged_icon.dart';
import 'shell_config.dart';

/// M3 modal navigation drawer: user header, grouped destinations, sign out.
class ShellDrawer extends StatelessWidget {
  const ShellDrawer({
    super.key,
    required this.config,
    required this.selectedRoute,
    required this.onSelect,
  });

  final ShellConfig config;
  final String selectedRoute;
  final ValueChanged<ShellDestination> onSelect;

  List<ShellDestination> get _destinations => [
    for (final section in config.drawerSections) ...section.items,
    config.signOut,
  ];

  @override
  Widget build(BuildContext context) {
    final destinations = _destinations;
    final selected = destinations.indexWhere((d) => d.route == selectedRoute);

    return NavigationDrawer(
      selectedIndex: selected < 0 ? null : selected,
      onDestinationSelected: (i) => onSelect(destinations[i]),
      children: [
        _DrawerHeader(user: config.user),
        for (final section in config.drawerSections) ...[
          const _DrawerDivider(),
          if (section.title != null) _SectionLabel(section.title!),
          for (final item in section.items) _destination(item),
        ],
        const _DrawerDivider(),
        _destination(config.signOut),
      ],
    );
  }

  NavigationDrawerDestination _destination(ShellDestination item) =>
      NavigationDrawerDestination(
        icon: BadgedIcon(icon: item.icon, count: item.badgeCount),
        selectedIcon: BadgedIcon(
          icon: item.selectedIcon,
          count: item.badgeCount,
        ),
        label: Text(item.label),
      );
}

class _DrawerHeader extends StatelessWidget {
  const _DrawerHeader({required this.user});

  final ShellUser user;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    return Padding(
      padding: const EdgeInsets.fromLTRB(28, AppSpacing.groupGap, 16, 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          CircleAvatar(
            radius: AppSizes.avatar / 2,
            backgroundColor: colors.secondaryContainer,
            foregroundColor: colors.onSecondaryContainer,
            child: Icon(user.avatarIcon),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  user.name,
                  style: theme.textTheme.titleMedium?.copyWith(
                    color: colors.onSurface,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  user.phone,
                  style: theme.textTheme.bodyMedium?.copyWith(
                    color: colors.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 4),
                _RoleTag(label: user.roleLabel, icon: user.roleIcon),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _RoleTag extends StatelessWidget {
  const _RoleTag({required this.label, required this.icon});

  final String label;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    return DecoratedBox(
      decoration: ShapeDecoration(
        color: colors.secondaryContainer,
        shape: const StadiumBorder(),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 2),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 14, color: colors.onSecondaryContainer),
            const SizedBox(width: 4),
            Text(
              label,
              style: theme.textTheme.labelSmall?.copyWith(
                color: colors.onSecondaryContainer,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SectionLabel extends StatelessWidget {
  const _SectionLabel(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(28, AppSpacing.groupInner, 16, 8),
      child: Semantics(
        header: true,
        child: Text(
          text,
          style: theme.textTheme.labelMedium?.copyWith(
            color: theme.colorScheme.onSurfaceVariant,
          ),
        ),
      ),
    );
  }
}

class _DrawerDivider extends StatelessWidget {
  const _DrawerDivider();

  @override
  Widget build(BuildContext context) {
    return const Padding(
      padding: EdgeInsets.symmetric(horizontal: 28),
      child: Divider(),
    );
  }
}
