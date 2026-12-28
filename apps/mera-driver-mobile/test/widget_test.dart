// Smoke test: the app boots to the splash screen and then routes onward
// without throwing.

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:meradriver/features/main/screens/main_screen.dart';
import 'package:meradriver/main.dart';

void main() {
  testWidgets('Main screen renders the booking home content', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: MainScreen()));
    await tester.pumpAndSettle();

    // Fails if HomeScreen throws during layout (e.g. unbounded stretch).
    expect(find.text('Book a trusted driver, your way'), findsOneWidget);
    expect(find.text('Find drivers'), findsOneWidget);
    expect(find.text('One way'), findsOneWidget);
  });

  testWidgets('App boots and routes past splash', (WidgetTester tester) async {
    await tester.pumpWidget(const MyApp());

    // Splash renders inside the router-backed MaterialApp.
    expect(find.byType(MaterialApp), findsOneWidget);

    // Advance past the 2s splash delay and settle the navigation.
    await tester.pump(const Duration(seconds: 2));
    await tester.pumpAndSettle();

    // Intro screen exposes a Skip action once splash completes.
    expect(find.text('Skip'), findsOneWidget);
  });
}
