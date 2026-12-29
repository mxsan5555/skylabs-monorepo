import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/app_routes.dart';
import '../../../core/app_strings.dart';
import '../../../core/demo_data.dart';
import '../../auth/screens/sign_in_screen.dart';
import '../../auth/screens/verify_code_screen.dart';
import '../../customer/screens/customer_home_screen.dart';
import '../../customer/screens/my_bookings_screen.dart';
import '../../customer/screens/search_filters_screen.dart';
import '../../customer/screens/search_results_screen.dart';
import '../../customer/screens/driver_profile_screen.dart';
import '../../customer/screens/booking_request_screen.dart';
import '../../customer/screens/request_waiting_screen.dart';
import '../../customer/screens/request_declined_screen.dart';
import '../../customer/screens/booking_confirmed_screen.dart';
import '../../customer/screens/customer_trip_screen.dart';
import '../../customer/screens/trip_complete_screen.dart';
import '../../customer/screens/rate_driver_screen.dart';
import '../../customer/screens/cancel_booking_screen.dart';
import '../../customer/screens/booking_detail_screen.dart';
import '../../customer/screens/notifications_screen.dart';
import '../../customer/screens/payment_history_screen.dart';
import '../../customer/screens/customer_account_screen.dart';
import '../../customer/screens/customer_support_screen.dart';
import '../../customer/customer_demo.dart';
import '../../driver/screens/driver_home_screen.dart';
import '../../driver/screens/incoming_request_screen.dart';
import '../../driver/screens/active_trip_screen.dart';
import '../../driver/screens/job_detail_screen.dart';
import '../../driver/screens/trips_screen.dart';
import '../../driver/screens/earnings_screen.dart';
import '../../driver/screens/driver_account_screen.dart';
import '../../driver/screens/driver_support_screen.dart';
import '../../driver_onboarding/screens/documents_screen.dart';
import '../../driver_onboarding/screens/fee_and_consent_screen.dart';
import '../../driver_onboarding/screens/job_preferences_screen.dart';
import '../../driver_onboarding/screens/kyc_status_screen.dart';
import '../../driver_onboarding/screens/personal_details_screen.dart';

class _Entry {
  const _Entry(this.title, this.builder);

  final String title;
  final WidgetBuilder builder;
}

/// Debug-only index of every Stitch screen and state, to compare the
/// Flutter build with docs/mera-driver/screens/design.
class DesignGalleryScreen extends StatelessWidget {
  const DesignGalleryScreen({super.key});

