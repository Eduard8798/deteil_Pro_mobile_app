DetailPro — mobile repository
Apply the shared instructions in ../AGENTS.md if present and not already loaded. Shared task documentation is under ../docs/. If this repository is checked out independently, use these local rules and the available task requirements.
Stack
- React Native, Expo, TypeScript.
- Redux Toolkit, RTK Query, React Navigation and AsyncStorage where already used.
- Confirm dependencies, versions and scripts in package.json.
  Mobile development
- Follow existing screen, component, navigation, store and API-layer conventions.
- Keep API requests and reusable business logic separate from UI components.
- Use typed navigation, request/response models and existing Redux hooks. Do not bypass TypeScript errors with any.
- Preserve authentication and token lifecycle; reuse existing RTK Query endpoints, cache tags and invalidation conventions.
- Provide appropriate loading, empty, error and success states.
- Respect Expo SDK compatibility, iOS/Android differences, camera and photo permissions.
- Keep API base URL configuration centralized; do not hardcode device-specific addresses or embed server secrets.
- Preserve existing visual style unless a UI redesign is requested.
- When changing API usage, inspect only the corresponding backend endpoint and DTO.
  Verification
- Run relevant existing package scripts and TypeScript checks.
- For native behavior, distinguish automated checks from simulator/device testing. Report anything not tested.