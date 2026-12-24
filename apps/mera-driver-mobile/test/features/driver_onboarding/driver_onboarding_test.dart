import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:meradriver/core/app_strings.dart';
import 'package:meradriver/core/demo_data.dart';
import 'package:meradriver/features/driver_onboarding/onboarding_steps.dart';
import 'package:meradriver/features/driver_onboarding/screens/documents_screen.dart';
import 'package:meradriver/features/driver_onboarding/screens/fee_and_consent_screen.dart';
import 'package:meradriver/features/driver_onboarding/screens/job_preferences_screen.dart';
import 'package:meradriver/features/driver_onboarding/screens/kyc_status_screen.dart';
import 'package:meradriver/features/driver_onboarding/screens/personal_details_screen.dart';

import '../../helpers.dart';

FilledButton _button(WidgetTester tester, String label) =>
    tester.widget<FilledButton>(find.widgetWithText(FilledButton, label));

double _progress(WidgetTester tester) => tester
    .widget<LinearProgressIndicator>(find.byType(LinearProgressIndicator))
    .value!;

void main() {
  group('Your details (step 1)', () {
    testWidgets('lists sections; Next waits for required sections', (
      tester,
    ) async {
      await pumpScreen(tester, const PersonalDetailsScreen());

      expect(
        find.text(AppStrings.stepOf(1, 4, AppStrings.stepDetails)),
        findsOneWidget,
      );
      expect(_progress(tester), 0.25);
      for (final s in PersonalDetailsScreen.defaultSections) {
        expect(find.text(s.label), findsOneWidget);
      }
      expect(_button(tester, AppStrings.nextDocuments).onPressed, isNull);
    });

    testWidgets('all required done enables Next: Documents', (tester) async {
      await pumpScreen(
        tester,
        const PersonalDetailsScreen(
          sections: [
            ChecklistItem(label: 'Personal', required: true, done: true),
            ChecklistItem(label: 'Education'),
          ],
        ),
      );

      await tester.tap(find.text(AppStrings.nextDocuments));
      await tester.pumpAndSettle();
      expect(find.text('route:/driver/onboarding/documents'), findsOneWidget);
    });
  });

  group('Documents (step 2)', () {
    testWidgets('uploaded and missing documents; Next disabled', (
      tester,
    ) async {
      await pumpScreen(tester, const DocumentsScreen());

      expect(_progress(tester), 0.5);
      expect(find.text(AppStrings.uploaded), findsOneWidget);
      expect(find.text(AppStrings.required), findsOneWidget);
      expect(find.widgetWithText(TextButton, AppStrings.add), findsNWidgets(4));
      expect(_button(tester, AppStrings.nextPreferences).onPressed, isNull);
    });
  });

  group('How you want to work (step 3)', () {
    testWidgets('chip groups toggle; no vehicle shows the error', (
      tester,
    ) async {
      await pumpScreen(tester, const JobPreferencesScreen());

      expect(_progress(tester), 0.75);
      expect(find.byType(SwitchListTile), findsOneWidget);
      expect(_button(tester, AppStrings.nextFee).onPressed, isNotNull);

      final car = find.widgetWithText(FilterChip, 'Car');
      await tester.ensureVisible(car);
      await tester.tap(car);
      await tester.pump();

      expect(find.text(AppStrings.pickVehicle), findsOneWidget);
      expect(_button(tester, AppStrings.nextFee).onPressed, isNull);
    });

    testWidgets('Add state picks from a bottom sheet', (tester) async {
      await pumpScreen(tester, const JobPreferencesScreen());

      final add = find.text(AppStrings.addState);
      await tester.ensureVisible(add);
      await tester.tap(add);
      await tester.pumpAndSettle();
      await tester.tap(find.text(DemoData.moreStates.first));
      await tester.pumpAndSettle();

      final chip = tester.widget<FilterChip>(
        find.widgetWithText(FilterChip, DemoData.moreStates.first),
      );
      expect(chip.selected, isTrue);
    });
  });

  group('Submit application (step 4)', () {
    testWidgets('pay button waits for consent', (tester) async {
      await pumpScreen(tester, const FeeAndConsentScreen());
      final pay = AppStrings.payAndSubmit(DemoData.applicationFee);

      expect(_progress(tester), 1);
      expect(
        find.text(AppStrings.rupees(DemoData.applicationFee)),
        findsOneWidget,
      );
      expect(_button(tester, pay).onPressed, isNull);

      await tester.tap(find.byType(Checkbox));
      await tester.pump();
      expect(_button(tester, pay).onPressed, isNotNull);
    });
  });

  group('KYC status', () {
    testWidgets('changes requested lists fixes and the resubmit action', (
      tester,
    ) async {
      await pumpScreen(tester, const KycStatusScreen());

      expect(find.byTooltip(AppStrings.back), findsNothing);
      expect(find.text(AppStrings.kycChangesTitle), findsOneWidget);
      expect(find.text(AppStrings.changesNeeded), findsOneWidget);
      for (final fix in DemoData.kycFixes) {
        expect(find.text(fix), findsOneWidget);
      }
      expect(find.text(AppStrings.fixAndResubmit), findsOneWidget);
      expect(find.text(AppStrings.contactSupport), findsOneWidget);
    });

    testWidgets('approved offers Go to home, no fixes', (tester) async {
      await pumpScreen(
        tester,
        const KycStatusScreen(status: KycStatus.approved),
      );

      expect(find.text(AppStrings.kycApprovedTitle), findsOneWidget);
      expect(find.text(AppStrings.goToHome), findsOneWidget);
      expect(find.text(AppStrings.toFix), findsNothing);
      expect(find.text(AppStrings.fixAndResubmit), findsNothing);
    });
  });

  group('every screen, every size class, light and dark', () {
    final screens = <String, Widget>{
      'details': const PersonalDetailsScreen(),
      'documents': const DocumentsScreen(),
      'preferences': const JobPreferencesScreen(),
      'submit': const FeeAndConsentScreen(),
      for (final s in KycStatus.values)
        'kyc ${s.name}': KycStatusScreen(status: s),
    };
    for (final entry in screens.entries) {
      for (final width in [360.0, 768.0, 1440.0]) {
        for (final dark in [false, true]) {
          testWidgets('${entry.key} at ${width}dp, dark: $dark', (
            tester,
          ) async {
            await pumpScreen(tester, entry.value, width: width, dark: dark);
            expect(tester.takeException(), isNull);
          });
        }
      }
    }
  });
}
