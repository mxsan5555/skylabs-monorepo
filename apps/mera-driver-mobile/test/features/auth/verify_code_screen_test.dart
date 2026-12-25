import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:meradriver/core/app_strings.dart';
import 'package:meradriver/features/auth/screens/verify_code_screen.dart';

import '../../helpers.dart';

const _contact = '+91 98xxxxxx21';

FilledButton _primary(WidgetTester tester, String label) =>
    tester.widget<FilledButton>(find.widgetWithText(FilledButton, label));

void main() {
  testWidgets('default: 6 cells, resend countdown, Verify disabled', (
    tester,
  ) async {
    await pumpScreen(tester, const VerifyCodeScreen(contact: _contact));

    expect(find.text(AppStrings.sentTo(_contact)), findsOneWidget);
    expect(find.byType(TextField), findsNWidgets(6));
    expect(find.text(AppStrings.resendIn('0:30')), findsOneWidget);
    expect(_primary(tester, AppStrings.verify).onPressed, isNull);

    await tester.pump(const Duration(seconds: 30));
    expect(find.text(AppStrings.resendCode), findsOneWidget);
  });

  testWidgets('a full code enables Verify', (tester) async {
    await pumpScreen(tester, const VerifyCodeScreen(contact: _contact));

    await tester.enterText(find.byType(TextField).first, '123456');
    await tester.pump();
    expect(_primary(tester, AppStrings.verify).onPressed, isNotNull);
  });

  testWidgets('incorrect code shows attempts left and an enabled resend', (
    tester,
  ) async {
    await pumpScreen(
      tester,
      const VerifyCodeScreen(
        contact: _contact,
        initialStatus: VerifyCodeStatus.incorrect,
        initialCode: '482910',
      ),
    );

    expect(find.text(AppStrings.incorrectCode(2)), findsOneWidget);
    final resend = tester.widget<TextButton>(
      find.widgetWithText(TextButton, AppStrings.resendCode),
    );
    expect(resend.onPressed, isNotNull);
  });

  testWidgets('expired code disables the cells and offers a new OTP', (
    tester,
  ) async {
    await pumpScreen(
      tester,
      const VerifyCodeScreen(
        contact: _contact,
        initialStatus: VerifyCodeStatus.expired,
      ),
    );

    expect(find.text(AppStrings.codeExpiredTitle), findsOneWidget);
    expect(
      tester.widget<TextField>(find.byType(TextField).first).enabled,
      isFalse,
    );

    await tester.tap(find.text(AppStrings.requestNewOtp));
    await tester.pump();
    expect(find.text(AppStrings.codeExpiredTitle), findsNothing);
    expect(find.text(AppStrings.verify), findsOneWidget);
    expect(find.text(AppStrings.resendIn('0:30')), findsOneWidget);
  });
}
