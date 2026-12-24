import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:meradriver/features/showcase/screens/showcase_screen.dart';

import '../../helpers.dart';

void main() {
  testWidgets('showcase lists single and multi segmented buttons', (
    tester,
  ) async {
    await pumpScreen(tester, const ShowcaseScreen(), width: 1024);

    final buttons = find.byType(SegmentedButton<String>);
    await tester.ensureVisible(buttons.first);
    expect(buttons, findsNWidgets(2));

    await tester.tap(find.text('Email'));
    await tester.pump();
    expect(tester.widget<SegmentedButton<String>>(buttons.first).selected, {
      'Email',
    });

    await tester.tap(find.text('Night'));
    await tester.pump();
    expect(tester.widget<SegmentedButton<String>>(buttons.last).selected, {
      'Day',
      'Night',
    });
  });
}
