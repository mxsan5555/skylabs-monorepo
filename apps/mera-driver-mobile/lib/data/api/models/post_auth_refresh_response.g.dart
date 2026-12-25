// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_auth_refresh_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostAuthRefreshResponse _$PostAuthRefreshResponseFromJson(
  Map<String, dynamic> json,
) => PostAuthRefreshResponse(
  data: json['data'] == null
      ? null
      : Data.fromJson(json['data'] as Map<String, dynamic>),
  error: json['error'] == null
      ? null
      : ErrorObject.fromJson(json['error'] as Map<String, dynamic>),
  meta: json['meta'] == null
      ? null
      : ResponseMeta.fromJson(json['meta'] as Map<String, dynamic>),
);

Map<String, dynamic> _$PostAuthRefreshResponseToJson(
  PostAuthRefreshResponse instance,
) => <String, dynamic>{
  'data': instance.data,
  'error': instance.error,
  'meta': instance.meta,
};
