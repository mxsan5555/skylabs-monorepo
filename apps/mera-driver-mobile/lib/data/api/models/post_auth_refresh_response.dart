// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'data.dart';
import 'error_object.dart';
import 'response_meta.dart';

part 'post_auth_refresh_response.g.dart';

@JsonSerializable()
class PostAuthRefreshResponse {
  const PostAuthRefreshResponse({
    required this.data,
    required this.error,
    this.meta,
  });
  
  factory PostAuthRefreshResponse.fromJson(Map<String, Object?> json) => _$PostAuthRefreshResponseFromJson(json);
  
  final Data? data;
  final ErrorObject? error;
  final ResponseMeta? meta;

  Map<String, Object?> toJson() => _$PostAuthRefreshResponseToJson(this);
}
