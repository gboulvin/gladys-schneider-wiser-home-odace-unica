# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.0] - 2026-12-02

### Added

- First version of the Schneider Wiser Home integration (Odace, Unica; France, cloud): switches, dimmers and thermostats discovered from the Wiser cloud, with commands and periodic refresh.
- Scene triggers `switch_changed` and `device_offline`, scene actions `refresh_devices` and `set_thermostat_setpoint`, and the `wiser_overview` dashboard widget.
- Manifest texts and documentation in English, French, German and Spanish.

### Changed

- The cloud API routes are an assumption (Schneider documents none): to be validated against a real Wiser Home account.
- The SDK was already at its latest version (`@gladysassistant/integration-sdk` 0.16.1).

### Fixed

- Manifest: the `email` field now uses the `string` type (`text` is not a valid field type), which the store admission check rejected.

### Removed

- The template demo devices, the Open-Meteo weather example and their tests.

[Unreleased]: https://github.com/gboulvin/gladys-schneider-wiser-home-odace-unica/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gboulvin/gladys-schneider-wiser-home-odace-unica/releases/tag/v1.1.0
