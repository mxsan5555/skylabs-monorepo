import 'package:go_router/go_router.dart';
import '../features/splash/screens/splash_screen.dart';
import '../features/intro/screens/intro_screen.dart';
import '../features/auth/screens/sign_in_screen.dart';
import '../features/auth/screens/otp_screen.dart';
import '../features/main/screens/main_screen.dart';
import '../features/location/screens/location_screen.dart';
import '../features/showcase/screens/showcase_screen.dart';

final router = GoRouter(
  initialLocation: '/',
  routes: [
    GoRoute(path: '/', builder: (_, _) => const SplashScreen()),
    GoRoute(path: '/intro', builder: (_, _) => const IntroScreen()),
    GoRoute(path: '/signin', builder: (_, _) => const SignInScreen()),
    GoRoute(
      path: '/otp',
      builder: (_, state) => OtpScreen(contact: state.extra as String),
    ),
    GoRoute(path: '/main', builder: (_, _) => const MainScreen()),
    GoRoute(path: '/location', builder: (_, _) => const LocationScreen()),
    GoRoute(path: '/showcase', builder: (_, _) => const ShowcaseScreen()),
  ],
);