  static final _sections = <String, List<_Entry>>{
    AppStrings.galleryShell: [
      _Entry(AppStrings.galleryCustomerHome, (_) => const CustomerHomeScreen()),
      _Entry(AppStrings.galleryDriverHome, (_) => const DriverHomeScreen()),
      _Entry(
        AppStrings.galleryEmptyState,
        (_) => const MyBookingsScreen(upcoming: [], past: []),
      ),
      _Entry(
        AppStrings.galleryCustomerDrawer,
        (_) => const CustomerHomeScreen(openDrawerOnStart: true),
      ),
      _Entry(
        AppStrings.galleryDriverDrawer,
        (_) => const DriverHomeScreen(openDrawerOnStart: true),
      ),
    ],
    AppStrings.gallerySignIn: [
      _Entry(AppStrings.gallerySignInDefault, (_) => const SignInScreen()),
      _Entry(
        AppStrings.gallerySignInError,
        (_) => const SignInScreen(
          initialValue: DemoData.invalidMobile,
          showErrorOnStart: true,
        ),
      ),
      _Entry(
        AppStrings.galleryVerify,
        (_) => const VerifyCodeScreen(contact: DemoData.customerPhone),
      ),
      _Entry(
        AppStrings.galleryVerifyIncorrect,
        (_) => const VerifyCodeScreen(
          contact: DemoData.customerPhone,
          initialStatus: VerifyCodeStatus.incorrect,
          initialCode: DemoData.incorrectCode,
        ),
      ),
      _Entry(
        AppStrings.galleryVerifyExpired,
        (_) => const VerifyCodeScreen(
          contact: DemoData.customerPhone,
          initialStatus: VerifyCodeStatus.expired,
        ),
      ),
    ],
    AppStrings.galleryOnboarding: [
      _Entry(AppStrings.yourDetails, (_) => const PersonalDetailsScreen()),
      _Entry(AppStrings.documents, (_) => const DocumentsScreen()),
      _Entry(AppStrings.howYouWork, (_) => const JobPreferencesScreen()),
      _Entry(AppStrings.submitApplication, (_) => const FeeAndConsentScreen()),
      for (final status in KycStatus.values)
        _Entry(
          AppStrings.galleryKyc(status.name),
          (_) => KycStatusScreen(status: status),
        ),
    ],
    AppStrings.galleryDriver: [
      _Entry(AppStrings.galleryDriverHome, (_) => const DriverHomeScreen()),
      _Entry(
        AppStrings.galleryDriverOffline,
        (_) => const DriverHomeScreen(initiallyOnline: false),
      ),
      _Entry(AppStrings.newRequest, (_) => const IncomingRequestScreen()),
      for (final status in TripStatus.values)
        _Entry(
          AppStrings.galleryTrip(status.name),
          (_) => ActiveTripScreen(initialStatus: status),
        ),
      _Entry(AppStrings.jobId(DemoData.jobId), (_) => const JobDetailScreen()),
      _Entry(AppStrings.trips, (_) => const TripsScreen()),
      _Entry(AppStrings.earningsTitle, (_) => const EarningsScreen()),
      _Entry(AppStrings.account, (_) => const DriverAccountScreen()),
      _Entry(AppStrings.support, (_) => const DriverSupportScreen()),
    ],
    AppStrings.galleryCustomer: [
      _Entry(AppStrings.galleryCustomerHome, (_) => const CustomerHomeScreen()),
      _Entry(AppStrings.findADriver, (_) => const SearchFiltersScreen()),
      _Entry(
        AppStrings.driversNear(CustomerDemo.city),
        (_) => const SearchResultsScreen(),
      ),
      _Entry(CustomerDemo.suresh.name, (_) => const DriverProfileScreen()),
      _Entry(AppStrings.myBookings, (_) => const MyBookingsScreen()),
      _Entry(CustomerDemo.bookingWhen, (_) => const BookingDetailScreen()),
      _Entry(AppStrings.notifications, (_) => const NotificationsScreen()),
      _Entry(AppStrings.paymentHistory, (_) => const PaymentHistoryScreen()),
      _Entry(AppStrings.account, (_) => const CustomerAccountScreen()),
      _Entry(AppStrings.support, (_) => const CustomerSupportScreen()),
    ],
    AppStrings.galleryCustomerBookings: [
      _Entry(
        AppStrings.book(CustomerDemo.suresh.firstName),
        (_) => const BookingRequestScreen(),
      ),
      _Entry(AppStrings.requestSent, (_) => const RequestWaitingScreen()),
      _Entry(AppStrings.requestDeclined, (_) => const RequestDeclinedScreen()),
      _Entry(
        AppStrings.bookingConfirmed,
        (_) => const BookingConfirmedScreen(),
      ),
      for (final stage in CustomerTripStage.values)
        _Entry(
          AppStrings.galleryLiveTrip(stage.name),
          (_) => CustomerTripScreen(stage: stage),
        ),
      _Entry(AppStrings.tripComplete, (_) => const TripCompleteScreen()),
      _Entry(AppStrings.rateYourTrip, (_) => const RateDriverScreen()),
      _Entry(AppStrings.cancelBookingTitle, (_) => const CancelBookingScreen()),
    ],
  };

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text(AppStrings.galleryTitle)),
      body: ListView(
        children: [
          for (final section in _sections.entries) ...[
            _SectionHeader(section.key, theme),
            for (final entry in section.value)
              ListTile(
                title: Text(entry.title),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.of(
                  context,
                ).push(MaterialPageRoute(builder: entry.builder)),
              ),
          ],
          _SectionHeader(AppStrings.galleryTools, theme),
          ListTile(
            title: const Text(AppStrings.galleryShowcase),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => context.push(AppRoutes.showcase),
          ),
        ],
      ),
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader(this.title, this.theme);

  final String title;
  final ThemeData theme;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
      child: Semantics(
        header: true,
        child: Text(
          title,
          style: theme.textTheme.titleSmall?.copyWith(
            color: theme.colorScheme.primary,
          ),
        ),
      ),
    );
  }
}
