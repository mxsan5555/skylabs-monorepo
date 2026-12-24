import 'package:flutter/material.dart';

import '../../core/app_strings.dart';

/// A driver as a customer sees them in search and on a profile.
class DriverListing {
  const DriverListing({
    required this.name,
    required this.rating,
    required this.ratingCount,
    required this.years,
    required this.trips,
    required this.km,
    required this.vehicles,
    required this.languages,
    this.online = false,
    this.estimate,
  });

  final String name;
  final String rating;
  final int ratingCount;
  final int years;
  final int trips;
  final String km;
  final List<String> vehicles;
  final List<String> languages;
  final bool online;

  /// Estimated fare for the customer's trip, where one is known.
  final int? estimate;

  String get firstName => name.split(' ').first;
}

enum BookingStatus { onTheWay, confirmed, paymentDue, completed, cancelled }

class BookingSummary {
  const BookingSummary({
    required this.driver,
    required this.when,
    required this.route,
    required this.amount,
    required this.status,
  });

  final String driver;
  final String when;
  final String route;
  final int amount;
  final BookingStatus status;
}

class NotificationItem {
  const NotificationItem(
    this.icon,
    this.title,
    this.when, {
    this.unread = false,
  });

  final IconData icon;
  final String title;
  final String when;
  final bool unread;
}

enum CustomerPaymentState { paid, refund, failed }

class CustomerPayment {
  const CustomerPayment(this.title, this.method, this.amount, this.state);

  final String title;
  final String method;
  final int amount;
  final CustomerPaymentState state;
}

/// Sample data for the static customer screens; replaced by the API.
abstract final class CustomerDemo {
  static const city = 'Pune';
  static const home = 'Home, Baner, Pune';
  static const homeShort = 'Home, Baner';
  static const drop = 'Hinjewadi';
  static const near = 'Baner, Pune';
  static const resultCount = 24;
  static const activeFilters = ['Right now', 'Hindi', 'Sedan'];
  static const arrivingMinutes = 8;
  static const pickupCode = '4829';
  static const bookingWhen = 'Mon 22 Dec, 9:00 AM';
  static const route = 'Home, Baner → Hinjewadi';
  static const driverPhone = '+91 98230 11223';
  static const driverStreet = 'Baner Rd';
  static const vehicleSummary = 'Sedan, Manual';
  static const requestSecondsLeft = 252;
  static const requestWindowSeconds = 300;
  static const freeWaitSeconds = 220;
  static const minutesRemaining = 32;
  static const waitMinutes = 15;
  static const freeCancelWindow = '1 hr';
  static const about =
      'Calm and punctual driver based in Baner, Pune. Experienced with '
      'highway drives, corporate commutes, and automatic or manual sedans.';
  static const works = [
    (Icons.wb_sunny_outlined, 'Morning and day shifts'),
    (Icons.schedule, 'Hourly and daily'),
    (Icons.route, 'One way and round trip'),
    (Icons.map_outlined, 'Maharashtra and Goa'),
  ];
  static const reviews = [
    ('Ananya', 5, 'Reached 10 minutes early and drove smoothly.'),
    ('Karan', 5, 'Very polite and knows Pune traffic routes well.'),
  ];

  static const suresh = DriverListing(
    name: 'Suresh K',
    rating: '4.7',
    ratingCount: 120,
    years: 8,
    trips: 320,
    km: '2.1',
    vehicles: ['Sedan', 'SUV', 'Manual'],
    languages: ['Hindi', 'English'],
    online: true,
  );

  static const drivers = [
    suresh,
    DriverListing(
      name: 'Vikram S',
      rating: '4.8',
      ratingCount: 94,
      years: 10,
      trips: 210,
      km: '4.2',
      vehicles: ['Sedan', 'SUV'],
      languages: ['Hindi', 'Marathi'],
      estimate: 1250,
    ),
    DriverListing(
      name: 'Arjun M',
      rating: '4.6',
      ratingCount: 78,
      years: 6,
      trips: 165,
      km: '4.2',
      vehicles: ['Sedan', 'Manual'],
      languages: ['Hindi', 'English'],
      estimate: 1180,
    ),
    DriverListing(
      name: 'Manoj P',
      rating: '4.7',
      ratingCount: 105,
      years: 7,
      trips: 240,
      km: '4.2',
      vehicles: ['Sedan', 'SUV'],
      languages: ['Hindi', 'English'],
    ),
  ];

