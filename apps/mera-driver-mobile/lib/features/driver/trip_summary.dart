enum TripState { upcoming, completed, cancelled }

/// One row in the driver's trip list.
class TripSummary {
  const TripSummary({
    required this.state,
    required this.when,
    required this.customer,
    required this.from,
    required this.to,
    required this.amount,
    this.rating,
    this.penalty = false,
  });

  final TripState state;
  final String when;
  final String customer;
  final String from;
  final String to;
  final int amount;
  final int? rating;
  final bool penalty;
}

/// Sample trips for the static screens; replaced by the jobs API.
abstract final class DemoTrips {
  static const upcoming = [
    TripSummary(
      state: TripState.upcoming,
      when: 'Tue 23 Dec, 8:00 AM',
      customer: 'Priya',
      from: 'Baner',
      to: 'Wakad',
      amount: 860,
    ),
  ];

  static const completed = [
    TripSummary(
      state: TripState.completed,
      when: 'Mon 22 Dec, 9:12 AM',
      customer: 'Rohan',
      from: 'Baner',
      to: 'Hinjewadi',
      amount: 980,
      rating: 4,
      penalty: true,
    ),
    TripSummary(
      state: TripState.completed,
      when: 'Sun 21 Dec, 4:30 PM',
      customer: 'Rohan',
      from: 'Baner',
      to: 'Hinjewadi',
      amount: 980,
      rating: 4,
    ),
    TripSummary(
      state: TripState.completed,
      when: 'Sat 20 Dec, 11:15 AM',
      customer: 'Rohan',
      from: 'Baner',
      to: 'Hinjewadi',
      amount: 980,
      rating: 4,
    ),
  ];

  static const cancelled = [
    TripSummary(
      state: TripState.cancelled,
      when: 'Fri 19 Dec, 6:00 PM',
      customer: 'Amit',
      from: 'Aundh',
      to: 'Kothrud',
      amount: 0,
    ),
    TripSummary(
      state: TripState.cancelled,
      when: 'Thu 18 Dec, 10:30 AM',
      customer: 'Neha',
      from: 'Baner',
      to: 'Viman Nagar',
      amount: 0,
    ),
  ];

  /// Totals shown on the tabs (the list holds the latest page only).
  static const totals = (upcoming: 1, completed: 48, cancelled: 2);
}

enum PaymentKind { earning, penalty, payout }

/// One line in the driver's payments list.
class PaymentLine {
  const PaymentLine(this.kind, this.title, this.amount);

  final PaymentKind kind;
  final String title;
  final int amount;
}

/// Sample payments for the static earnings screen.
abstract final class DemoPayments {
  static const week = [
    PaymentLine(PaymentKind.earning, 'Trip with Rohan, 22 Dec', 980),
    PaymentLine(PaymentKind.penalty, 'Late start penalty', 20),
    PaymentLine(PaymentKind.earning, 'Trip with Priya, 21 Dec', 1240),
    PaymentLine(PaymentKind.earning, 'Trip with Amit, 21 Dec', 860),
    PaymentLine(PaymentKind.payout, 'Payout, 20 Dec', 9000),
  ];
}
