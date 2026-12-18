# PADI — Index / Welcome Screen: Design Specification (Figma)

**File:** PADI Mobile App Design  
**URL:** https://www.figma.com/design/baDlRgVVjydsxVCdX6nVFv/PADI-Mobile-App-Design  
**Task:** Create two Welcome screen frames (Light Mode + Dark Mode)

## IMPORTANT LIMITATION

I cannot directly access or edit Figma files. The Figma URL requires authentication and JavaScript rendering. Below is a complete design specification for you to implement in Figma.

## Frame Requirements

| Property | Value |
|----------|-------|
| Frame size | 390 × 844 (mobile) |
| Frame 1 name | `Welcome — Light Mode` |
| Frame 2 name | `Welcome — Dark Mode` |
| Layout | Single column, vertically centered content |
| Padding | 24px horizontal, 32px top, 24px bottom |

## Approved Brand Identity (Do Not Deviate)

| Property | Light Mode | Dark Mode |
|----------|-----------|-----------|
| Primary | Deep Burgundy / Maroon | Deep Burgundy / Maroon |
| Secondary / Accent | Elegant Gold | Soft Gold |
| Background | Warm Ivory / Cream | Deep Charcoal |
| Text Primary | Dark (near black) | Light (near white) |
| Text Secondary | Medium Gray | Medium-Light Gray |
| Typography | **DM Sans** (all weights) | **DM Sans** (all weights) |
| Logo | Complete original PADI logo (node `65:2`) | Complete original PADI logo (node `65:2`) |

**Prohibited:** Forest green, blue-purple chat colours, replacement logos, Georgia serif, PlusJakarta Sans.

---

## 1. Header / Brand Position (Top of Screen)

### Complete Original PADI Logo (Brand Position)
- **Source:** Node `65:2` — "PADI — Lion Logo (original transparent asset)"
- **Placement:** Top-left or centered-top of the header area
- **Size:** Approximately 32–40px (preserve original proportions)
- **Do not:** Stretch, distort, crop, or recolour
- **Transparency:** Preserve original transparency and colours

### Wordmark "PADI" (Optional, next to logo)
- Font: DM Sans, Bold (700)
- Size: 24px
- Colour: Light = Deep Burgundy / Dark = White or Soft Gold
- Letter spacing: 0px

### Back Navigation
- **Not present** on Welcome screen (it's the entry point)

---

## 2. Centre-Background Watermark (Mandatory)

### Complete Original PADI Logo as Watermark
- **Source:** Same node `65:2` — complete original logo (NOT lion emblem alone)
- **Placement:** Exact centre of the main content/background area
- **Z-index:** Behind ALL interface elements (text, buttons, illustrations)
- **Opacity:** Start at 8–12%, adjust only if needed for readability
- **Proportions:** Preserve original 1:1 aspect ratio (1024×1024 source)
- **Do not:** Stretch, distort, crop, or recreate
- **Consistency:** Same logo, same opacity, same position in both Light and Dark modes

---

## 3. Main Content (Vertical Stack, Centered)

### Heading
- Text: `"Your everyday companion"` (or `"Hello! I'm PADI."` — use existing welcome copy)
- Font: DM Sans, Bold (700)
- Size: 28–32px
- Line height: 1.2
- Colour: Light = Deep Burgundy / Dark = White
- Alignment: Center

### Subheading / Description
- Text: Brief welcome message (use existing onboarding copy)
- Font: DM Sans, Regular (400)
- Size: 16px
- Line height: 1.5
- Colour: Light = Medium Gray / Dark = Light Gray
- Alignment: Center
- Max width: ~300px

### Primary Button — "Get Started"
- Text: `"Get Started"`
- Font: DM Sans, SemiBold (600)
- Size: 16px
- Width: Full width (~342px, i.e., 390 - 24×2)
- Height: 56px
- Border radius: 16px
- Background: Light = Deep Burgundy / Dark = Deep Burgundy
- Text colour: White
- Shadow (Light): `0 4px 12px rgba(burgundy, 0.3)`
- Shadow (Dark): `0 4px 12px rgba(0, 0, 0, 0.4)`
- Pressed state: Opacity 0.85


---

## 4. Navigation Flow (Design Only)

- **"Get Started" button** → navigates to Country Selection screen
- No other navigation on this screen

---

## 5. Light Mode Frame Specification


| Element | Specification |
|---------|--------------|
| Background | Warm Ivory / Cream (`#FDFBF5` or similar) |
| Logo (brand position) | Complete original logo, node `65:2`, ~32–40px |
| Logo (watermark) | Complete original logo, centred, 8–12% opacity |
| Heading | Deep Burgundy, DM Sans Bold, 28–32px, centered |
| Subheading | Medium Gray, DM Sans Regular, 16px, centered |
| Primary Button | Deep Burgundy bg, White text, DM Sans SemiBold, 16px, radius 16px |
| Button shadow | `0 4px 12px rgba(burgundy, 0.3)` |

---

## 6. Dark Mode Frame Specification



| Element | Specification |
|---------|--------------|
| Background | Deep Charcoal (`#1A1A1A` or `#141414`) |
| Logo (brand position) | Complete original logo, node `65:2`, ~32–40px |

---

## 7. Implementation Checklist for Figma

### Both Frames
- [ ] Frame size: 390 × 844
- [ ] Background colour (Light: Warm Ivory, Dark: Deep Charcoal)
- [ ] Header: Complete original PADI logo from node `65:2` in brand position
- [ ] Watermark: Complete original logo centred behind all content, 8–12% opacity
- [ ] Heading: Welcome text, DM Sans Bold, centered
- [ ] Subheading: Welcome description, DM Sans Regular, centered, max ~300px
- [ ] Primary Button: "Get Started", full width, 56px, radius 16px, Burgundy bg, White text
- [ ] Button shadow appropriate to theme
- [ ] No back navigation (entry point)
- [ ] All text uses DM Sans font family

### Light Mode Specific
- [ ] Burgundy and gold accents
- [ ] Warm Ivory background
- [ ] Dark text for readability

### Dark Mode Specific
- [ ] Burgundy and soft gold accents
- [ ] Deep Charcoal background
- [ ] Light text for readability

---

## 8. What to Verify Before Reporting

- [ ] Complete original PADI logo (not lion emblem alone) used in brand/header position on both frames
- [ ] Complete original logo appears as centred background watermark on both frames
- [ ] Wate

rmark opacity starts at 8–12%
- [ ] Watermark does not obstruct text, buttons, or other content
- [ ] Both frames use DM Sans typography
- [ ] No forest green or blue-purple colours used
- [ ] Existing screens and assets in the Figma file are untouched
- [ ] No additional screens created

---

## 9. Reporting

When the design is complete in Figma, please report:

1. **Light Mode frame name and node ID**
2. **Dark Mode frame name and node ID**
3. **Confirmation** that the complete original PADI logo appears in the proper brand position on both screens
4. **Confirmation** that the complete logo also appears as the centred background watermark on both screens
5. **Confirmation** that other existing screens and assets were left untouched
6. **Screenshots** of both completed designs

---

**Important:** I cannot directly access or edit Figma files. Please implement this specification in the Figma file and report back with the frame details and screenshots for my review.