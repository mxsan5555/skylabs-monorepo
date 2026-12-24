import 'format.dart';

/// User-facing copy. Screens never hold literal strings.
abstract final class AppStrings {
  static const appName = 'mera-driver';

  // App shell
  static const back = 'Back';
  static const openMenu = 'Open menu';
  static const notifications = 'Notifications';
  static const customerNavigation = 'Customer navigation';
  static const driverNavigation = 'Driver navigation';
  static const home = 'Home';
  static const bookings = 'Bookings';
  static const support = 'Support';
  static const searchTrip = 'Search trip';
  static const requests = 'Requests';
  static const trips = 'Trips';
  static const earn = 'Earn';
  static const roleCustomer = 'Customer';
  static const roleDriver = 'Driver';

  // Drawer
  static const myBookings = 'My bookings';
  static const savedPlaces = 'Saved places';
  static const payments = 'Payments';
  static const walletAndPayments = 'Wallet & payments';
  static const offers = 'Offers';
  static const account = 'Account';
  static const accountSettings = 'Account settings';
  static const helpAndSupport = 'Help & support';
  static const switchToDriver = 'Switch to driver mode';
  static const switchToCustomer = 'Switch to customer mode';
  static const tripRequests = 'Trip requests';
  static const myTrips = 'My trips';
  static const earnings = 'Earnings';
  static const earningsAndPayouts = 'Earnings & payouts';
  static const documentsAndKyc = 'Documents & KYC';
  static const signOut = 'Sign out';

  // Empty states
  static const noBookingsTitle = 'No bookings yet';
  static const noBookingsBody = 'Find a driver and your trips will show here';
  static const findDriver = 'Find a driver';

  // Sign in
  static const signInTitle = 'Sign in or create account';
  static const signInSubtitle = 'We will send a 6 digit code';
  static const signInMethod = 'Sign in method';
  static const mobile = 'Mobile';
  static const email = 'Email';
  static const countryCode = '+91';
  static const mobileLabel = 'Mobile number';
  static const mobileHint = '98765 43210';
  static const mobileHelper = 'We never share your number';
  static const mobileError = 'Enter a valid 10-digit mobile number';
  static const emailLabel = 'Email address';
  static const emailHint = 'name@example.com';
  static const emailHelper = 'We never share your email';
  static const emailError = 'Enter a valid email address';
  static const sendCode = 'Send code';
  static const or = 'or';
  static const continueWithGoogle = 'Continue with Google';
  static const legalPrefix = 'By continuing, you agree to our ';
  static const terms = 'Terms';
  static const legalJoin = ' and ';
  static const privacy = 'Privacy';

  // Verify code
  static const verifyTitle = 'Enter the code';
  static String sentTo(String contact) => 'Sent to $contact';
  static const change = 'Change';
  static const codeGroupLabel = '6-digit verification code';
  static String digitLabel(int position) => 'Digit $position';
  static String resendIn(String time) => 'Resend code in $time';
  static const resendCode = 'Resend code';
  static const verify = 'Verify';
  static String incorrectCode(int attemptsLeft) =>
      'Incorrect code. Check and try again ($attemptsLeft attempts left).';
  static const codeExpiredTitle = 'Code expired';
  static String codeExpiredBody(String contact) =>
      'This 6-digit code has expired. Request a new OTP to verify $contact.';
  static const requestNewOtp = 'Request new OTP';

