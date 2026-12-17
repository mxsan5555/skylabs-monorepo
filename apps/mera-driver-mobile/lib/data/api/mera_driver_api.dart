// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';

import 'clients/auth_client.dart';

/// mera-driver-api `v1.0.0`.
///
/// Driver booking RBAC + business API (independent of msd-api).
class MeraDriverApi {
  MeraDriverApi(
    Dio dio, {
    String? baseUrl,
  })  : _dio = dio,
        _baseUrl = baseUrl;

  final Dio _dio;
  final String? _baseUrl;

  static String get version => '1.0.0';

  AuthClient? _auth;

  AuthClient get auth => _auth ??= AuthClient(_dio, baseUrl: _baseUrl);
}
