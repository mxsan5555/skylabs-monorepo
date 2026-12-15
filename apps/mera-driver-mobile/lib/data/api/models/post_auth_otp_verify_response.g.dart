// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_auth_otp_verify_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostAuthOtpVerifyResponse _$PostAuthOtpVerifyResponseFromJson(
  Map<String, dynamic> json,
) => PostAuthOtpVerifyResponse(
  data: json['data'] == null
      ? null
      : TokenPairResponse.fromJson(json['data'] as Map<String, dynamic>),
  error: json['error'] == null
      ? null
      : ErrorObject.fromJson(json['error'] as Map<String, dynamic>),
  meta: json['meta'] == null
      ? null
      : ResponseMeta.fromJson(json['meta'] as Map<String, dynamic>),
);

Map<String, dynamic> _$PostAuthOtpVerifyResponseToJson(
  PostAuthOtpVerifyResponse instance,
) => <String, dynamic>{
  'data': instance.data,
  'error': instance.error,
  'meta': instance.meta,
};