  /// Estimate on the booking form.
  static const estimateLines = [
    (AppStrings.baseFare, 300),
    (AppStrings.distance, 600),
    (AppStrings.time, 240),
    (AppStrings.gst, 60),
  ];

  /// Final fare after the trip.
  static const finalLines = [
    (AppStrings.baseFare, 1100),
    (AppStrings.waitCharge, 60),
    (AppStrings.platformFee, 100),
  ];

  static const timeline = [
    ('Requested', '8:15 AM'),
    ('Accepted', '8:17 AM'),
    ('Arrived', '8:56 AM'),
    ('Started', '9:01 AM'),
    ('Completed', '9:48 AM'),
  ];

  static const upcoming = [
    BookingSummary(
      driver: 'Suresh K',
      when: 'Mon 22 Dec, 9:00 AM',
      route: 'Home, Baner → Hinjewadi',
      amount: 1200,
      status: BookingStatus.onTheWay,
    ),
    BookingSummary(
      driver: 'Vikram S',
      when: 'Tue 23 Dec, 6:30 PM',
      route: 'Kothrud → Pune Airport',
      amount: 850,
      status: BookingStatus.confirmed,
    ),
    BookingSummary(
      driver: 'Arjun M',
      when: 'Fri 19 Dec, 11:00 AM',
      route: 'Viman Nagar → Koregaon Park',
      amount: 1260,
      status: BookingStatus.paymentDue,
    ),
  ];

  static const past = [
    BookingSummary(
      driver: 'Suresh K',
      when: 'Fri 5 Dec, 10:00 AM',
      route: 'Home, Baner → Shivajinagar',
      amount: 950,
      status: BookingStatus.completed,
    ),
    BookingSummary(
      driver: 'Vikram S',
      when: 'Sun 14 Dec, 7:00 PM',
      route: 'Kothrud → Pune Station',
      amount: 300,
      status: BookingStatus.cancelled,
    ),
  ];

  static const notifications = [
    NotificationItem(
      Icons.check_circle_outline,
      'Suresh accepted your booking',
      '2 min ago',
      unread: true,
    ),
    NotificationItem(
      Icons.directions_car_outlined,
      'Suresh is 8 min away',
      '10 min ago',
      unread: true,
    ),
    NotificationItem(
      Icons.star_outline,
      'Rate your trip with Arjun',
      'Fri, 19 Dec',
    ),
    NotificationItem(
      Icons.receipt_long_outlined,
      'Payment of ₹ 850 received',
      'Wed, 17 Dec',
    ),
    NotificationItem(
      Icons.waving_hand_outlined,
      'Welcome to mera-driver',
      'Mon, 15 Dec',
    ),
  ];

  static const payments = [
    CustomerPayment(
      'Trip with Suresh, 22 Dec',
      'UPI',
      1260,
      CustomerPaymentState.paid,
    ),
    CustomerPayment(
      'Trip with Vikram, 18 Dec',
      'Card',
      850,
      CustomerPaymentState.paid,
    ),
    CustomerPayment(
      'Cancellation refund, 14 Dec',
      'UPI',
      300,
      CustomerPaymentState.refund,
    ),
    CustomerPayment(
      'Trip with Arjun, 10 Dec',
      'UPI',
      1100,
      CustomerPaymentState.failed,
    ),
    CustomerPayment(
      'Trip with Suresh, 5 Dec',
      'Cash on hand',
      950,
      CustomerPaymentState.paid,
    ),
  ];

  static const addresses = [
    (Icons.home_outlined, 'Home', 'Baner, Pune'),
    (Icons.work_outline, 'Office', 'Hinjewadi Phase 2'),
  ];
}
