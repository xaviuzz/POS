---
name: commit-message
description: Suggests a one-line imperative commit message, prefixed with the matching gitmoji, for the current git delta.
disable-model-invocation: true
---

Suggests a commit message for the change currently sitting in the repo — never commits it.

## Steps

1. Run `git status` and `git diff --staged` (or plain `git diff` if nothing is staged) to see the delta.
2. If the delta covers more than one concern, pick the dominant one — the message describes one change, not a list.
3. Match that change to exactly one row in the gitmoji table below. Match the literal definition text in the "Use when..." column, not the vibe of the emoji — e.g. 🚀 is deploy/release infrastructure only, never "shipping" a feature (that's ✨); 🎉 is starting a project, not launching a feature within one.
4. Before outputting, re-read the chosen row's definition against the actual diff and confirm it's a literal match, not just a plausible-sounding one.
5. Output exactly one line, nothing else: `<emoji> <imperative summary>` — imperative mood ("Add", not "Added"/"Adds"), no trailing period, short enough to read as a git subject line. Do not wrap it in a code fence or add explanation.

## Gitmoji reference

| Emoji | Code | Use when the change... |
|---|---|---|
| 🎨 | `:art:` | improves structure/format of the code |
| ⚡️ | `:zap:` | improves performance |
| 🔥 | `:fire:` | removes code or files |
| 🐛 | `:bug:` | fixes a bug |
| 🚑️ | `:ambulance:` | is a critical hotfix |
| ✨ | `:sparkles:` | introduces a new feature |
| 📝 | `:memo:` | adds or updates documentation |
| 🚀 | `:rocket:` | deploys stuff |
| 💄 | `:lipstick:` | adds or updates UI/style files |
| 🎉 | `:tada:` | begins a project |
| ✅ | `:white_check_mark:` | adds, updates, or passes tests |
| 🔒️ | `:lock:` | fixes a security/privacy issue |
| 🔐 | `:closed_lock_with_key:` | adds or updates secrets |
| 🔖 | `:bookmark:` | is a release/version tag |
| 🚨 | `:rotating_light:` | fixes compiler/linter warnings |
| 🚧 | `:construction:` | is work in progress |
| 💚 | `:green_heart:` | fixes the CI build |
| ⬇️ | `:arrow_down:` | downgrades dependencies |
| ⬆️ | `:arrow_up:` | upgrades dependencies |
| 📌 | `:pushpin:` | pins dependencies to specific versions |
| 👷 | `:construction_worker:` | adds or updates the CI build system |
| 📈 | `:chart_with_upwards_trend:` | adds or updates analytics/tracking |
| ♻️ | `:recycle:` | refactors code |
| ➕ | `:heavy_plus_sign:` | adds a dependency |
| ➖ | `:heavy_minus_sign:` | removes a dependency |
| 🔧 | `:wrench:` | adds or updates configuration files |
| 🔨 | `:hammer:` | adds or updates development scripts |
| 🌐 | `:globe_with_meridians:` | does i18n/l10n |
| ✏️ | `:pencil2:` | fixes typos |
| 💩 | `:poop:` | writes bad code that needs improving |
| ⏪️ | `:rewind:` | reverts changes |
| 🔀 | `:twisted_rightwards_arrows:` | merges branches |
| 📦️ | `:package:` | adds or updates compiled files/packages |
| 👽️ | `:alien:` | updates code due to an external API change |
| 🚚 | `:truck:` | moves or renames resources (files, paths, routes) |
| 📄 | `:page_facing_up:` | adds or updates the license |
| 💥 | `:boom:` | introduces a breaking change |
| 🍱 | `:bento:` | adds or updates assets |
| ♿️ | `:wheelchair:` | improves accessibility |
| 💡 | `:bulb:` | adds or updates source code comments |
| 🍻 | `:beers:` | is written drunkenly |
| 💬 | `:speech_balloon:` | adds or updates text and literals |
| 🗃️ | `:card_file_box:` | is a database change |
| 🔊 | `:loud_sound:` | adds or updates logs |
| 🔇 | `:mute:` | removes logs |
| 👥 | `:busts_in_silhouette:` | adds or updates contributor(s) |
| 🚸 | `:children_crossing:` | improves UX/usability |
| 🏗️ | `:building_construction:` | makes an architectural change |
| 📱 | `:iphone:` | works on responsive design |
| 🤡 | `:clown_face:` | mocks things |
| 🥚 | `:egg:` | adds or updates an easter egg |
| 🙈 | `:see_no_evil:` | adds or updates a `.gitignore` file |
| 📸 | `:camera_flash:` | adds or updates snapshots |
| ⚗️ | `:alembic:` | performs experiments |
| 🔍️ | `:mag:` | improves SEO |
| 🏷️ | `:label:` | adds or updates types |
| 🌱 | `:seedling:` | adds or updates seed files |
| 🚩 | `:triangular_flag_on_post:` | adds/updates/removes a feature flag |
| 🥅 | `:goal_net:` | catches errors |
| 💫 | `:dizzy:` | adds or updates animations/transitions |
| 🗑️ | `:wastebasket:` | deprecates code that needs cleanup |
| 🛂 | `:passport_control:` | touches auth, roles, or permissions |
| 🩹 | `:adhesive_bandage:` | is a simple fix for a non-critical issue |
| 🧐 | `:monocle_face:` | does data exploration/inspection |
| ⚰️ | `:coffin:` | removes dead code |
| 🧪 | `:test_tube:` | adds a failing test |
| 👔 | `:necktie:` | adds or updates business logic |
| 🩺 | `:stethoscope:` | adds or updates a healthcheck |
| 🧱 | `:bricks:` | is an infrastructure change |
| 🧑‍💻 | `:technologist:` | improves developer experience |
| 💸 | `:money_with_wings:` | adds sponsorship/money infrastructure |
| 🧵 | `:thread:` | touches concurrency/multithreading |
| 🦺 | `:safety_vest:` | adds or updates validation |
| ✈️ | `:airplane:` | improves offline support |
| 🦖 | `:t-rex:` | adds backwards compatibility |
