import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:meradriver/core/app_strings.dart';
import 'package:meradriver/core/demo_data.dart';
import 'package:meradriver/core/format.dart';
import 'package:meradriver/features/driver/screens/active_trip_screen.dart';
import 'package:meradriver/features/driver/screens/driver_account_screen.dart';
import 'package:meradriver/features/driver/screens/driver_home_screen.dart';
import 'package:meradriver/features/driver/screens/driver_support_screen.dart';
import 'package:meradriver/features/driver/screens/earnings_screen.dart';
import 'package:meradriver/features/driver/screens/incoming_request_screen.dart';
import 'package:meradriver/features/driver/screens/job_detail_screen.dart';
import 'package:meradriver/features/driver/screens/trips_screen.dart';
import 'package:meradriver/features/driver/trip_summary.dart';

import '../../helpers.dart';

FilledButton _button(WidgetTester tester, String label) =>
    tester.widget<FilledButton>(find.widgetWithText(FilledButton, label));

void main() {
  test('Indian grouping and clock format', () {
    expect(groupIndian(980), '980');
    expect(groupIndian(2340), '2,340');
    expect(groupIndian(12480), '12,480');
    expect(groupIndian(100000), '1,00,000');
    expect(formatClock(522), '8:42');
    expect(AppStrings.rupees(12480), '₹ 12,480');
  });

  group('Driver home', () {
    testWidgets('online: requests card, today stats, next job', (tester) async {
      await pumpScreen(tester, const DriverHomeScreen());

      expect(
        find.text(AppStrings.helloName(DemoData.driverFirstName)),
        findsOneWidget,
      );
      expect(find.text(AppStrings.youAreOnline), findsOneWidget);
      expect(find.text(AppStrings.takeRightNowJobs), findsOneWidget);
      expect(find.text(AppStrings.newRequests(2)), findsOneWidget);
      expect(
        find.text(AppStrings.rupees(DemoData.todayEarned)),
        findsOneWidget,
      );
    });

    testWidgets('going offline hides right-now and requests', (tester) async {
      await pumpScreen(tester, const DriverHomeScreen());

      await tester.tap(find.text(AppStrings.youAreOnline));
      await tester.pump();

      expect(find.text(AppStrings.youAreOffline), findsOneWidget);
      expect(find.text(AppStrings.takeRightNowJobs), findsNothing);
      expect(find.text(AppStrings.viewRequests), findsNothing);
    });
  });

  group('New request', () {
    testWidgets('timer, fare and Accept / Decline', (tester) async {
      await pumpScreen(tester, const IncomingRequestScreen());

      expect(find.text(AppStrings.answerWithin('8:42')), findsOneWidget);
      await tester.pump(const Duration(seconds: 1));
      expect(find.text(AppStrings.answerWithin('8:41')), findsOneWidget);
      expect(
        find.text(AppStrings.rupees(DemoData.requestEarning)),
        findsOneWidget,
      );
      expect(_button(tester, AppStrings.accept).onPressed, isNotNull);

      await tester.tap(find.text(AppStrings.decline));
      await tester.pumpAndSettle();
      expect(find.text(AppStrings.declineReasonTitle), findsOneWidget);
    });

    testWidgets('an expired request cannot be accepted', (tester) async {
      await pumpScreen(tester, const IncomingRequestScreen(secondsLeft: 0));
      expect(_button(tester, AppStrings.accept).onPressed, isNull);
    });
  });

  group('Active trip', () {
    testWidgets('arrived: code unlocks Verify, then End trip', (tester) async {
      await pumpScreen(tester, const ActiveTripScreen());

      expect(
        find.text(AppStrings.askForCode(DemoData.customerFirstName)),
        findsOneWidget,
      );
      expect(find.byType(TextField), findsNWidgets(4));
      expect(_button(tester, AppStrings.verifyAndStart).onPressed, isNull);

      await tester.enterText(find.byType(TextField).first, '1234');
      await tester.pump();
      await tester.ensureVisible(find.text(AppStrings.verifyAndStart));
      await tester.tap(find.text(AppStrings.verifyAndStart));
      await tester.pump();

      expect(find.text(AppStrings.endTrip), findsOneWidget);
    });

    testWidgets('status drives the main action label', (tester) async {
      await pumpScreen(
        tester,
        const ActiveTripScreen(initialStatus: TripStatus.accepted),
      );
      await tester.tap(find.text(AppStrings.startDrivingToPickup));
      await tester.pump();
      expect(find.text(AppStrings.iveArrived), findsOneWidget);
    });
  });

  testWidgets('Job detail: earned = fare minus penalty, rating', (
    tester,
  ) async {
    await pumpScreen(tester, const JobDetailScreen());

    expect(
      find.text(AppStrings.rupees(DemoData.jobFare - DemoData.jobPenalty)),
      findsOneWidget,
    );
    expect(
      find.text(AppStrings.minusRupees(DemoData.jobPenalty)),
      findsOneWidget,
    );
    expect(
      find.bySemanticsLabel(RegExp(AppStrings.starsOutOf(5, 5))),
      findsOneWidget,
    );
    expect(find.text(AppStrings.backToHome), findsOneWidget);
  });

  testWidgets('Trips: tabs with counts, completed cards', (tester) async {
    await pumpScreen(tester, const TripsScreen());

    expect(find.text(AppStrings.completedCount(48)), findsOneWidget);
    expect(find.byType(TripCard), findsNWidgets(DemoTrips.completed.length));
    expect(find.text(AppStrings.penalty), findsOneWidget);

    await tester.tap(find.text(AppStrings.cancelledCount(2)));
    await tester.pumpAndSettle();
    expect(find.text(AppStrings.cancelled), findsNWidgets(2));
  });

  testWidgets('Earnings: period chips, total, payments', (tester) async {
    await pumpScreen(tester, const EarningsScreen());

    final week = tester.widget<ChoiceChip>(
      find.widgetWithText(ChoiceChip, AppStrings.periodWeek),
    );
    expect(week.selected, isTrue);
    expect(find.text(AppStrings.rupees(DemoData.weekTotal)), findsOneWidget);
    expect(find.byType(LinearProgressIndicator), findsNWidgets(7));
    expect(find.text(AppStrings.minusRupees(20)), findsOneWidget);
  });

  testWidgets('Account: identity, alert, lists, sign out', (tester) async {
    await pumpScreen(tester, const DriverAccountScreen());

    expect(find.text(DemoData.driverName), findsOneWidget);
    expect(find.text(AppStrings.kycVerified), findsOneWidget);
    expect(
      find.text(
        AppStrings.expiresIn(DemoData.expiringDocument, DemoData.expiringDays),
      ),
      findsOneWidget,
    );
    await tester.ensureVisible(find.text(AppStrings.signOut));
    expect(find.text(AppStrings.signOut), findsOneWidget);
  });

  testWidgets('Support: topics and expandable questions', (tester) async {
    await pumpScreen(tester, const DriverSupportScreen());

    expect(find.text(AppStrings.topicSafety), findsOneWidget);
    final (question, answer) = AppStrings.faqs.first;
    await tester.ensureVisible(find.text(question));
    await tester.pumpAndSettle();
    await tester.tap(find.text(question));
    await tester.pumpAndSettle();
    expect(find.text(answer), findsOneWidget);
  });

  group('every driver screen, every size class, light and dark', () {
    final screens = <String, Widget>{
      'home': const DriverHomeScreen(),
      'home offline': const DriverHomeScreen(initiallyOnline: false),
      'request': const IncomingRequestScreen(),
      for (final s in TripStatus.values)
        'trip ${s.name}': ActiveTripScreen(initialStatus: s),
      'job': const JobDetailScreen(),
      'trips': const TripsScreen(),
      'earnings': const EarningsScreen(),
      'account': const DriverAccountScreen(),
      'support': const DriverSupportScreen(),
    };
    for (final entry in screens.entries) {
      for (final width in [360.0, 768.0, 1440.0]) {
        for (final dark in [false, true]) {
          testWidgets('${entry.key} at ${width}dp, dark: $dark', (
            tester,
          ) async {
            // The test font draws 14px square glyphs, about twice Roboto's
            // width, so long permanent-drawer labels would overflow only
            // here. Scale text to real-font widths.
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
