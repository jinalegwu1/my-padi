# PADI — Master Design Requirements & Forgot Password Specification

**Status:** Revised specification — pending approval  
**Scope:** Design specification only. This update does not modify application code or Figma.  
**Figma file:** [PADI Mobile App Design](https://www.figma.com/design/baDlRgVVjydsxVCdX6nVFv/PADI-Mobile-App-Design?node-id=0-1)  
**Existing recovery frames:** `PADI — Forgot Password (Light)` — node `68:3`; `PADI — Forgot Password (Dark)` — node `68:23`  
**Brand asset:** `/home/adewah/Downloads/padi-lion-transparent.png` — Figma asset node `65:2` (1024 × 1024, RGBA, transparent)

---

## 0. Authority & Change Control

This document is the controlling design specification for the PADI application. Where earlier notes or the current implementation conflict with this document, this specification takes precedence.

Key corrections in this revision:

- The **official PADI brand system** replaces forest green, codebase colour tokens, serif typography, and replacement logos.
- The **original transparent PADI lion emblem** is required as a permanent centred background watermark on every eligible screen.
- Forgot Password and Reset Password are **separate screens** with distinct purposes and fields.
- Every appropriate screen requires **Light and Dark designs**.
- Exact hex values, recovery verification, password policy, and final watermark tuning remain subject to the approval decisions in Section 12.

No Figma edits or application-code changes are authorised until this specification is approved.

---

## 1. Official PADI Brand System

### 1.1 Approved palette and typography

Use **only** the following brand families across all PADI designs:

| Family | Approved role | Working anchor / note |
|---|---|---|
| **Burgundy / Maroon** | Primary brand colour: primary buttons, headings on Light, active/focus emphasis, wordmark on Light, error/destructive emphasis | Existing Light frames anchor near `#5C0919`; the lion asset uses burgundy tones near `#6E1A24`. Final token value requires approval. |
| **Elegant Gold / Soft Gold** | Secondary accent: links on Dark, highlights, confirmation iconography, restrained decorative accents | Existing Light frames include gold near `#C79E47` and soft gold `#E1CB9C`. Final token values require approval. |
| **Warm Ivory / Cream** | Light backgrounds and surfaces; primary text/icons on Burgundy and Dark surfaces | Working value `#FBF9F2`, consistent with existing Light frames and the lion asset. |
| **Deep Charcoal** | Dark backgrounds and surfaces; primary text/icons on Light surfaces | Working value `#1A1A1A`. Final Dark-frame token values require approval. |
| **DM Sans** | All application typography and wordmarks | Weights: Regular `400`, Medium `500`, SemiBold `600`, Bold `700`. Preserve the approved Figma type scale. |
| **Original PADI lion emblem** | Brand mark in headers and permanent background watermark | Use the original transparent asset everywhere; never redraw, recolour, crop, distort, or replace it. |

### 1.2 Derived neutral and state colours

Neutrals, borders, disabled states, scrims, and shadows must be derived from the four approved colour families using opacity or tinting. Do not introduce independent grey, green, blue, or purple hues.

- **Light text hierarchy:** Deep Charcoal at `100%`, `72%` secondary, `50%` placeholder, and `16–20%` borders/dividers.
- **Dark text hierarchy:** Warm Ivory at `100%`, `72%` secondary, `48%` placeholder, and `18–20%` borders/dividers.
- **Dark elevated surfaces:** Deep Charcoal with a small Warm Ivory tint (`6%` suggested), not a new hue.
- **Shadows/scrims:** Deep Charcoal at low opacity.
- **Semantic feedback:** Burgundy for errors/destructive actions, Gold for attention/positive emphasis, and Deep Charcoal/Warm Ivory for neutral states. Always pair colour with an icon and/or text; never rely on colour alone.

All foreground text and interactive controls must meet WCAG AA contrast: `4.5:1` for normal text and `3:1` for large text and UI boundaries.

### 1.3 Prohibited elements

Do not use:

- Forest green (`#102e29`) or any green as a primary or accent brand colour.
- Codebase implementation tokens such as `brand.cream`, `brand.gold`, or `brand.mist` as brand authority.
- Blue, purple, or off-brand chat colours, including `#536DFE`, `#7C8CFF`, or `#0A0F1E`.
- Georgia serif or Plus Jakarta Sans.
- Replacement lion marks, traced approximations, or recoloured versions of the PADI lion.
- Gradients, illustrations, or tints that introduce colours outside the four approved families.

---

## 2. Permanent PADI Watermark Requirement

### 2.1 Mandatory rule

The **original transparent PADI lion emblem** must appear as a subtle, centred background watermark throughout all appropriate PADI application screens in both Light and Dark designs.

| Property | Requirement |
|---|---|
| Source asset | `/home/adewah/Downloads/padi-lion-transparent.png` |
| Figma asset | Node `65:2` — original transparent lion emblem |
| Placement | Exact centre of the screen's background/content area |
| Layering | Behind every foreground element: text, inputs, cards, buttons, images, navigation, messages, banners, and controls |
| Proportions | Preserve the original `1:1` aspect ratio; never stretch, squash, crop, or redraw |
| Transparency | Preserve the original PNG transparency; never replace it with an opaque rectangle or traced shape |
| Start opacity | Approximately `8–12%`; nominal `10%` in both themes |
| Theme support | Required in both Light and Dark designs |
| Sizing | Scale proportionally to roughly `60–70%` of the narrower content-area dimension, capped so it never crowds controls; final size requires visual QA |
| Consistency | One shared asset/component and one placement rule everywhere |
| Interaction | Non-interactive: no tap target, no focus stop, no pointer events, hidden from accessibility trees |
| Colour treatment | No recolouring, filters, duotone, outlines, drop shadows, or blend modes |

### 2.2 Placement and layering

- Centre the emblem horizontally within the app content area and vertically within the usable screen content area, respecting safe-area insets.
- Keep the watermark fixed to the screen background behind scrolling content; it must not scroll into or out of view.
- The watermark must not be used as a replacement for the foreground brand lock-up in headers. The header uses the same original emblem at full opacity with the PADI wordmark.
- Do not duplicate the watermark inside individual cards, inputs, dialogs, or message bubbles.
- Do not place foreground content directly over a high-contrast part of the watermark without a legible surface treatment. Inputs, buttons, and dense text blocks must retain their contrast over the watermark.

### 2.3 Opacity and readability

- Begin with `10%` opacity (`8–12%` acceptable range) in both Light and Dark themes.
- Adjust opacity only through a shared theme token when readability testing requires it.
- Dark designs may use `10–12%` to preserve perceptibility against Deep Charcoal; Light designs may use `8–10%` against Warm Ivory.
- Never exceed `12%` without explicit approval and a documented contrast check.
- The watermark must remain perceptible but never compete with primary content. If a specific screen cannot meet contrast with the watermark, use the accessibility exception in Section 2.4 rather than adding an off-brand overlay.

### 2.4 Justified exceptions

The following are the only permitted exceptions. Any further exception requires written design approval and must be recorded in this section.

| Exception | Justification | Required treatment |
|---|---|---|
| **OS-owned surfaces** — system keyboard, status bar, notification shade, permission dialogs, native share sheets, app switcher, file/photo pickers | PADI does not control these rendered surfaces and cannot place a watermark inside them | No watermark; the eligible PADI screen underneath retains its watermark |
| **External apps opened by Device Actions** — dialer, SMS, email, WhatsApp, Messenger, YouTube, YouTube Music, and similar | These are third-party apps outside PADI's visual system | Watermark stops at the PADI boundary; the Device Actions screen itself keeps its watermark |
| **Splash / launch screen where the emblem is the primary focal mark** | Rendering the emblem twice would duplicate and weaken the brand mark | Show the original emblem once at full brand opacity; do not add a second watermark |
| **Compact modal sheets/dialogs layered over an eligible parent screen** | The parent screen already carries the watermark beneath the scrim; repeating it inside a small sheet creates visual clutter | Keep the parent watermark visible behind the scrim; do not stack a second watermark in the small sheet. Full-screen sheets/dialogs must include the watermark |
| **Accessibility high-contrast or transparency-reduction mode** | Strong overlays can reduce text contrast or cause visual confusion for low-vision users | Reduce watermark opacity or suppress it only when required to meet WCAG AA; document the affected screens and never compromise foreground legibility |

All PADI-owned full-screen surfaces — including authentication, onboarding, chat, reminders, settings, memory, weather, device actions, confirmation, loading, empty, error, and permission-denied states — are eligible screens and require the watermark unless covered by one of the exceptions above.

---

## 3. Complete Screen Inventory

This inventory consolidates the walkthrough findings with the current Figma file and application route audit. Live Figma node IDs govern if they differ from the local export.

### 3.1 Existing screens

| Screen / surface | Current evidence | Current status |
|---|---|---|
| **Welcome / Index** | Figma `PADI — Welcome`; app route `/onboarding/welcome` | Light design and implementation exist. Dark design, watermark, and brand-token migration required. |
| **Country Selection** | Figma `PADI — Country Selection`; app route `/onboarding/country` | Light design and implementation exist. Dark design, watermark, search/empty states, and brand-token migration required. |
| **Create Account** | Figma `PADI — Create Account`; app route `/auth?mode=register` | Light design and implementation exist. Dark design, watermark, country/phone consistency, validation states, and brand-token migration required. |
| **Sign In** | Figma `PADI — Sign In`; app route `/auth?mode=login` | Light design and implementation exist. Dark design, watermark, password visibility, error/session states, and brand-token migration required. |
| **Forgot Password** | Figma frames `68:3` (Light) and `68:23` (Dark); app route `/auth?mode=recover` | Light and Dark frames are identified in the existing spec. Implementation currently combines recovery with date of birth and a new password and must be redesigned to match the corrected two-screen flow. Watermark and full state coverage required. |
| **Chat / Conversation** | App route `/(tabs)/chat` | Implemented; no approved Light/Dark Figma frames. |
| **Chat menu / history drawer** | `ChatSidebar` component | Implemented as an overlay; needs Light/Dark design, wide-screen behavior, and empty-history state. |
| **Reminders list** | App route `/(tabs)/reminders` | Implemented; no approved Light/Dark Figma frames. Needs section, empty, completed, and error states. |
| **Reminder editor** | `ReminderEditor` sheet | Implemented; needs Light/Dark design, validation, delete confirmation, and date/time states. |
| **Settings** | App route `/(tabs)/settings` | Implemented; no approved Light/Dark Figma frames. Long single-scroll architecture, off-brand preview swatches, and section hierarchy require improvement. |
| **Account security / password management** | `PasswordSettings` within Settings | Implemented as an embedded section. Needs either an approved section design or a dedicated screen decision. |
| **Memory management** | App route `/memory` | Implemented; no approved Light/Dark Figma frames. |
| **Memory consent / add-edit dialogs** | `MemoryConsentDialog` and Memory editor | Implemented; needs full Light/Dark and error/disabled-state coverage. |
| **Weather** | App route `/weather` | Implemented; no approved Light/Dark Figma frames. Needs permission, loading, error, and result-state coverage. |
| **Device Actions** | App route `/device-actions` | Implemented; no approved Light/Dark Figma frames. Needs permission, category, confirmation, disabled, and return-state coverage. |
| **Shared sheets and pickers** | Country picker, language picker, check-in time picker, reset-data confirmation, sign-out confirmation | Implemented as components; require consistent Light/Dark, focus, validation, and empty-state specs. |
| **Sign-in gate / session states** | Chat screen gate for signed-out, expired, or unauthorized sessions | Implemented; no approved Figma frames. |
| **Utility states** | Loading, empty, error, offline, slow-network, permission-denied, success, and retry states across features | Partial in implementation; most lack dedicated Light/Dark frames. |
| **Not-found fallback** | App route `/+not-found` | Implemented; optional brand alignment and watermark review. |

### 3.2 Existing features requiring improvement

| Feature / area | Required improvement |
|---|---|
| **Global brand migration** | Replace forest green, serif typography, Plus Jakarta Sans, and any off-brand implementation colours with the official system in Section 1. |
| **Watermark rollout** | Add the permanent lion watermark to every eligible existing screen in both themes; remove any duplicate or replacement emblem treatments. |
| **Light/Dark parity** | Add Dark counterparts for Welcome, Country Selection, Create Account, and Sign In, and create both themes for every existing feature surface. |
| **Recovery flow** | Split the current combined recovery form into Forgot Password, Reset Password, and an explicit reset confirmation. Remove date of birth and new-password fields from the Forgot Password step. |
| **Forgot Password states** | Define validation, disabled, loading, rate-limit, network-error, and enumeration-safe messaging states. |
| **Country and phone inputs** | Reuse one country-selector pattern across onboarding, Create Account, Sign In, Forgot Password, and Settings; ensure dial code, flag, search, validation, and accessibility are consistent. |
| **Password entry patterns** | Standardise show/hide controls, autofill attributes, minimum-length guidance, mismatch errors, keyboard behavior, and focus treatment. |
| **Chat** | Bring the conversation screen, composer, message bubbles, feedback controls, sign-in gate, offline/error states, and sidebar into the official brand system with both themes. |
| **Reminders** | Align list and editor visuals with the brand; clarify that reminders are local and do not schedule background notifications; cover empty, repeating, completed, validation, and delete states. |
| **Settings** | Reduce the single-scroll overload through clear section hierarchy; replace off-brand appearance preview swatches; standardise cards, rows, switches, and pickers; decide whether Account Security becomes a standalone screen. |
| **Memory** | Define consent, opt-in rationale, loading/error, add/edit, pause/resume, and delete states in both themes. |
| **Weather** | Clarify the location rationale, allow/deny states, manual city lookup, loading, error, privacy copy, and result card in both themes. |
| **Device Actions** | Define master/category controls, OS permission states, confirmation dialogs, unavailable actions, and return-to-app behavior in both themes. |
| **Check-ins and notifications** | Define permission rationale, schedule controls, quiet hours, timezone display, local fallback messaging, and disabled states. |
| **Accessibility and localisation** | Ensure 44 × 44 px minimum touch targets, visible focus states, dynamic text scaling, high-contrast support, reduced-motion behavior, screen-reader labels, and complete English/Pidgin/French-ready layouts. |
| **Error and empty states** | Design consistent loading, empty, offline, retry, authorization, and server-error treatments instead of relying on unstyled system text. |

### 3.3 Missing screens

The following screens or screen-level states do not have approved designs and must be created in both Light and Dark unless noted otherwise.

| Missing screen / state | Priority | Notes |
|---|---|---|
| **Reset Password — Light and Dark** | P0 | Required new screen after Forgot Password. Contains New password, Confirm password, and reset submission. |
| **Reset Password Confirmation — Light and Dark** | P0 | Dedicated confirmation screen recommended. Must confirm success and provide a clear route back to Sign In. |
| **Recovery verification step** | P0 — decision-dependent | OTP, date-of-birth check, or another challenge between Forgot Password and Reset Password. Exact screens, expiry, and retry states depend on Section 12. |
| **Dark counterparts for Welcome, Country Selection, Create Account, Sign In** | P0 | Required for full Light/Dark coverage. Confirm whether any already exist in the live Figma file before creating duplicates. |
| **Terms of Service and Privacy Policy** | P1 | Referenced from Create Account copy; no approved screens exist. |
| **Feature state frames** | P1 | Chat empty/offline/sign-in gate; reminders empty/editor/error; memory consent/add/edit/error; weather permission/loading/error; device-action confirmation; check-in permission/quiet-hours; reset-data confirmation. |
| **Splash / initial loading** | P2 | App-owned launch state if retained. If the emblem is the primary mark, apply the justified splash exception in Section 2.4. |
| **Account profile / edit details** | P2 — scope to confirm | Registration captures a name and Chat displays it, but there is no approved profile-edit screen. Confirm whether this is in the current product scope. |

### 3.4 Features requiring runtime testing

Static Figma review is not sufficient for the following. Each must be verified on Android, iOS, and the installable web/PWA build where applicable:

- **Authentication:** Create Account, Sign In, Forgot Password, verification, Reset Password, confirmation, validation errors, loading/disabled states, keyboard handling, password show/hide, and back navigation.
- **Session handling:** Expired/revoked sessions, sign-in gate, sign-out, return from external apps, and intermediate unauthorized states.
- **Recovery security:** Verification success/failure/expiry, rate limiting, enumeration-safe copy, and session revocation after reset.
- **Chat:** Send/receive, persisted history, long messages, message feedback, offline/slow-network errors, sign-in redirect, and composer keyboard behavior.
- **Reminders:** Add, edit, complete, delete, local persistence, empty state, and confirmation that reminders do not schedule background notifications.
- **Settings and appearance:** Light/Dark/System switching, text scale, high contrast, reduce motion, reset app data, and consistency after restart.
- **Memory:** Consent grant/revoke, add/edit, pause/resume, delete, cross-account isolation, and server-error recovery.
- **Check-ins/notifications:** Permission allow/deny, local fallback, timezone changes, quiet-hour boundaries, duplicate prevention, and notification tap routing.
- **Weather:** Approximate-location permission, denial, manual city lookup, loading/error, and privacy copy visibility.
- **Device Actions:** Master/category toggles, confirmation, OS permission states, deep-link launch, cancellation, and return to PADI.
- **Accessibility/localisation:** Screen-reader order, keyboard focus, dynamic text at maximum scale, high-contrast mode, reduced-motion mode, and English/Pidgin/French content.
- **Visual/runtime QA:** Watermark opacity and readability in both themes, on small phones, tablets, and wide web layouts, plus performance of the fixed background layer.

---

## 4. Correct Authentication Flow

### 4.1 Flow overview

```text
Welcome → Country Selection → Sign In
                               ├─ Create Account
                               └─ Forgot Password → Verification* → Reset Password → Reset Password Confirmation → Sign In
```

\* Verification method is an outstanding design decision in Section 12.

### 4.2 Forgot Password

Keep this screen strictly limited to:

1. **Country selector** — flag, country name/dial code, and dropdown affordance.
2. **Phone number** — local number input associated with the selected dial code.
3. **Continue** — primary action.

Do not include date of birth, new password, confirm password, or password requirements on this screen. Provide a clear route back to Sign In.

### 4.3 Reset Password

Keep this as a **separate screen** from Forgot Password. It contains:

1. **New password** — secure input with show/hide control.
2. **Confirm password** — secure input with show/hide control and mismatch validation.
3. **Reset password** — primary action.
4. **Appropriate password reset confirmation** — a dedicated success screen or approved inline confirmation state.

Do not collect country or phone number again on this screen. Do not include date of birth.

### 4.4 Confirmation

After a successful reset, show a clear confirmation that the password has been changed and provide a single primary route to **Sign In**. Do not imply that the user is signed in unless that behavior is explicitly approved.

---

## 5. Light & Dark Design Coverage

- Every appropriate screen and state must have **Light and Dark designs**.
- Separate Figma frames are acceptable and preferred for clarity.
- Use consistent frame naming: `PADI — <Screen> (Light)` and `PADI — <Screen> (Dark)`; use `PADI — <Screen> — <State> (Light/Dark)` for states.
- Baseline mobile frame: `390 × 844`, with responsive rules documented for narrow phones, tablets, and wide web/PWA layouts.
- Dark designs must use deliberate Dark tokens, borders, shadows, and surface elevation rather than simply inverting Light colours.
- Every eligible frame must include the watermark and follow the official brand system.
- Required state coverage per interactive screen: default, focused, filled, disabled, loading, validation error, server/network error, success, empty (where applicable), and permission-denied (where applicable).

---

## 6. Forgot Password — Detailed Screen Specification

### 6.1 Frame targets

- **PADI — Forgot Password (Light)** — existing node `68:3`
- **PADI — Forgot Password (Dark)** — existing node `68:23`

Update in place only after approval. Preserve the existing node IDs unless Figma requires a documented replacement.

### 6.2 Page layout

| Property | Value |
|---|---|
| Horizontal padding | `24px` |
| Vertical padding | `32px` top, `24px` bottom |
| Max content width | `428px` mobile, centred |
| Content column max width | `360px`, centred |
| Vertical section gap | `32px` |
| Safe area | Respect top, left, right, and bottom insets |
| Watermark | Original lion emblem, centred behind all content, `10%` start opacity (`8–12%` range) |
| Keyboard handling | Standard mobile avoidance; no field or CTA trapped behind the keyboard |

### 6.3 Header

- **Layout:** Row, `alignItems: 'center'`, `justifyContent: 'space-between'`, height `56px`, no bottom border, transparent background.
- **Left — brand lock-up:** Original PADI lion emblem at `32 × 32px` (`100%` opacity, original colours) + `PADI` wordmark with `12px` gap. Wordmark: DM Sans Bold `700`, `24px`, `0px` letter spacing; Light = Burgundy, Dark = Warm Ivory or Soft Gold.
- **Right — back button:** `44 × 44px` touch target, `24px` left chevron, transparent background, no border, `8px` hit slop. Light = Burgundy; Dark = Warm Ivory. Navigates to Sign In.

### 6.4 Content

**Heading**

- Copy: `"Forgot your password?"`
- DM Sans Bold `700`, `28px`, line height `36px`, letter spacing `-0.5px`, centred.
- Light = Burgundy; Dark = Warm Ivory.

**Description**

- Copy: `"No worries. Let's help you get back into your PADI account."`
- DM Sans Regular `400`, `16px`, line height `24px`, centred, max width `320px`.
- Light = Deep Charcoal `72%`; Dark = Warm Ivory `72%`.

### 6.5 Form fields

**Group label**

- Copy: `"Phone number"`
- DM Sans Medium `500`, `14px`, line height `20px`, margin bottom `8px`.
- Light = Burgundy; Dark = Warm Ivory.

**Input row**

- Horizontal row, `12px` gap, both controls `56px` high.

**Country selector**

- Width `120px` (minimum `100px`), height `56px`, corner radius `12px`, `1px` border.
- Light: Warm Ivory background, Deep Charcoal `16%` border.
- Dark: Elevated Deep Charcoal surface, Warm Ivory `20%` border.
- Content: flag `24px`, dial code DM Sans Medium `16px`, chevron-down `20px`, centred with `8px` gap.
- Light text = Deep Charcoal; Dark text = Warm Ivory. Chevron uses secondary text treatment.
- Pressed state: opacity `0.8`.
- Focus state: `2px` Burgundy border.
- Accessibility: label includes country and dial code; opens the approved searchable country picker.

**Phone number input**

- Flex `1`, height `56px`, corner radius `12px`, `1px` border, `16px` horizontal padding.
- Background and border follow the Country selector tokens above.
- DM Sans Regular `400`, `16px`; Light text = Deep Charcoal; Dark text = Warm Ivory.
- Placeholder: `"Local phone number"`; Light = Deep Charcoal `50%`; Dark = Warm Ivory `48%`.
- Keyboard: `phone-pad`; autocomplete: `tel-national`.
- Focus state: `2px` Burgundy border.
- Error state: Burgundy border plus inline Burgundy icon/text message below the row. Do not rely on colour alone.
- Validation: require a selected country and a dialable phone number before enabling Continue. Use neutral, account-enumeration-safe server messages where applicable.

### 6.6 Primary button — Continue

- Full width of the form column, height `56px`, corner radius `16px`.
- Background: Burgundy; border: none; label: `"Continue"`, DM Sans SemiBold `600`, `16px`, line height `24px`, Warm Ivory text.
- Light shadow: Deep Charcoal/Burgundy at `30%` opacity, `0 4px 12px`.
- Dark shadow: Deep Charcoal at `40–50%` opacity, `0 4px 12px`.
- Pressed: opacity `0.85`.
- Disabled: opacity `0.5`, not interactive.
- Loading: preserve button width, show a spinner and keep the label stable; prevent double submission.

### 6.7 Footer

- Row, centred, `4px` gap, `24px` top margin.
- Copy: `"Remember your password? Sign in"`.
- DM Sans Regular `400` for the prompt and Medium `500` for `"Sign in"`, `14px`, line height `20px`.
- Light: Deep Charcoal `64%` prompt; Burgundy underlined link.
- Dark: Warm Ivory `64%` prompt; Soft Gold underlined link.
- `"Sign in"` returns to Sign In.

### 6.8 Behaviour and states

- Back navigation and `"Sign in"` both return to Sign In without losing the selected country when reasonable.
- Continue validates locally, then shows loading while the request is in flight.
- Show inline field errors, an accessible error banner, and a retry path for network/server failure.
- Do not reveal whether a phone number is registered unless product/security explicitly approves that copy.
- After a successful Continue, proceed to the approved verification step.

### 6.9 Theme summary

| Element | Light | Dark |
|---|---|---|
| Page background | Warm Ivory | Deep Charcoal |
| Watermark | Original emblem, `8–10%` start | Original emblem, `10–12%` start |
| Header background | Transparent | Transparent |
| Brand emblem | Original asset, `100%` | Original asset, `100%` |
| Wordmark `PADI` | Burgundy | Warm Ivory or Soft Gold |
| Back icon | Burgundy | Warm Ivory |
| Heading | Burgundy | Warm Ivory |
| Description | Deep Charcoal `72%` | Warm Ivory `72%` |
| Label | Burgundy | Warm Ivory |
| Field background | Warm Ivory | Elevated Deep Charcoal |
| Field border | Deep Charcoal `16%` | Warm Ivory `20%` |
| Field text | Deep Charcoal | Warm Ivory |
| Placeholder | Deep Charcoal `50%` | Warm Ivory `48%` |
| Button | Burgundy with Warm Ivory label | Burgundy with Warm Ivory label |
| Footer prompt | Deep Charcoal `64%` | Warm Ivory `64%` |
| Footer link | Burgundy, underlined | Soft Gold, underlined |

### 6.10 Explicitly excluded from this screen

- Date of birth.
- New password.
- Confirm password.
- Password requirements or strength indicators.
- `"Create account"` or other mode-switch copy beyond the Sign In footer.

These belong on the separate Reset Password screen.

---

## 7. Reset Password — Detailed Screen Specification

### 7.1 Frame targets

Create separate missing frames:

- `PADI — Reset Password (Light)`
- `PADI — Reset Password (Dark)`

### 7.2 Layout and watermark

Use the same page container, header structure, watermark rule, spacing, typography, and theme tokens as Forgot Password. The watermark remains behind all content at the approved `8–12%` starting range.

### 7.3 Content

**Heading**

- Copy: `"Create a new password"` (or approved equivalent).
- DM Sans Bold `700`, `28px`, line height `36px`, letter spacing `-0.5px`, centred.
- Light = Burgundy; Dark = Warm Ivory.

**Description**

- Copy: `"Choose a new password for your PADI account."`
- DM Sans Regular `400`, `16px`, line height `24px`, centred, max width `320px`.
- Light = Deep Charcoal `72%`; Dark = Warm Ivory `72%`.

### 7.4 Form fields

**New password**

- Label: `"New password"`, DM Sans Medium `500`, `14px`, line height `20px`.
- Input: height `56px`, corner radius `12px`, `16px` horizontal padding, `52px` right padding for the visibility control.
- Secure entry; autocomplete `new-password`; supports show/hide control with a `44 × 44px` target.
- Use the same field surface, border, focus, and error tokens as Forgot Password.
- Supporting guidance: display the approved minimum-length requirement without conflicting with Create Account.

**Confirm password**

- Label: `"Confirm password"`.
- Same input treatment, secure entry, `new-password` autocomplete, and show/hide control.
- Validate exact match against New password; show an inline Burgundy mismatch message with an icon.

### 7.5 Primary button — Reset password

- Copy: `"Reset password"`.
- Full width, `56px`, corner radius `16px`, Burgundy background, Warm Ivory DM Sans SemiBold `16px` label.
- Disabled until both fields are non-empty and valid.
- Loading state prevents duplicate submission.
- Server errors: inline accessible message with retry; expired/invalid reset-session state directs the user back to Forgot Password.

### 7.6 Exclusions and navigation

- No country selector, phone number, or date of birth on this screen.
- Back navigation returns to Forgot Password or Sign In according to the approved verification model.
- On success, navigate to Reset Password Confirmation.

---

## 8. Reset Password Confirmation — Detailed Screen Specification

### 8.1 Frame targets

Create separate missing frames:

- `PADI — Reset Password Confirmation (Light)`
- `PADI — Reset Password Confirmation (Dark)`

If product approves an inline success state inside Reset Password, document it as a paired Light/Dark state instead of separate frames; the content below still applies.

### 8.2 Layout and content

- Same page container, header, watermark, and theme tokens.
- Centre the confirmation composition in the content area.
- Confirmation icon: Gold check/confirmation mark inside a soft-gold-tinted circle; never rely on colour alone.
- Heading: `"Password reset"` (DM Sans Bold `700`, `28px`, line height `36px`, centred; Light = Burgundy, Dark = Warm Ivory).
- Body: `"Your password has been reset. Sign in with your new password."` (DM Sans Regular `400`, `16px`, line height `24px`, centred, max width `320px`).
- Primary button: `"Back to sign in"` — full width, `56px`, corner radius `16px`, Burgundy background, Warm Ivory text.

### 8.3 Behaviour

- No password fields or automatic sign-in.
- Primary action and back gesture lead to Sign In.
- Prevent returning to the completed Reset Password form with a stale reset session.

---

## 9. Shared Component, State & Accessibility Standards

- **Buttons:** height `56px` for primary CTAs, corner radius `16px`, DM Sans SemiBold `16px`; minimum touch target `44 × 44px` for icon buttons.
- **Inputs:** height `56px`, corner radius `12px`, consistent labels, helper text, focus ring, error text, and disabled treatment across auth and settings.
- **Cards/surfaces:** use only approved colour families and subtle borders; avoid heavy shadows.
- **Headers:** consistent safe-area handling, brand lock-up, and back/menu placement per screen.
- **Dialogs/sheets:** clear title, supporting copy, single primary action, explicit cancel/close; full-screen variants include the watermark.
- **Focus/selection:** visible Burgundy (Light) or Gold (Dark) focus treatment; never remove focus indicators.
- **Motion:** honor reduced-motion settings; use subtle transitions only.
- **Localisation:** allow text expansion for English, Pidgin, and French; do not hard-code widths that truncate critical labels.
- **Screen readers:** meaningful labels for icon-only controls, live-region announcements for errors/success, decorative watermark hidden from accessibility trees.
- **No colour-only meaning:** errors, success, warnings, disabled, and completion states require text or icon support.

---

## 10. Assets & Reuse

| Asset | Source | Usage |
|---|---|---|
| Original transparent PADI lion emblem | `/home/adewah/Downloads/padi-lion-transparent.png`; Figma node `65:2`; 1024 × 1024 RGBA | Header brand mark at `32 × 32px` (and approved larger brand positions) plus centred background watermark in all eligible screens |
| Country flags | Unicode flag emoji (for example `🇳🇬`) or approved flag assets | Country selector and picker |
| DM Sans | Approved font family in Figma and application | All typography |

The same original lion asset must be reused everywhere. Do not create a separate redrawn or recoloured watermark asset.

---

## 11. Figma Implementation Checklist

### Global

- [ ] Confirm final approved hex tokens for Burgundy, Gold/Soft Gold, Warm Ivory, and Deep Charcoal.
- [ ] Verify one shared lion asset/component sourced from node `65:2` is used for headers and watermarks.
- [ ] Add the centred watermark behind all foreground elements on every eligible screen in both themes.
- [ ] Verify watermark starts at `8–12%` opacity and does not reduce text/control contrast below WCAG AA.
- [ ] Remove forest green, off-brand blue/purple, serif, and Plus Jakarta Sans treatments from all PADI frames.
- [ ] Confirm every appropriate screen has paired Light and Dark coverage.

### Forgot Password (`68:3` Light / `68:23` Dark)

- [ ] Header: original lion emblem `32 × 32px` + DM Sans Bold `PADI` `24px`; back button `44 × 44px`.
- [ ] Centred watermark behind header, content, inputs, button, and footer.
- [ ] Heading `"Forgot your password?"` and description copy.
- [ ] Label `"Phone number"`; country selector (`120px`) + phone input (`flex: 1`) at `56px` height.
- [ ] No date of birth, new password, confirm password, or password requirements.
- [ ] Continue button with disabled, loading, and pressed states.
- [ ] Footer `"Remember your password? Sign in"`.
- [ ] Error, focus, and keyboard states documented.

### Reset Password (new Light/Dark frames)

- [ ] Centred watermark and matching page/header system.
- [ ] New password and Confirm password fields only.
- [ ] Password visibility, validation, mismatch, loading, and error states.
- [ ] Primary `"Reset password"` button.
- [ ] No country, phone, or date-of-birth fields.

### Reset Password Confirmation (new Light/Dark frames)

- [ ] Centred Gold confirmation mark, heading, body copy, and `"Back to sign in"` CTA.
- [ ] Watermark in both themes.
- [ ] No automatic sign-in claim and no return to stale reset form.

### Existing feature screens

- [ ] Create Light/Dark frames for every existing feature and shared sheet listed in Section 3.
- [ ] Cover loading, empty, error, offline, disabled, permission-denied, and success states as relevant.
- [ ] Verify all existing repository and Figma assets outside the approved scope remain untouched until implementation is authorised.

---

## 12. Outstanding Design Decisions & Approval Gate

The following decisions must be resolved before Figma implementation begins:

1. **Approved exact colour tokens:** lock the final hex values and opacity tokens for Burgundy/Maroon, Elegant Gold/Soft Gold, Warm Ivory, and Deep Charcoal, especially the Dark palette. The anchors in Section 1 are working values only.
2. **Recovery verification method:** decide what happens after Forgot Password `Continue` — OTP, date-of-birth/recovery challenge, or another verified link — including its screens, expiry, retry limits, and error states.
3. **Password policy:** reconcile the current application minimum (6 characters) with the Create Account design guidance (8 characters); confirm the final minimum, requirement copy, and whether a strength indicator is required.
4. **Reset confirmation treatment:** confirm whether the confirmation is a dedicated screen (recommended) or an inline success state, and whether the user is returned to Sign In or signed in automatically.
5. **Watermark sizing and final opacity:** approve the final proportional size and exact Light/Dark opacity within the `8–12%` starting range after readability testing, plus the high-contrast fallback.
6. **Missing-screen scope and priority:** approve which missing items (Terms/Privacy, splash, profile editing, and all state variants) are in the current design pass versus deferred.
7. **Recovery security copy:** confirm enumeration-safe messaging, rate-limit/lockout behavior, and whether any account-existence hints are permitted.
8. **Backend/API dependency:** the current recovery implementation validates date of birth and writes a new password in one request. The corrected two-screen flow requires a product/API decision before implementation; no code changes are included in this task.

**Approval requested:** review this revised specification and the decisions above. Figma changes and application-code work will wait until approval is given.
