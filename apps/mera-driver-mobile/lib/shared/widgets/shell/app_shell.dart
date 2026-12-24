import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_strings.dart';
import '../../../core/layout/window_size.dart';
import 'pill_nav_bar.dart';
import 'shell_config.dart';
import 'shell_drawer.dart';
import 'shell_rail.dart';
import 'shell_top_bar.dart';

/// Frame for the main customer and driver screens. [config] decides the
/// role; the window size class decides the navigation (M3 canonical layout):
/// - compact (phone): pill bottom bar + modal drawer (Stitch design)
/// - medium (tablet): navigation rail + modal drawer
/// - expanded and wider (desktop): permanent navigation drawer
class AppShell extends StatefulWidget {
  const AppShell({
    super.key,
    required this.config,
    required this.currentRoute,
    required this.body,
    this.title,
    this.actions,
    this.openDrawerOnStart = false,
  });

  final ShellConfig config;
  final String currentRoute;
  final Widget body;

  /// Screen title in the top bar; without it the bar shows the logo.
  final String? title;

  /// Top bar buttons; defaults to Notifications.
  final List<Widget>? actions;

  /// Opens the modal drawer after the first frame (design review of the
  /// drawer). Ignored where the drawer is permanent.
  final bool openDrawerOnStart;

  @override
  State<AppShell> createState() => _AppShellState();
}

class _AppShellState extends State<AppShell> {
  final _scaffoldKey = GlobalKey<ScaffoldState>();

  @override
  void initState() {
    super.initState();
    if (widget.openDrawerOnStart) {
      WidgetsBinding.instance.addPostFrameCallback(
        (_) => _scaffoldKey.currentState?.openDrawer(),
      );
    }
  }

  void _goTo(ShellDestination destination) {
    final route = destination.route;
    if (route == null || route == widget.currentRoute) return;
    context.go(route);
  }

  void _onDrawerSelect(ShellDestination destination) {
    if (_scaffoldKey.currentState?.isDrawerOpen ?? false) {
      _scaffoldKey.currentState!.closeDrawer();
    }
    _goTo(destination);
  }

  @override
  Widget build(BuildContext context) {
    final config = widget.config;
    final size = WindowSize.of(context);
    final selectedIndex = config.navItems.indexWhere(
      (item) => item.route == widget.currentRoute,
    );
    final drawer = ShellDrawer(
      config: config,
      selectedRoute: widget.currentRoute,
      onSelect: _onDrawerSelect,
    );

    final Widget body = switch (size) {
      WindowSize.compact => widget.body,
      WindowSize.medium => Row(
        children: [
          ShellRail(
            items: config.navItems,
            selectedIndex: selectedIndex,
            primaryAction: config.primaryAction,
            onSelect: _goTo,
          ),
          const VerticalDivider(width: 1),
          Expanded(child: widget.body),
        ],
      ),
      _ => Row(
        children: [
          drawer,
          Expanded(child: widget.body),
        ],
      ),
    };

    return Scaffold(
      key: _scaffoldKey,
      appBar: ShellTopBar(
        onMenu: size.hasPermanentNavigation
            ? null
            : () => _scaffoldKey.currentState?.openDrawer(),
        title: widget.title,
        actions:
            widget.actions ??
            [
              ShellActionButton(
                icon: Icons.notifications_outlined,
                tooltip: AppStrings.notifications,
                onPressed: () {},
              ),
            ],
      ),
      drawer: size.hasPermanentNavigation ? null : drawer,
      body: body,
      bottomNavigationBar: size.isCompact
          ? PillNavBar(
              label: config.navigationLabel,
              items: config.navItems,
              selectedIndex: selectedIndex,
              primaryAction: config.primaryAction,
              onSelect: _goTo,
            )
          : null,
    );
  }
}
