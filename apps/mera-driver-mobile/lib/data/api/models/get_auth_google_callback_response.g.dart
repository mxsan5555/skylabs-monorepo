// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_auth_google_callback_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetAuthGoogleCallbackResponse _$GetAuthGoogleCallbackResponseFromJson(
  Map<String, dynamic> json,
) => GetAuthGoogleCallbackResponse(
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

Map<String, dynamic> _$GetAuthGoogleCallbackResponseToJson(
  GetAuthGoogleCallbackResponse instance,
) => <String, dynamic>{
  'data': instance.data,
  'error': instance.error,
  'meta': instance.meta,
};
