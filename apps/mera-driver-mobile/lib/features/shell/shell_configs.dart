import 'package:flutter/material.dart';

import '../../core/app_routes.dart';
import '../../core/app_strings.dart';
import '../../core/demo_data.dart';
import '../../shared/widgets/shell/shell_config.dart';

/// Bottom bar and drawer for each role. Destinations without a route point
/// at screens that are not built yet.
abstract final class ShellConfigs {
  static const _signOut = ShellDestination(
    label: AppStrings.signOut,
    icon: Icons.logout,
    route: AppRoutes.signIn,
  );

  static const customer = ShellConfig(
    navigationLabel: AppStrings.customerNavigation,
    navItems: [
      ShellDestination(
        label: AppStrings.home,
        icon: Icons.home_outlined,
        selectedIcon: Icons.home,
        route: AppRoutes.customerHome,
      ),
      ShellDestination(
        label: AppStrings.bookings,
        icon: Icons.calendar_month_outlined,
        selectedIcon: Icons.calendar_month,
        route: AppRoutes.myBookings,
      ),
      ShellDestination(
        label: AppStrings.support,
        route: AppRoutes.customerSupport,
        icon: Icons.support_agent,
      ),
    ],
    primaryAction: ShellDestination(
      label: AppStrings.searchTrip,
      route: AppRoutes.searchFilters,
      icon: Icons.search,
    ),
    user: ShellUser(
      name: DemoData.customerName,
      phone: DemoData.customerPhone,
      roleLabel: AppStrings.roleCustomer,
      roleIcon: Icons.person_outline,
      avatarIcon: Icons.person,
    ),
    drawerSections: [
      ShellDrawerSection(
        items: [
          ShellDestination(
            label: AppStrings.home,
            icon: Icons.home_outlined,
            selectedIcon: Icons.home,
            route: AppRoutes.customerHome,
          ),
          ShellDestination(
            label: AppStrings.myBookings,
            icon: Icons.calendar_month_outlined,
            selectedIcon: Icons.calendar_month,
            route: AppRoutes.myBookings,
          ),
          ShellDestination(
            label: AppStrings.savedPlaces,
            route: AppRoutes.customerAccount,
            icon: Icons.location_on_outlined,
          ),
        ],
      ),
      ShellDrawerSection(
        title: AppStrings.payments,
        items: [
          ShellDestination(
            label: AppStrings.walletAndPayments,
            route: AppRoutes.paymentHistory,
            icon: Icons.account_balance_wallet_outlined,
          ),
          ShellDestination(
            label: AppStrings.offers,
            icon: Icons.local_offer_outlined,
          ),
        ],
      ),
      ShellDrawerSection(
        title: AppStrings.account,
        items: [
          ShellDestination(
            label: AppStrings.accountSettings,
            route: AppRoutes.customerAccount,
            icon: Icons.person_outline,
          ),
          ShellDestination(
            label: AppStrings.helpAndSupport,
            route: AppRoutes.customerSupport,
            icon: Icons.support_agent,
          ),
          ShellDestination(
            label: AppStrings.switchToDriver,
            icon: Icons.directions_car_outlined,
            route: AppRoutes.driverHome,
          ),
        ],
      ),
    ],
    signOut: _signOut,
  );

  static const driver = ShellConfig(
    navigationLabel: AppStrings.driverNavigation,
    navItems: [
      ShellDestination(
        label: AppStrings.home,
        icon: Icons.home_outlined,
        selectedIcon: Icons.home,
        route: AppRoutes.driverHome,
      ),
      ShellDestination(
        label: AppStrings.requests,
        route: AppRoutes.driverRequest,
        icon: Icons.inbox_outlined,
        selectedIcon: Icons.inbox,
        badgeCount: DemoData.openRequests,
      ),
      ShellDestination(
        label: AppStrings.trips,
        route: AppRoutes.driverTrips,
        icon: Icons.directions_car_outlined,
        selectedIcon: Icons.directions_car,
      ),
    ],
    primaryAction: ShellDestination(
      label: AppStrings.earn,
      route: AppRoutes.driverEarnings,
      icon: Icons.currency_rupee,
    ),
    user: ShellUser(
      name: DemoData.driverName,
      phone: DemoData.driverPhone,
      roleLabel: AppStrings.roleDriver,
      roleIcon: Icons.verified_user_outlined,
      avatarIcon: Icons.directions_car,
    ),
    drawerSections: [
      ShellDrawerSection(
        items: [
          ShellDestination(
            label: AppStrings.home,
            icon: Icons.home_outlined,
            selectedIcon: Icons.home,
            route: AppRoutes.driverHome,
          ),
          ShellDestination(
            label: AppStrings.tripRequests,
            route: AppRoutes.driverRequest,
            icon: Icons.inbox_outlined,
            badgeCount: DemoData.openRequests,
          ),
          ShellDestination(
            label: AppStrings.myTrips,
            route: AppRoutes.driverTrips,
            icon: Icons.directions_car_outlined,
          ),
        ],
      ),
      ShellDrawerSection(
        title: AppStrings.earnings,
        items: [
          ShellDestination(
            label: AppStrings.earningsAndPayouts,
            route: AppRoutes.driverEarnings,
            icon: Icons.currency_rupee,
          ),
          ShellDestination(
            label: AppStrings.documentsAndKyc,
            route: AppRoutes.onboardingDocuments,
            icon: Icons.badge_outlined,
          ),
        ],
      ),
      ShellDrawerSection(
        title: AppStrings.account,
        items: [
          ShellDestination(
            label: AppStrings.accountSettings,
            route: AppRoutes.driverAccount,
            icon: Icons.person_outline,
          ),
          ShellDestination(
            label: AppStrings.helpAndSupport,
            route: AppRoutes.driverSupport,
            icon: Icons.support_agent,
          ),
          ShellDestination(
            label: AppStrings.switchToCustomer,
            icon: Icons.swap_horiz,
            route: AppRoutes.customerHome,
          ),
        ],
      ),
    ],
    signOut: _signOut,
  );
}