  // Driver onboarding
  static String stepOf(int step, int total, String name) =>
      'Step $step of $total: $name';
  static String rupees(int amount) => '₹ ${groupIndian(amount)}';
  static String plusRupees(int amount) => '+ ${rupees(amount)}';
  static String minusRupees(int amount) => '- ${rupees(amount)}';
  static const required = 'Required';
  static const add = 'Add';
  static const uploaded = 'Uploaded';
  static const yourDetails = 'Your details';
  static const stepDetails = 'Details';
  static const sectionPersonal = 'Personal';
  static const sectionAddress = 'Address';
  static const sectionHealth = 'Health';
  static const sectionBank = 'Bank';
  static const sectionEducation = 'Education';
  static const sectionEmployment = 'Employment';
  static const nextDocuments = 'Next: Documents';
  static const documents = 'Documents';
  static const docDrivingLicence = 'Driving licence';
  static const docPoliceVerification = 'Police verification';
  static const docAadhaar = 'Aadhaar';
  static const docPhotoId = 'Photo ID';
  static const docVehiclePapers = 'Vehicle papers';
  static const nextPreferences = 'Next: Preferences';
  static const howYouWork = 'How you want to work';
  static const stepPreferences = 'Preferences';
  static const startRightAway = 'I can start a job right away';
  static const skipGroupHint = 'Skip a group to accept any';
  static const shift = 'Shift';
  static const shiftOptions = ['Morning', 'Day', 'Evening', 'Night'];
  static const jobLength = 'Job length';
  static const jobLengthOptions = ['Hourly', 'Daily', 'Monthly'];
  static const tripWay = 'Trip way';
  static const tripWayOptions = ['One way', 'Round trip', 'Outstation'];
  static const vehicle = 'Vehicle';
  static const vehicleOptions = [
    'Two wheeler',
    'Three wheeler',
    'Car',
    'Light commercial',
    'Bus',
    'Truck',
    'Industrial',
    'Other',
  ];
  static const pickVehicle = 'Pick at least 1 vehicle';
  static const states = 'States';
  static const addState = 'Add state';
  static const nextFee = 'Next: Fee';
  static const submitApplication = 'Submit application';
  static const stepSubmit = 'Submit';
  static const detailsDone = 'Details done';
  static const documentsDone = 'Documents done';
  static const preferencesDone = 'Preferences done';
  static const applicationFee = 'Application fee';
  static const feeNotRefunded = 'Not refunded if KYC fails';
  static const consentPrefix = 'I accept the ';
  static const consentJoin = ' and the ';
  static const feeRule = 'fee rule';
  static String payAndSubmit(int amount) => 'Pay ${rupees(amount)} and submit';

  // KYC status
  static const application = 'Application';
  static const kycSubmitted = 'Submitted';
  static const kycInReview = 'In review';
  static const kycDecision = 'Decision';
  static const done = 'Done';
  static const changesNeeded = 'Changes needed';
  static const approved = 'Approved';
  static const notApproved = 'Not approved';
  static const toFix = 'To fix';
  static const fixAndResubmit = 'Fix and resubmit';
  static const contactSupport = 'Contact Support';
  static const goToHome = 'Go to home';
  static const kycSubmittedTitle = 'Application received';
  static const kycSubmittedBody = 'We will start the review soon';
  static const kycReviewTitle = 'We are checking your documents';
  static const kycReviewBody = 'This usually takes a few days';
  static const kycChangesTitle = 'A few things need fixing';
  static const kycChangesBody = 'Update the items below and resubmit';
  static const kycApprovedTitle = 'You are approved';
  static const kycApprovedBody = 'Go online to start getting jobs';
  static const kycRejectedTitle = 'We could not approve your application';
  static const kycPendingTitle = 'Add your missing document';

  // Driver: home
  static String helloName(String firstName) => 'Hello, $firstName';
  static const youAreOnline = 'You are Online';
  static const youAreOffline = 'You are Offline';
  static const waitingForRequests = 'Waiting for requests';
  static const goOnlineToGetRequests = 'Go online to get requests';
  static const takeRightNowJobs = 'Take jobs that start right now';
  static String newRequests(int count) =>
      count == 1 ? '1 new request' : '$count new requests';
  static const viewRequests = 'View requests';
  static const today = 'Today';
  static String tripsCount(int count) => count == 1 ? '1 trip' : '$count trips';
  static const completed = 'Completed';
  static String hours(String value) => '$value hrs';
  static const online = 'Online';
  static const earned = 'Earned';
  static String nextJob(String when) => 'Next job: $when';

  // Driver: incoming request
  static const newRequest = 'New request';
  static String answerWithin(String time) => 'Answer within $time';
  static String callPerson(String name) => 'Call $name';
  static String dropAt(String place) => 'Drop: $place';
  static String notes(String text) => 'Notes: $text';
  static const youEarn = 'You earn';
  static const accept = 'Accept';
  static const decline = 'Decline';
  static const declineReasonTitle = 'Why are you declining?';
  static const declineReasons = ['Busy', 'Too far', 'Not available', 'Other'];

