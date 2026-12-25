import 'package:flutter_test/flutter_test.dart';
import 'package:meradriver/core/app_strings.dart';
import 'package:meradriver/main.dart';

import 'helpers.dart';

void main() {
  testWidgets('debug build boots to the design gallery with all 10 screens', (
    tester,
  ) async {
    useStitchFrameSize(tester);

    await tester.pumpWidget(const MyApp());
    await tester.pumpAndSettle();

    expect(find.text(AppStrings.galleryTitle), findsOneWidget);
    for (final title in [
      AppStrings.galleryCustomerHome,
      AppStrings.galleryDriverHome,
      AppStrings.galleryEmptyState,
      AppStrings.galleryCustomerDrawer,
      AppStrings.galleryDriverDrawer,
      AppStrings.gallerySignInDefault,
      AppStrings.gallerySignInError,
      AppStrings.galleryVerify,
      AppStrings.galleryVerifyIncorrect,
      AppStrings.galleryVerifyExpired,
    ]) {
      expect(find.text(title), findsWidgets, reason: title);
    }
  });
}
