import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:meradriver/core/app_strings.dart';
import 'package:meradriver/features/customer/customer_demo.dart';
import 'package:meradriver/features/customer/screens/booking_confirmed_screen.dart';
import 'package:meradriver/features/customer/screens/booking_detail_screen.dart';
import 'package:meradriver/features/customer/screens/booking_request_screen.dart';
import 'package:meradriver/features/customer/screens/cancel_booking_screen.dart';
import 'package:meradriver/features/customer/screens/customer_account_screen.dart';
import 'package:meradriver/features/customer/screens/customer_home_screen.dart';
import 'package:meradriver/features/customer/screens/customer_support_screen.dart';
import 'package:meradriver/features/customer/screens/customer_trip_screen.dart';
import 'package:meradriver/features/customer/screens/driver_profile_screen.dart';
import 'package:meradriver/features/customer/screens/my_bookings_screen.dart';
import 'package:meradriver/features/customer/screens/notifications_screen.dart';
import 'package:meradriver/features/customer/screens/payment_history_screen.dart';
import 'package:meradriver/features/customer/screens/rate_driver_screen.dart';
import 'package:meradriver/features/customer/screens/request_declined_screen.dart';
import 'package:meradriver/features/customer/screens/request_waiting_screen.dart';
import 'package:meradriver/features/customer/screens/search_filters_screen.dart';
import 'package:meradriver/features/customer/screens/search_results_screen.dart';
import 'package:meradriver/features/customer/screens/trip_complete_screen.dart';
import 'package:meradriver/features/customer/widgets/driver_summary_card.dart';

import '../../helpers.dart';

FilledButton _button(WidgetTester tester, String label) =>
    tester.widget<FilledButton>(find.widgetWithText(FilledButton, label));

