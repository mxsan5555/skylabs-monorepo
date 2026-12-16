// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'token_pair_response.dart';
import 'error_object.dart';
import 'response_meta.dart';

part 'post_auth_password_login_response.g.dart';

@JsonSerializable()
class PostAuthPasswordLoginResponse {
  const PostAuthPasswordLoginResponse({
    required this.data,
    required this.error,
    this.meta,
  });
  
  factory PostAuthPasswordLoginResponse.fromJson(Map<String, Object?> json) => _$PostAuthPasswordLoginResponseFromJson(json);
  
  final TokenPairResponse? data;
  final ErrorObject? error;
  final ResponseMeta? meta;

  Map<String, Object?> toJson() => _$PostAuthPasswordLoginResponseToJson(this);
}
