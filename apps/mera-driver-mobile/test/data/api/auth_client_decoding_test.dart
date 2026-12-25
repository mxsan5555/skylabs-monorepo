import 'package:flutter_test/flutter_test.dart';
import 'package:meradriver/data/api/export.dart';

// A real API response uses { data, error, meta? } with error null on success and
// data null on failure. The generated models must decode both shapes.
void main() {
  group('generated auth models decode the API envelope', () {
    test('success: data set, error null', () {
      final response = PostAuthOtpRequestResponse.fromJson({
        'data': {'message': 'OTP sent'},
        'error': null,
      });
      expect(response.data?.message, 'OTP sent');
      expect(response.error, isNull);
    });

    test('failure: data null, error set', () {
      final response = PostAuthOtpRequestResponse.fromJson({
        'data': null,
        'error': {'code': 'VALIDATION_ERROR', 'message': 'Invalid identifier'},
      });
      expect(response.data, isNull);
      expect(response.error?.code, 'VALIDATION_ERROR');
    });

    test('OtpRequest encodes the purpose as the API expects', () {
      final json = const OtpRequest(
        identifier: 'a@b.com',
        purpose: OtpPurpose.login,
      ).toJson();
      expect(json, {'identifier': 'a@b.com', 'purpose': 'login'});
    });
  });
}
