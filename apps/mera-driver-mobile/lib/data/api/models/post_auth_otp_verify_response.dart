// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'token_pair_response.dart';
import 'error_object.dart';
import 'response_meta.dart';

part 'post_auth_otp_verify_response.g.dart';

@JsonSerializable()
class PostAuthOtpVerifyResponse {
  const PostAuthOtpVerifyResponse({
    required this.data,
    required this.error,
    this.meta,
  });
  
  factory PostAuthOtpVerifyResponse.fromJson(Map<String, Object?> json) => _$PostAuthOtpVerifyResponseFromJson(json);
  
  final TokenPairResponse? data;
  final ErrorObject? error;
  final ResponseMeta? meta;

  Map<String, Object?> toJson() => _$PostAuthOtpVerifyResponseToJson(this);
}
