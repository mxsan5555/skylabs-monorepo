// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/forgot_password.dart';
import '../models/get_auth_google_callback_response.dart';
import '../models/logout_request.dart';
import '../models/otp_request.dart';
import '../models/otp_verify.dart';
import '../models/password_login.dart';
import '../models/post_auth_logout_all_response.dart';
import '../models/post_auth_logout_response.dart';
import '../models/post_auth_otp_request_response.dart';
import '../models/post_auth_otp_verify_response.dart';
import '../models/post_auth_password_forgot_response.dart';
import '../models/post_auth_password_login_response.dart';
import '../models/post_auth_password_reset_response.dart';
import '../models/post_auth_password_set_response.dart';
import '../models/post_auth_refresh_response.dart';
import '../models/refresh_request.dart';
import '../models/reset_password.dart';
import '../models/set_password.dart';

part 'auth_client.g.dart';

@RestApi()
abstract class AuthClient {
  factory AuthClient(Dio dio, {String? baseUrl}) = _AuthClient;

  /// Request a one-time password for login/signup/change flows
  @POST('/auth/otp/request')
  Future<PostAuthOtpRequestResponse> postAuthOtpRequest({
    @Body() OtpRequest? body,
  });

  /// Verify an OTP and issue a JWT pair
  @POST('/auth/otp/verify')
  Future<PostAuthOtpVerifyResponse> postAuthOtpVerify({
    @Body() OtpVerify? body,
  });

  /// Redirect to Google OAuth consent screen
  @GET('/auth/google')
  Future<void> getAuthGoogle();

  /// Google OAuth callback — upserts user, issues JWT pair
  @GET('/auth/google/callback')
  Future<GetAuthGoogleCallbackResponse> getAuthGoogleCallback();

  /// Rotate the opaque refresh token
  @POST('/auth/refresh')
  Future<PostAuthRefreshResponse> postAuthRefresh({
    @Body() RefreshRequest? body,
  });

  /// Revoke a single refresh session
  @POST('/auth/logout')
  Future<PostAuthLogoutResponse> postAuthLogout({
    @Body() LogoutRequest? body,
  });

  /// Revoke every active refresh session for the caller
  @POST('/auth/logout-all')
  Future<PostAuthLogoutAllResponse> postAuthLogoutAll();

  /// Log in with identifier + password (issued alongside OTP/Google, same JWT pair)
  @POST('/auth/password/login')
  Future<PostAuthPasswordLoginResponse> postAuthPasswordLogin({
    @Body() PasswordLogin? body,
  });

  /// Request a password-reset code (reuses the OTP challenge machinery, purpose=password_reset)
  @POST('/auth/password/forgot')
  Future<PostAuthPasswordForgotResponse> postAuthPasswordForgot({
    @Body() ForgotPassword? body,
  });

  /// Verify the password-reset code and set a new password
  @POST('/auth/password/reset')
  Future<PostAuthPasswordResetResponse> postAuthPasswordReset({
    @Body() ResetPassword? body,
  });

  /// Change the caller's own password (verifies currentPassword if one is already set)
  @POST('/auth/password/set')
  Future<PostAuthPasswordSetResponse> postAuthPasswordSet({
    @Body() SetPassword? body,
  });
}
