// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'otp_purpose.dart';
import 'otp_verify_portal_context.dart';

part 'otp_verify.g.dart';

@JsonSerializable()
class OtpVerify {
  const OtpVerify({
    required this.identifier,
    required this.otp,
    this.portalContext,
    this.purpose,
  });
  
  factory OtpVerify.fromJson(Map<String, Object?> json) => _$OtpVerifyFromJson(json);
  
  final String identifier;
  final String otp;
  final OtpVerifyPortalContext? portalContext;
  final OtpPurpose? purpose;

  Map<String, Object?> toJson() => _$OtpVerifyToJson(this);
}
