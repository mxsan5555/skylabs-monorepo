import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:meradriver/core/app_strings.dart';
import 'package:meradriver/core/demo_data.dart';
import 'package:meradriver/features/customer/screens/customer_home_screen.dart';
import 'package:meradriver/features/customer/screens/my_bookings_screen.dart';
import 'package:meradriver/features/driver/screens/driver_home_screen.dart';
import 'package:meradriver/shared/widgets/shell/pill_nav_bar.dart';

import '../../helpers.dart';

/// The test font draws every glyph as a 14px square, so long drawer labels
/// ("Switch to customer mode") overflow the 304dp drawer although they fit
/// in Roboto. Drawer tests shrink text to real-font widths.
Future<void> _openDrawer(WidgetTester tester, Widget screen) async {
  tester.platformDispatcher.textScaleFactorTestValue = 0.6;
  addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
  await pumpScreen(tester, screen);
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('customer shell: top bar, 3 nav items and Search trip', (
    tester,
  ) async {
    await pumpScreen(tester, const CustomerHomeScreen());

    expect(find.byTooltip(AppStrings.openMenu), findsOneWidget);
    expect(find.byTooltip(AppStrings.notifications), findsOneWidget);
    expect(
      find.text(AppStrings.helloName(DemoData.customerName.split(' ').first)),
      findsOneWidget,
    );
    for (final label in [
      AppStrings.home,
      AppStrings.bookings,
      AppStrings.support,
      AppStrings.searchTrip,
    ]) {
      expect(find.byTooltip(label), findsOneWidget);
    }
    final home = tester.widget<IconButton>(
      find.ancestor(
        of: find.byIcon(Icons.home),
        matching: find.byType(IconButton),
      ),
    );
    expect(home.isSelected, isTrue);
  });

  testWidgets('driver shell: Requests carries the open request badge', (
    tester,
  ) async {
    await pumpScreen(tester, const DriverHomeScreen());

    expect(find.byTooltip(AppStrings.requests), findsOneWidget);
    expect(find.byTooltip(AppStrings.earn), findsOneWidget);
    expect(find.text('${DemoData.openRequests}'), findsWidgets);
  });

  testWidgets('customer drawer lists the user, groups and sign out', (
    tester,
  ) async {
    await _openDrawer(
      tester,
      const CustomerHomeScreen(openDrawerOnStart: true),
    );

    for (final text in [
      DemoData.customerName,
      DemoData.customerPhone,
      AppStrings.roleCustomer,
      AppStrings.myBookings,
      AppStrings.savedPlaces,
      AppStrings.payments,
      AppStrings.walletAndPayments,
      AppStrings.offers,
      AppStrings.accountSettings,
      AppStrings.helpAndSupport,
      AppStrings.switchToDriver,
      AppStrings.signOut,
    ]) {
      expect(find.text(text), findsOneWidget, reason: text);
    }
  });

  testWidgets('driver drawer lists driver destinations', (tester) async {
    await _openDrawer(tester, const DriverHomeScreen(openDrawerOnStart: true));

    for (final text in [
      DemoData.driverName,
      AppStrings.roleDriver,
      AppStrings.tripRequests,
      AppStrings.myTrips,
      AppStrings.earningsAndPayouts,
      AppStrings.documentsAndKyc,
      AppStrings.switchToCustomer,
    ]) {
      expect(find.text(text), findsOneWidget, reason: text);
    }
  });

  testWidgets('drawer Switch to driver mode routes to the driver home', (
    tester,
  ) async {
    await _openDrawer(
      tester,
      const CustomerHomeScreen(openDrawerOnStart: true),
    );

    await tester.tap(find.text(AppStrings.switchToDriver));
    await tester.pumpAndSettle();
    expect(find.text('route:/driver'), findsOneWidget);
  });

  testWidgets('tablet (medium): navigation rail, no bottom bar', (
    tester,
  ) async {
    await pumpScreen(tester, const DriverHomeScreen(), width: 700);

    expect(find.byType(NavigationRail), findsOneWidget);
    expect(find.byType(PillNavBar), findsNothing);
    expect(find.byTooltip(AppStrings.openMenu), findsOneWidget);
    expect(find.text(AppStrings.requests), findsOneWidget);
    expect(find.text('${DemoData.openRequests}'), findsWidgets);
  });

  testWidgets('desktop (expanded+): permanent drawer, no menu button', (
    tester,
  ) async {
    tester.platformDispatcher.textScaleFactorTestValue = 0.6;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    await pumpScreen(tester, const CustomerHomeScreen(), width: 1280);

    expect(find.byType(NavigationDrawer), findsOneWidget);
    expect(find.byType(PillNavBar), findsNothing);
    expect(find.byType(NavigationRail), findsNothing);
    expect(find.byTooltip(AppStrings.openMenu), findsNothing);
    expect(find.text(AppStrings.walletAndPayments), findsOneWidget);
  });

  testWidgets('my bookings empty state', (tester) async {
    await pumpScreen(tester, const MyBookingsScreen(upcoming: [], past: []));

    expect(find.text(AppStrings.myBookings), findsOneWidget);
    expect(find.text(AppStrings.noBookingsTitle), findsOneWidget);
    expect(find.text(AppStrings.noBookingsBody), findsOneWidget);
    expect(find.text(AppStrings.findDriver), findsOneWidget);
  });
}