  // Driver: active trip
  static String tripWith(String name) => 'Trip with $name';
  static const moreOptions = 'More options';
  static const getHelp = 'Get help';
  static const cancelTrip = 'Cancel trip';
  static const mapPlaceholder = 'Route map';
  static const statusAccepted = 'Accepted';
  static const statusOnTheWay = 'On the way';
  static const statusArrived = 'Arrived';
  static const statusStarted = 'Started';
  static const goToPickup = 'Go to pickup';
  static String askForCode(String name) => 'Ask $name for the code';
  static const onTrip = 'On trip';
  static const startDrivingToPickup = 'Start driving to pickup';
  static const iveArrived = "I've arrived";
  static const verifyAndStart = 'Verify code and start trip';
  static const endTrip = 'End trip';
  static const tripCodeLabel = '4-digit trip start code';
  static String waiting(String time, int freeMinutes) =>
      'Waiting $time. Free for $freeMinutes min';

  // Driver: job detail
  static String jobId(String id) => 'Job $id';
  static const jobAccepted = 'Job accepted';
  static const arrivedAtPickup = 'Arrived at pickup';
  static const tripStarted = 'Trip started';
  static const reachedDrop = 'Reached drop';
  static const tripCompleted = 'Trip completed';
  static const tripFare = 'Trip fare';
  static const penalty = 'Penalty';
  static const youEarned = 'You earned';
  static String ratedYou(String name, int stars) =>
      '$name rated you $stars stars';
  static String starsOutOf(int stars, int max) => '$stars out of $max stars';
  static const backToHome = 'Back to home';

  // Driver: trips
  static const searchTrips = 'Search trips';
  static String upcomingCount(int n) => 'Upcoming $n';
  static String completedCount(int n) => 'Completed $n';
  static String cancelledCount(int n) => 'Cancelled $n';
  static const upcoming = 'Upcoming';
  static const cancelled = 'Cancelled';
  static String routeFromTo(String from, String to) => '$from to $to';

  // Driver: earnings
  static const earningsTitle = 'Earnings';
  static const periodWeek = 'Week';
  static const periodMonth = 'Month';
  static const totalEarnings = 'Total earnings';
  static const penalties = 'Penalties';
  static const paidOut = 'Paid out';
  static const dailyBreakdown = 'Daily breakdown';
  static const weekdayInitials = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  static const paymentsTitle = 'Payments';
  static const paid = 'Paid';
  static String bankOrUpi(String account) => 'Bank or UPI: $account';

  // Driver: account
  static String ratingSummary(String rating, int count) => '$rating ($count)';
  static const kycVerified = 'KYC verified';
  static String expiresIn(String document, int days) =>
      '$document expires in $days days';
  static const update = 'Update';
  static const personalDetails = 'Personal details';
  static const jobPreferences = 'Job preferences';
  static const vehicles = 'Vehicles';
  static const earningsAndPayments = 'Earnings and payments';
  static const bankOrUpiTitle = 'Bank or UPI';
  static const language = 'Language';

  // Driver: support
  static const searchHelp = 'Search help';
  static const topicKyc = 'KYC and documents';
  static const topicEarnings = 'Earnings and payouts';
  static const topicTrips = 'Trips and penalties';
  static const topicSafety = 'Safety';
  static const lastTripProblem = 'Problem with your last trip?';
  static const commonQuestions = 'Common questions';
  static const faqs = [
    (
      'When do weekly payouts arrive?',
      'Payouts go to your bank or UPI account once a week. The Earnings '
          'screen shows each payout and its date.',
    ),
    (
      'How do I update my driving licence?',
      'Go to Account, then Documents, and add the new licence. We check it '
          'before it replaces the old one.',
    ),
    (
      'Why was a late start penalty applied?',
      'A penalty applies when you reach the pickup after the free minutes. '
          'The job detail shows the minutes and the amount.',
    ),
    (
      'How do I report a trip issue?',
      'Open the trip, tap the menu at the top, then Get help.',
    ),
  ];
  static const messageSupport = 'Message Support';

