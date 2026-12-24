/// Indian digit grouping: 980, 2,340, 12,480, 1,00,000.
String groupIndian(int value) {
  final digits = value.abs().toString();
  if (digits.length <= 3) return value < 0 ? '-$digits' : digits;
  final last3 = digits.substring(digits.length - 3);
  var rest = digits.substring(0, digits.length - 3);
  final pairs = <String>[];
  while (rest.length > 2) {
    pairs.insert(0, rest.substring(rest.length - 2));
    rest = rest.substring(0, rest.length - 2);
  }
  final grouped = [if (rest.isNotEmpty) rest, ...pairs, last3].join(',');
  return value < 0 ? '-$grouped' : grouped;
}

/// Seconds as a countdown clock: 522 -> "8:42", 30 -> "0:30".
String formatClock(int seconds) {
  final minutes = seconds ~/ 60;
  final rest = (seconds % 60).toString().padLeft(2, '0');
  return '$minutes:$rest';
}
