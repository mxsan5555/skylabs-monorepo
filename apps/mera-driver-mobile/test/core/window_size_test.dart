import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:meradriver/core/layout/window_size.dart';
import 'package:meradriver/features/auth/screens/sign_in_screen.dart';

import '../helpers.dart';

void main() {
  test('M3 window size classes by width', () {
    expect(WindowSize.fromWidth(360), WindowSize.compact);
    expect(WindowSize.fromWidth(599), WindowSize.compact);
    expect(WindowSize.fromWidth(600), WindowSize.medium);
    expect(WindowSize.fromWidth(840), WindowSize.expanded);
    expect(WindowSize.fromWidth(1200), WindowSize.large);
    expect(WindowSize.fromWidth(1920), WindowSize.extraLarge);
  });

  for (final width in [360.0, 700.0, 1024.0, 1440.0, 1920.0]) {
    testWidgets('sign-in form takes the size class share of ${width}dp', (
      tester,
    ) async {
      await pumpScreen(tester, const SignInScreen(), width: width);

      final span = WindowSize.fromWidth(width).contentSpan;
      final margin = WindowSize.fromWidth(width).margin;
      final field = tester.getRect(find.byType(TextField));
      expect(field.width, moreOrLessEquals(width * span - 2 * margin));
      expect(field.center.dx, moreOrLessEquals(width / 2));
    });
  }
}
