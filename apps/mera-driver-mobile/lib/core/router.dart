import 'package:flutter/foundation.dart';
import 'package:go_router/go_router.dart';

import '../features/auth/screens/sign_in_screen.dart';
import '../features/auth/screens/verify_code_screen.dart';
import '../features/customer/screens/customer_home_screen.dart';
import '../features/customer/screens/my_bookings_screen.dart';
import '../features/customer/screens/search_filters_screen.dart';
import '../features/customer/screens/search_results_screen.dart';
import '../features/customer/screens/driver_profile_screen.dart';
import '../features/customer/screens/booking_request_screen.dart';
import '../features/customer/screens/request_waiting_screen.dart';
import '../features/customer/screens/request_declined_screen.dart';
import '../features/customer/screens/booking_confirmed_screen.dart';
import '../features/customer/screens/customer_trip_screen.dart';
import '../features/customer/screens/trip_complete_screen.dart';
import '../features/customer/screens/rate_driver_screen.dart';
import '../features/customer/screens/cancel_booking_screen.dart';
import '../features/customer/screens/booking_detail_screen.dart';
import '../features/customer/screens/notifications_screen.dart';
import '../features/customer/screens/payment_history_screen.dart';
import '../features/customer/screens/customer_account_screen.dart';
import '../features/customer/screens/customer_support_screen.dart';
import '../features/driver/screens/driver_home_screen.dart';
import '../features/driver/screens/incoming_request_screen.dart';
import '../features/driver/screens/active_trip_screen.dart';
import '../features/driver/screens/job_detail_screen.dart';
import '../features/driver/screens/trips_screen.dart';
import '../features/driver/screens/earnings_screen.dart';
import '../features/driver/screens/driver_account_screen.dart';
import '../features/driver/screens/driver_support_screen.dart';
import '../features/driver_onboarding/screens/documents_screen.dart';
import '../features/driver_onboarding/screens/fee_and_consent_screen.dart';
import '../features/driver_onboarding/screens/job_preferences_screen.dart';
import '../features/driver_onboarding/screens/kyc_status_screen.dart';
import '../features/driver_onboarding/screens/personal_details_screen.dart';
import '../features/gallery/screens/design_gallery_screen.dart';
import '../features/showcase/screens/showcase_screen.dart';
import 'app_routes.dart';
import 'demo_data.dart';

GoRouter createRouter() => GoRouter(
  // Debug builds open the design gallery to review screens against Stitch.
  initialLocation: kReleaseMode ? AppRoutes.signIn : AppRoutes.designGallery,
  routes: [
    GoRoute(path: AppRoutes.signIn, builder: (_, _) => const SignInScreen()),
    GoRoute(
      path: AppRoutes.verifyCode,
      builder: (_, state) => VerifyCodeScreen(
        contact: state.extra as String? ?? DemoData.customerPhone,
      ),
    ),
    GoRoute(
      path: AppRoutes.customerHome,
      builder: (_, _) => const CustomerHomeScreen(),
    ),
    GoRoute(
      path: AppRoutes.myBookings,
      builder: (_, _) => const MyBookingsScreen(),
    ),
    GoRoute(
      path: AppRoutes.driverHome,
      builder: (_, _) => const DriverHomeScreen(),
    ),
    GoRoute(
      path: AppRoutes.onboardingDetails,
      builder: (_, _) => const PersonalDetailsScreen(),
    ),
    GoRoute(
      path: AppRoutes.onboardingDocuments,
      builder: (_, _) => const DocumentsScreen(),
    ),
    GoRoute(
      path: AppRoutes.onboardingPreferences,
      builder: (_, _) => const JobPreferencesScreen(),
    ),
    GoRoute(
      path: AppRoutes.onboardingSubmit,
      builder: (_, _) => const FeeAndConsentScreen(),
    ),
    GoRoute(
      path: AppRoutes.kycStatus,
      builder: (_, _) => const KycStatusScreen(),
    ),
    GoRoute(
      path: AppRoutes.driverRequest,
      builder: (_, _) => const IncomingRequestScreen(),
    ),
    GoRoute(
      path: AppRoutes.activeTrip,
      builder: (_, _) => const ActiveTripScreen(),
    ),
    GoRoute(
      path: AppRoutes.jobDetail,
      builder: (_, _) => const JobDetailScreen(),
    ),
    GoRoute(
      path: AppRoutes.driverTrips,
      builder: (_, _) => const TripsScreen(),
    ),
    GoRoute(
      path: AppRoutes.driverEarnings,
      builder: (_, _) => const EarningsScreen(),
    ),
    GoRoute(
      path: AppRoutes.driverAccount,
      builder: (_, _) => const DriverAccountScreen(),
    ),
    GoRoute(
      path: AppRoutes.driverSupport,
      builder: (_, _) => const DriverSupportScreen(),
    ),
    GoRoute(
      path: AppRoutes.searchFilters,
      builder: (_, _) => const SearchFiltersScreen(),
    ),
    GoRoute(
      path: AppRoutes.searchResults,
      builder: (_, _) => const SearchResultsScreen(),
    ),
    GoRoute(
      path: AppRoutes.driverProfile,
      builder: (_, _) => const DriverProfileScreen(),
    ),
    GoRoute(
      path: AppRoutes.bookingRequest,
      builder: (_, _) => const BookingRequestScreen(),
    ),
    GoRoute(
      path: AppRoutes.requestWaiting,
      builder: (_, _) => const RequestWaitingScreen(),
    ),
    GoRoute(
      path: AppRoutes.requestDeclined,
      builder: (_, _) => const RequestDeclinedScreen(),
    ),
    GoRoute(
      path: AppRoutes.bookingConfirmed,
      builder: (_, _) => const BookingConfirmedScreen(),
    ),
    GoRoute(
      path: AppRoutes.customerTrip,
      builder: (_, _) => const CustomerTripScreen(),
    ),
    GoRoute(
      path: AppRoutes.tripComplete,
      builder: (_, _) => const TripCompleteScreen(),
    ),
    GoRoute(
      path: AppRoutes.rateDriver,
      builder: (_, _) => const RateDriverScreen(),
    ),
    GoRoute(
      path: AppRoutes.cancelBooking,
      builder: (_, _) => const CancelBookingScreen(),
    ),
    GoRoute(
      path: AppRoutes.bookingDetail,
      builder: (_, _) => const BookingDetailScreen(),
    ),
    GoRoute(
      path: AppRoutes.notifications,
      builder: (_, _) => const NotificationsScreen(),
    ),
    GoRoute(
      path: AppRoutes.paymentHistory,
      builder: (_, _) => const PaymentHistoryScreen(),
    ),
    GoRoute(
      path: AppRoutes.customerAccount,
      builder: (_, _) => const CustomerAccountScreen(),
    ),
    GoRoute(
      path: AppRoutes.customerSupport,
      builder: (_, _) => const CustomerSupportScreen(),
    ),
    if (!kReleaseMode) ...[
      GoRoute(
        path: AppRoutes.designGallery,
        builder: (_, _) => const DesignGalleryScreen(),
      ),
      GoRoute(
        path: AppRoutes.showcase,
        builder: (_, _) => const ShowcaseScreen(),
      ),
    ],
  ],
);

final router = createRouter();
