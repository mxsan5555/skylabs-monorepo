import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:meradriver/core/app_strings.dart';
import 'package:meradriver/features/auth/screens/sign_in_screen.dart';

import '../../helpers.dart';

FilledButton _sendCode(WidgetTester tester) => tester.widget<FilledButton>(
  find.widgetWithText(FilledButton, AppStrings.sendCode),
);

void main() {
  testWidgets('default: mobile selected, empty field, Send code disabled', (
    tester,
  ) async {
    await pumpScreen(tester, const SignInScreen());

    expect(find.text(AppStrings.signInTitle), findsOneWidget);
    expect(find.text(AppStrings.mobileLabel), findsOneWidget);
    expect(find.text(AppStrings.mobileHelper), findsOneWidget);
    expect(find.text(AppStrings.continueWithGoogle), findsOneWidget);
    expect(_sendCode(tester).onPressed, isNull);
  });

  testWidgets('a 10 digit number enables Send code and opens verify', (
    tester,
  ) async {
    await pumpScreen(tester, const SignInScreen());

    await tester.enterText(find.byType(TextField), '9876543210');
    await tester.pump();
    expect(_sendCode(tester).onPressed, isNotNull);

    await tester.tap(find.text(AppStrings.sendCode));
    await tester.pumpAndSettle();
    expect(find.text('route:/verify'), findsOneWidget);
  });

  testWidgets('invalid number shows the error and keeps Send code disabled', (
    tester,
  ) async {
    await pumpScreen(tester, const SignInScreen());

    await tester.enterText(find.byType(TextField), '98765');
    await tester.testTextInput.receiveAction(TextInputAction.done);
    await tester.pump();

    expect(find.text(AppStrings.mobileError), findsOneWidget);
    expect(_sendCode(tester).onPressed, isNull);
  });

  testWidgets('error state renders from the start for design review', (
    tester,
  ) async {
    await pumpScreen(
      tester,
      const SignInScreen(initialValue: '98765', showErrorOnStart: true),
    );
    expect(find.text(AppStrings.mobileError), findsOneWidget);
  });

  testWidgets('Email switches the field to an email address', (tester) async {
    await pumpScreen(tester, const SignInScreen());

    await tester.tap(find.text(AppStrings.email));
    await tester.pump();
    expect(find.text(AppStrings.emailLabel), findsOneWidget);

    await tester.enterText(find.byType(TextField), 'a@b.in');
    await tester.pump();
    expect(_sendCode(tester).onPressed, isNotNull);
  });
}