  // Customer: home and search
  static const onTheWay = 'On the way';
  static String arrivingIn(int minutes) => 'Arriving in $minutes min';
  static const findDriverNearYou = 'Find a driver near you';
  static const quickFilters = [
    'Right now',
    'Today',
    'Outstation',
    'Hindi',
    'Sedan',
  ];
  static String driversNear(String city) => 'Drivers near $city';
  static const seeAll = 'See all';
  static String yearsExperience(int years) => '$years yrs experience';
  static String kmAway(String km) => '$km km away';
  static const findADriver = 'Find a driver';
  static const close = 'Close';
  static const reset = 'Reset';
  static const near = 'Near';
  static const useMyLocation = 'Use my location';
  static const rightNow = 'Right now';
  static const driversOnlineAndFree = 'Drivers online and free';
  static const filterShifts = ['Morning', 'Day', 'Evening', 'Night'];
  static const filterLengths = ['Hourly', 'Daily', 'Monthly'];
  static const filterTripWays = ['One way', 'Round trip'];
  static const filterVehicles = ['Hatchback', 'Sedan', 'SUV', 'Own vehicle'];
  static const filterLanguages = ['Hindi', 'English', 'Marathi'];
  static const more = 'More';
  static String showDrivers(int count) => 'Show $count drivers';
  static const filters = 'Filters';
  static String driversCount(int count) => '$count drivers';
  static const sortBestMatch = 'Sort: Best match';
  static const sortOptions = ['Best match', 'Nearest', 'Top rated'];
  static String sortBy(String option) => 'Sort: $option';
  static const onlineNow = 'Online now';
  static String ratingWithCount(String rating, int count) => '$rating ($count)';
  static const view = 'View';
  static String ratingAt(String rating, String place) => '$rating ★ · $place';

  // Customer: driver profile
  static const share = 'Share';
  static const rating = 'Rating';
  static String yearsShort(int years) => '$years yrs';
  static const experience = 'Experience';
  static String tripsDone(int count) => '$count trips';
  static const about = 'About';
  static const showMore = 'Show more';
  static const showLess = 'Show less';
  static const languagesTitle = 'Languages';
  static const vehiclesTitle = 'Vehicles';
  static const works = 'Works';
  static const reviews = 'Reviews';
  static String book(String name) => 'Book $name';

  // Customer: booking
  static String pickupLine(String place) => 'Pickup, $place';
  static const pickup = 'Pickup';
  static const drop = 'Drop';
  static const addDrop = 'Drop, Add drop';
  static const schedule = 'Schedule';
  static const trip = 'Trip';
  static const useOwnVehicle = 'Use my own vehicle';
  static const notesForDriver = 'Notes for the driver (optional)';
  static const notesHint = 'Call at main gate';
  static const estimate = 'Estimate';
  static const baseFare = 'Base fare';
  static const distance = 'Distance';
  static const time = 'Time';
  static const gst = 'GST';
  static const total = 'Total';
  static const finalFareNote = 'Final fare is calculated after the trip';
  static const sendRequest = 'Send request';
  static const requestSent = 'Request sent';
  static String waitingFor(String name) => 'Waiting for $name';
  static String expiresInClock(String time) => 'Expires in $time';
  static const cancelRequest = 'Cancel request';
  static const requestDeclined = 'Request declined';
  static String notAvailable(String name) => "$name isn't available";
  static const couldNotTake = "This driver couldn't take this trip";
  static const availableNearby = 'Available nearby';
  static const backToSearch = 'Back to search';
  static const bookingConfirmed = 'Booking confirmed';
  static String accepted(String name) => '$name accepted';
  static String shareCodeWith(String name) =>
      'Share this code with $name at pickup';
  static String estimated(String amount) => 'Estimated $amount';
  static const payAfterTrip = 'Pay after the trip';
  static const cancelBooking = 'Cancel booking';

  // Customer: live trip
  static String isOnTheWay(String name) => '$name is on the way';
  static const pickupCode = 'Pickup code';
  static String isHere(String name) => '$name is here';
  static String shareCode(String name) => 'Share code with $name';
  static String freeWaitLeft(String time) => 'Free wait $time left';
  static const tripInProgress = 'Trip in progress';
  static const inProgress = 'In progress';
  static String headingTo(String place) => 'Heading to $place';
  static String minutesRemaining(int minutes) => '$minutes min remaining';
  static const shareTrip = 'Share trip';

