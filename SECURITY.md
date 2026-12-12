# Security policy

## Reporting a vulnerability

Report suspected vulnerabilities privately before public disclosure. Use the subject `Pixelian Security` and send your report to [hello@antranik.dev](mailto:hello@antranik.dev).

Include the following details:

- The affected Pixelian version. You can find it in `js/core/config.js` or the page's `generator` metadata.
- The potential impact.
- The steps needed to reproduce the issue.
- Relevant browser, PHP, or server details.

Omit credentials, tokens, and unnecessary personal information.

## Supported versions

Security fixes target the latest supported minor release. The latest published release is `3.0.0`. Entries under `[Unreleased]` describe the development version. See the [CHANGELOG](CHANGELOG.md).

## Scope

| In scope                                                                                   | Outside this policy                                                  |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| The shipped PHP entry point, application initialization, core services, and module loader. | Independently distributed modules and application-specific backends. |
| The included Card module, frontend assets, configuration, and setup script.                | Vulnerabilities introduced by application modifications.             |
| The reference nginx configuration.                                                         | Deployment-specific settings outside the supplied configuration.     |

## Response

I acknowledge reports within seven days. Confirmed vulnerabilities are reviewed for impact and affected versions. Published fixes appear under `Security` in the changelog.

Reporters receive credit unless they request anonymity. Please coordinate public disclosure with me after the review and communication of a fix or mitigation.