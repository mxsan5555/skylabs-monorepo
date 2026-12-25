// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_auth_logout_all_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostAuthLogoutAllResponse _$PostAuthLogoutAllResponseFromJson(
  Map<String, dynamic> json,
) => PostAuthLogoutAllResponse(
  data: json['data'] == null
      ? null
      : MessageResult.fromJson(json['data'] as Map<String, dynamic>),
  error: json['error'] == null
      ? null
      : ErrorObject.fromJson(json['error'] as Map<String, dynamic>),
  meta: json['meta'] == null
      ? null
      : ResponseMeta.fromJson(json['meta'] as Map<String, dynamic>),
);

Map<String, dynamic> _$PostAuthLogoutAllResponseToJson(
  PostAuthLogoutAllResponse instance,
) => <String, dynamic>{
  'data': instance.data,
  'error': instance.error,
  'meta': instance.meta,
};