  // Customer: after the trip
  static const tripComplete = 'Trip complete';
  static String includesWait(int minutes) => 'Includes $minutes min wait';
  static const waitCharge = 'Wait charge';
  static const platformFee = 'Platform fee';
  static const payWith = 'Pay with';
  static const upi = 'UPI';
  static const card = 'Card';
  static const cashOnHand = 'Cash on hand';
  static String pay(String amount) => 'Pay $amount';
  static const rateYourTrip = 'Rate your trip';
  static String howWasTrip(String name) => 'How was your trip with $name?';
  static String starButton(int n) => n == 1 ? '1 star' : '$n stars';
  static const rateTags = ['On time', 'Safe driving', 'Clean ride', 'Polite'];
  static const addNote = 'Add a note';
  static const addNoteHint = 'Share anything helpful for other riders';
  static const submit = 'Submit';
  static const skip = 'Skip';
  static const cancelBookingTitle = 'Cancel booking?';
  static const noFeeNow = 'No fee to cancel now';
  static String freeCancelUntil(String window) =>
      'Free cancellation up to $window before pickup';
  static const whyCancelling = 'Why are you cancelling?';
  static const cancelReasons = [
    'Change of plans',
    'Driver is too far',
    'Found another ride',
    'Other',
  ];
  static const yesCancel = 'Yes, cancel';
  static const keepBooking = 'Keep booking';

  // Customer: bookings, notifications, payments, account, support
  static const past = 'Past';
  static const confirmed = 'Confirmed';
  static const paymentDue = 'Payment due';
  static const requested = 'Requested';
  static const markAllRead = 'Mark all read';
  static const unread = 'Unread';
  static const all = 'All';
  static const refunds = 'Refunds';
  static const refund = 'Refund';
  static const failed = 'Failed';
  static const savedAddresses = 'Saved addresses';
  static const addAddress = 'Add address';
  static const paymentHistory = 'Payment history';
  static const tripIssueTitle = 'Trip issue or emergency?';
  static const tripIssueBody = '24×7 live safety support';
  static const callSafetyLine = 'Call safety line';
  static const reportProblem = 'Report a problem';
  static const customerFaqs = [
    (
      'How is the fare calculated?',
      'The estimate shows the base fare, distance, time and tax. The final '
          'fare is worked out after the trip from the actual time and '
          'distance.',
    ),
    (
      'What if the driver arrives late?',
      'If the driver is late past the limit shown on your booking, you can '
          'cancel without a fee.',
    ),
    (
      'How do cancellations and refunds work?',
      'Cancelling is free for a short time after the driver accepts. Any '
          'fee is shown before you confirm. Refunds go back to the way you '
          'paid.',
    ),
    (
      'How do I update my saved addresses?',
      'Go to Account, then Saved addresses.',
    ),
  ];

  // Design gallery (debug builds only)
  static const galleryTitle = 'Screens';
  static const galleryShell = 'App shell';
  static const gallerySignIn = 'Sign in';
  static const galleryTools = 'Tools';
  static const galleryCustomerHome = 'Customer home';
  static const galleryDriverHome = 'Driver home';
  static const galleryEmptyState = 'Empty state (My bookings)';
  static const galleryCustomerDrawer = 'Customer drawer open';
  static const galleryDriverDrawer = 'Driver drawer open';
  static const gallerySignInDefault = 'Sign in';
  static const gallerySignInError = 'Sign in, invalid number';
  static const galleryVerify = 'Verify code';
  static const galleryVerifyIncorrect = 'Verify code, incorrect code';
  static const galleryVerifyExpired = 'Verify code, code expired';
  static const galleryShowcase = 'M3 components showcase';
  static const galleryOnboarding = 'Driver onboarding';
  static String galleryKyc(String status) => 'KYC status, $status';
  static const galleryDriver = 'Driver';
  static const galleryCustomer = 'Customer';
  static const galleryCustomerBookings = 'Customer, booking flow';
  static String galleryLiveTrip(String stage) => 'Live trip, $stage';
  static const galleryDriverOffline = 'Driver home, offline';
  static String galleryTrip(String status) => 'Active trip, $status';
}