void main() {
  const suresh = CustomerDemo.suresh;

  testWidgets('Home: active booking, search, quick filters, drivers', (
    tester,
  ) async {
    await pumpScreen(tester, const CustomerHomeScreen());

    expect(find.text(suresh.name), findsWidgets);
    expect(find.text(AppStrings.findDriverNearYou), findsOneWidget);
    expect(find.byType(ActionChip), findsNWidgets(5));
    expect(find.byType(DriverSummaryCard), findsNWidgets(3));
  });

  testWidgets('Filters: reset restores the defaults', (tester) async {
    await pumpScreen(tester, const SearchFiltersScreen());

    final day = find.widgetWithText(FilterChip, 'Day');
    await tester.ensureVisible(day);
    await tester.tap(day);
    await tester.pump();
    expect(tester.widget<FilterChip>(day).selected, isTrue);

    await tester.tap(find.text(AppStrings.reset));
    await tester.pump();
    expect(tester.widget<FilterChip>(day).selected, isFalse);
    expect(
      find.text(AppStrings.showDrivers(CustomerDemo.resultCount)),
      findsOneWidget,
    );
  });

  testWidgets('Results: filter chips remove, drivers listed', (tester) async {
    await pumpScreen(tester, const SearchResultsScreen());

    expect(find.byType(InputChip), findsNWidgets(3));
    await tester.tap(find.byTooltip('Delete').first);
    await tester.pump();
    expect(find.byType(InputChip), findsNWidgets(2));
    expect(
      find.byType(DriverSummaryCard),
      findsNWidgets(CustomerDemo.drivers.length),
    );
  });

  testWidgets('Profile: about expands, book button', (tester) async {
    await pumpScreen(tester, const DriverProfileScreen());

    expect(find.text(AppStrings.kycVerified), findsOneWidget);
    await tester.tap(find.text(AppStrings.showMore));
    await tester.pump();
    expect(find.text(AppStrings.showLess), findsOneWidget);
    expect(find.text(AppStrings.book(suresh.firstName)), findsOneWidget);
  });

  testWidgets('Booking form: right now hides the date, estimate total', (
    tester,
  ) async {
    await pumpScreen(tester, const BookingRequestScreen());

    expect(find.byIcon(Icons.event), findsOneWidget);
    await tester.tap(find.text(AppStrings.rightNow));
    await tester.pump();
    expect(find.byIcon(Icons.event), findsNothing);

    final total = CustomerDemo.estimateLines.fold(0, (s, l) => s + l.$2);
    expect(find.text(AppStrings.rupees(total)), findsOneWidget);
  });

  testWidgets('Waiting: countdown', (tester) async {
    await pumpScreen(tester, const RequestWaitingScreen());

    expect(find.text(AppStrings.expiresInClock('4:12')), findsOneWidget);
    await tester.pump(const Duration(seconds: 1));
    expect(find.text(AppStrings.expiresInClock('4:11')), findsOneWidget);
  });

  testWidgets('Declined: nearby drivers with price and request', (
    tester,
  ) async {
    await pumpScreen(tester, const RequestDeclinedScreen());

    expect(
      find.text(AppStrings.notAvailable(suresh.firstName)),
      findsOneWidget,
    );
    expect(find.text(AppStrings.sendRequest), findsNWidgets(2));
    expect(find.text(AppStrings.rupees(1250)), findsOneWidget);
  });

  testWidgets('Confirmed: pickup code reads as one value', (tester) async {
    await pumpScreen(tester, const BookingConfirmedScreen());

    expect(find.text(AppStrings.accepted(suresh.firstName)), findsOneWidget);
    expect(
      find.bySemanticsLabel(RegExp('${AppStrings.pickupCode} 4 8 2 9')),
      findsOneWidget,
    );
  });

  testWidgets('Live trip: each stage shows its own headline', (tester) async {
    await pumpScreen(tester, const CustomerTripScreen());
    expect(
      find.text(AppStrings.arrivingIn(CustomerDemo.arrivingMinutes)),
      findsOneWidget,
    );

    await pumpScreen(
      tester,
      const CustomerTripScreen(stage: CustomerTripStage.arrived),
    );
    await tester.pump(const Duration(seconds: 1));
    expect(find.text(AppStrings.freeWaitLeft('3:39')), findsOneWidget);

    await pumpScreen(
      tester,
      const CustomerTripScreen(stage: CustomerTripStage.inProgress),
    );
    expect(find.text(AppStrings.headingTo(CustomerDemo.drop)), findsOneWidget);
  });

  testWidgets('Trip complete: total, payment choice', (tester) async {
    await pumpScreen(tester, const TripCompleteScreen());

    expect(find.text(AppStrings.pay(AppStrings.rupees(1260))), findsOneWidget);
    await tester.tap(find.text(AppStrings.cashOnHand));
    await tester.pump();
    final cash = tester.widget<RadioListTile<PayMethod>>(
      find.widgetWithText(RadioListTile<PayMethod>, AppStrings.cashOnHand),
    );
    expect(cash.value, PayMethod.cash);
  });

  testWidgets('Rate: Submit waits for a star', (tester) async {
    await pumpScreen(tester, const RateDriverScreen());

    expect(_button(tester, AppStrings.submit).onPressed, isNull);
    await tester.tap(find.byTooltip(AppStrings.starButton(4)));
    await tester.pump();
    expect(_button(tester, AppStrings.submit).onPressed, isNotNull);
  });

  testWidgets('Cancel: reasons and both actions', (tester) async {
    await pumpScreen(tester, const CancelBookingScreen());

    expect(
      find.byType(RadioListTile<String>),
      findsNWidgets(AppStrings.cancelReasons.length),
    );
    expect(find.text(AppStrings.yesCancel), findsOneWidget);
    expect(find.text(AppStrings.keepBooking), findsOneWidget);
  });

  testWidgets('My bookings: status chips; empty shows the empty state', (
    tester,
  ) async {
    await pumpScreen(tester, const MyBookingsScreen());
    expect(find.byType(BookingCard), findsNWidgets(3));
    expect(find.text(AppStrings.paymentDue), findsOneWidget);

    await pumpScreen(tester, const MyBookingsScreen(upcoming: [], past: []));
    expect(find.text(AppStrings.noBookingsTitle), findsOneWidget);
  });

  testWidgets('Booking detail: pay the total', (tester) async {
    await pumpScreen(tester, const BookingDetailScreen());
    expect(find.text(AppStrings.pay(AppStrings.rupees(1260))), findsOneWidget);
    expect(find.text(AppStrings.paymentDue), findsOneWidget);
  });

  testWidgets('Notifications: mark all read clears the dots', (tester) async {
    await pumpScreen(tester, const NotificationsScreen());

    expect(find.byType(Badge), findsNWidgets(2));
    await tester.tap(find.text(AppStrings.markAllRead));
    await tester.pump();
    expect(find.byType(Badge), findsNothing);
  });

  testWidgets('Payments: refunds filter', (tester) async {
    await pumpScreen(tester, const PaymentHistoryScreen());

    expect(find.text(AppStrings.failed), findsOneWidget);
    await tester.tap(find.text(AppStrings.refunds));
    await tester.pump();
    expect(find.text(AppStrings.plusRupees(300)), findsOneWidget);
    expect(find.text(AppStrings.failed), findsNothing);
  });

  testWidgets('Account and support', (tester) async {
    await pumpScreen(tester, const CustomerAccountScreen());
    expect(find.text(AppStrings.savedAddresses), findsOneWidget);
    expect(find.text(AppStrings.switchToDriver), findsOneWidget);

    await pumpScreen(tester, const CustomerSupportScreen());
    expect(find.text(AppStrings.callSafetyLine), findsOneWidget);
    final (question, answer) = AppStrings.customerFaqs.first;
    await tester.ensureVisible(find.text(question));
    await tester.tap(find.text(question));
    await tester.pumpAndSettle();
    expect(find.text(answer), findsOneWidget);
  });

  group('every customer screen, every size class, light and dark', () {
    final screens = <String, Widget>{
      'home': const CustomerHomeScreen(),
      'filters': const SearchFiltersScreen(),
      'results': const SearchResultsScreen(),
      'profile': const DriverProfileScreen(),
      'booking': const BookingRequestScreen(),
      'waiting': const RequestWaitingScreen(),
      'declined': const RequestDeclinedScreen(),
      'confirmed': const BookingConfirmedScreen(),
      for (final s in CustomerTripStage.values)
        'trip ${s.name}': CustomerTripScreen(stage: s),
      'complete': const TripCompleteScreen(),
      'rate': const RateDriverScreen(),
      'cancel': const CancelBookingScreen(),
      'bookings': const MyBookingsScreen(),
      'detail': const BookingDetailScreen(),
      'notifications': const NotificationsScreen(),
      'payments': const PaymentHistoryScreen(),
      'account': const CustomerAccountScreen(),
      'support': const CustomerSupportScreen(),
    };
    for (final entry in screens.entries) {
      for (final width in [360.0, 768.0, 1440.0]) {
        for (final dark in [false, true]) {
          testWidgets('${entry.key} at ${width}dp, dark: $dark', (
            tester,
          ) async {
            // Test glyphs are 14px squares, about twice Roboto's width;
            // scale text to real-font widths (see driver_screens_test).
            tester.platformDispatcher.textScaleFactorTestValue = 0.6;
            addTearDown(
              tester.platformDispatcher.clearTextScaleFactorTestValue,
            );
            await pumpScreen(tester, entry.value, width: width, dark: dark);
            expect(tester.takeException(), isNull);
          });
        }
      }
    }
  });
}
