import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:meradriver/core/theme/app_theme.dart';

/// Sizes the test view like the 360 x 800 Stitch frames, or to [width]
/// (dp) to test tablet and desktop layouts.
void useStitchFrameSize(WidgetTester tester, {double width = 360}) {
  tester.view
    ..devicePixelRatio = 1
    ..physicalSize = Size(width, 800);
  addTearDown(tester.view.reset);
}

/// Pumps [screen] inside a router-backed app with the real theme, so
/// `context.go` / `context.push` calls work.
Future<void> pumpScreen(
  WidgetTester tester,
  Widget screen, {
  double width = 360,
  bool dark = false,
}) async {
  useStitchFrameSize(tester, width: width);
  final router = GoRouter(
    routes: [
      GoRoute(path: '/', builder: (_, _) => screen),
      GoRoute(
        path: '/:rest(.*)',
        builder: (_, state) => Scaffold(body: Text('route:${state.uri}')),
      ),
    ],
  );
  await tester.pumpWidget(
    MaterialApp.router(
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: dark ? ThemeMode.dark : ThemeMode.light,
      routerConfig: router,
    ),
  );
  await tester.pump();
}
