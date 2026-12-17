import 'package:flutter/material.dart';
import '../../home/screens/home_screen.dart';
import '../../services/screens/services_screen.dart';
import '../../activity/screens/activity_screen.dart';
import '../../account/screens/account_screen.dart';

class MainScreen extends StatefulWidget {
  const MainScreen({super.key});

  @override
  State<MainScreen> createState() => _MainScreenState();
}

class _MainScreenState extends State<MainScreen> {
  int _selectedIndex = 0;

  static const _screens = <Widget>[
    HomeScreen(),
    ServicesScreen(),
    ActivityScreen(),
    AccountScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;

    return Scaffold(
      backgroundColor: colorScheme.surface,
      body: SafeArea(
        bottom: false,
        child: IndexedStack(index: _selectedIndex, children: _screens),
      ),
      bottomNavigationBar: _BottomToolbar(
        selectedIndex: _selectedIndex,
        onDestinationSelected: (i) => setState(() => _selectedIndex = i),
        onSearch: () {},
      ),
    );
  }
}

// ── M3 docked toolbar + search FAB ────────────────────────────────────────────

class _BottomToolbar extends StatelessWidget {
  final int selectedIndex;
  final ValueChanged<int> onDestinationSelected;
  final VoidCallback onSearch;

  const _BottomToolbar({
    required this.selectedIndex,
    required this.onDestinationSelected,
    required this.onSearch,
  });

  static const _destinations = [
    (
      icon: Icons.star_border_rounded,
      selectedIcon: Icons.star_rounded,
      label: 'Home',
    ),
    (
      icon: Icons.directions_car_outlined,
      selectedIcon: Icons.directions_car_rounded,
      label: 'Rides',
    ),
    (
      icon: Icons.calendar_today_outlined,
      selectedIcon: Icons.calendar_today_rounded,
      label: 'Activity',
    ),
    (
      icon: Icons.person_outline_rounded,
      selectedIcon: Icons.person_rounded,
      label: 'Account',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;

    return SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
        child: Row(
          children: [
            Expanded(
              child: Material(
                color: colorScheme.surfaceContainerHigh,
                borderRadius: BorderRadius.circular(28),
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 6,
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                    children: List.generate(_destinations.length, (i) {
                      final d = _destinations[i];
                      final selected = selectedIndex == i;
                      return _ToolbarItem(
                        icon: selected ? d.selectedIcon : d.icon,
                        label: d.label,
                        selected: selected,
                        onTap: () => onDestinationSelected(i),
                      );
                    }),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 12),
            FloatingActionButton(
              heroTag: 'home_search_fab',
              onPressed: onSearch,
              elevation: 2,
              tooltip: 'Search',
              child: const Icon(Icons.search),
            ),
          ],
        ),
      ),
    );
  }
}

class _ToolbarItem extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  const _ToolbarItem({
    required this.icon,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;

    return Tooltip(
      message: label,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(24),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            color: selected ? colorScheme.primary : Colors.transparent,
            shape: BoxShape.circle,
          ),
          child: Icon(
            icon,
            size: 24,
            color: selected
                ? colorScheme.onPrimary
                : colorScheme.onSurfaceVariant,
          ),
        ),
      ),
    );
  }
}
