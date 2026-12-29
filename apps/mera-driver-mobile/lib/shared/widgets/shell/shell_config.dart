import 'package:flutter/material.dart';

/// One place the shell can send the user: a bottom bar icon, the primary
/// action or a drawer item.
class ShellDestination {
  const ShellDestination({
    required this.label,
    required this.icon,
    IconData? selectedIcon,
    this.route,
    this.badgeCount = 0,
  }) : selectedIcon = selectedIcon ?? icon;

  final String label;
  final IconData icon;
  final IconData selectedIcon;

  /// Null until the target screen exists.
  final String? route;
  final int badgeCount;
}

/// A drawer group, with an optional section label above it.
class ShellDrawerSection {
  const ShellDrawerSection({required this.items, this.title});

  final String? title;
  final List<ShellDestination> items;
}

/// Signed-in person shown in the drawer header.
class ShellUser {
  const ShellUser({
    required this.name,
    required this.phone,
    required this.roleLabel,
    required this.roleIcon,
    required this.avatarIcon,
  });

  final String name;
  final String phone;
  final String roleLabel;
  final IconData roleIcon;
  final IconData avatarIcon;
}

/// Everything that differs between the customer and the driver shell.
class ShellConfig {
  const ShellConfig({
    required this.navigationLabel,
    required this.navItems,
    required this.primaryAction,
    required this.user,
    required this.drawerSections,
    required this.signOut,
  });

  final String navigationLabel;
  final List<ShellDestination> navItems;
  final ShellDestination primaryAction;
  final ShellUser user;
  final List<ShellDrawerSection> drawerSections;
  final ShellDestination signOut;
}
