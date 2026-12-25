/// Sample data for the static screens. Replaced by API data once the
/// screens are wired to mera-driver-api.
abstract final class DemoData {
  static const customerName = 'Sandeep Upadhyay';
  static const customerPhone = '+91 98xxxxxx21';
  static const driverName = 'Suresh K';
  static const driverFirstName = 'Suresh';
  static const driverPhone = '+91 98xxxxxx45';
  static const openRequests = 2;
  static const otpAttemptsLeft = 2;
  static const incorrectCode = '482910';
  static const invalidMobile = '98765';

  /// Application fee in rupees (docs/mera-driver/add-a-driver/consent-and-fee).
  static const applicationFee = 500;
  static const preferredStates = ['Maharashtra', 'Goa'];
  static const moreStates = ['Gujarat', 'Karnataka', 'Madhya Pradesh'];
  static const kycFixes = [
    'Driving licence: photo is blurry',
    'Photo: face not clear',
  ];
  static const kycRejectionReason = 'Driving licence could not be verified';
  static const kycMissingDocument = 'Police verification';

  // Driver screens
  static const driverRating = '4.7';
  static const driverRatingCount = 120;
  static const customerFirstName = 'Rohan';
  static const customerMaskedPhone = '+91 98230 45120';
  static const todayTrips = 3;
  static const todayHours = '5.5';
  static const todayEarned = 2340;
  static const nextJobWhen = 'Tomorrow 8:00 AM, Baner';
  static const requestSecondsLeft = 522;
  static const requestWindowSeconds = 720;
  static const requestPickup = 'Mon 22 Dec, 9:00 AM, Baner';
  static const requestDrop = 'Hinjewadi';
  static const requestTripType = 'Hourly, one way';
  static const requestVehicle = 'Sedan';
  static const requestNotes = 'Please call at the gate';
  static const requestEarning = 980;
  static const pickupArea = 'Baner, 2.1 km, 8 min';
  static const waitingTime = '2:10';
  static const waitingFreeMinutes = 5;
  static const jobId = 'MD-1042';
  static const jobWindow = 'Mon 22 Dec, 9:12 AM to 9:58 AM';
  static const jobPickup = 'Baner';
  static const jobDrop = 'Hinjewadi';
  static const jobDistance = '18.4 km, 46 min';
  static const jobTimeline = [
    '9:00 AM',
    '9:08 AM',
    '9:12 AM',
    '9:54 AM',
    '9:58 AM',
  ];
  static const jobFare = 1000;
  static const jobPenalty = 20;
  static const jobRating = 5;
  static const tripMonth = 'December 2026';
  static const weekTotal = 12480;
  static const weekTrips = 26;
  static const weekPenalties = 60;
  static const weekPaidOut = 9000;
  static const weekDaily = [0.6, 0.8, 0.5, 0.9, 0.7, 1.0, 0.4];
  static const payoutAccount = 'HDFC ••4521';
  static const expiringDocument = 'Driving licence';
  static const expiringDays = 12;
}
