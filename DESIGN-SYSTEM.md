# Design system

| Token | Dark value | Role |
| --- | --- | --- |
| Background | #0B0B0B | Workspace and landing |
| Surface | #141414 | Tool panels |
| Text | #F5F5F5 | Primary information |
| Muted | #909090 | Supporting information |
| Accent | #FF641E | Primary actions and active values |
| Border | #262626 | Precision rules |

Space Grotesk carries the wordmark and display hierarchy. Inter is for controls and reading. IBM Plex Mono is for readouts and technical metadata. The light theme uses a warm off-white canvas chrome and deeper orange for text contrast.

The reference screenshots informed dot scale, tonal depth, and orange focal points. DOTIFY uses an original mathematical orbital form and a drafting frame with crop marks. The desktop landing pairs left-aligned type and controls with a large artwork field. The mobile layout keeps the artwork directly below the primary action. The Studio centers the canvas between source and property panels. Mobile shows the canvas above collapsible tool panels.

Orange marks available actions and selected values. Use fine borders to separate tools, reserve sharp geometry for the drafting field, and keep pointer motion local to the artwork. The strongest visual element is the procedural particle specimen.

## Phase 02.5

The portrait specimen changes through six scroll stages in a single pinned frame. The editorial landing pairs the specimen with a large Space Grotesk title, then gives visitors a working conversion canvas and a gallery of eight sources. Inter carries navigation and form controls. IBM Plex Mono identifies values and specimen captions. The reduced-motion frame is a static halftone.

Mobile Studio uses a compact toolbar, a fitted artwork stage, independent half or expanded sheets, and bottom navigation. The sheet handle gives direct drag control and an accessible button. The canvas and dock stay visible as a panel scrolls. In landscape, the active panel sits beside the canvas. Desktop uses a source column, centered canvas and resizable inspector. Orange identifies the active tool, focused handle and selected visual preset, with text and pressed states providing redundant cues.

## Phase 03 source controls

Images, Text, Shapes, Logos and Procedural sources have a labelled selector inside Sources. Text and Shapes use the same compact adjustment groups and visual preset tiles as image studies. Source settings precede particle settings in the inspector. Advanced placement and treatment controls sit in collapsible groups. The editing textarea uses native direction, while the wider Studio interface retains its existing direction.

## Phase 04 spatial workspace

The 3D workspace uses the Studio toolbar, independent source and adjustment columns, and the existing mobile dock and sheets. The viewport controls sit on a single strip. The Sources panel groups procedural geometry, locally imported models and 2.5D relief. The inspector orders Geometry, Particles, Appearance, Colors, Camera and Quality, with geometry controls scoped to the current source.

The viewport has its own background color independent of the interface theme. Light and dark themes share the same viewing conditions for a given study. The canvas status indicates WebGL 2 or Canvas fallback, and the inspector reports source and render statistics. Compare uses equal panes and one camera. The checkerboard identifies alpha preview. Local thumbnails use the actual particle renderer.

## Phase 05 motion workspace

Motion uses the Studio palette and type with a black viewing surface, orange playhead and selected clips, slate inactive clips, and diamond key markers. Desktop places source pairs and previews to the left and contextual controls to the right. Compact layouts move sources to the tool strip. Toggle the active tab to collapse its sheet, or use the viewport expand control. Timeline zoom scrolls inside the bottom panel. Reduced motion selects a still image for the landing studies. Playback in the editor starts only on request.

## Export workspace

Use the orange download action on each Studio header. Keep its accessible name on compact screens. The modal places a checkerboard preview next to a settings column. Categories scroll horizontally, formats wrap and the primary action remains in the footer. At 760 px and below, the dialog takes the safe-area viewport, stacks the preview above controls and uses 44 px touch targets. Use the shared theme tokens, display headings and monospaced dimensions.

Show the output dimensions and format limitations before work starts. Expose advanced controls progressively. Use a progress meter for frame jobs and an indeterminate state for single conversions. Cancel stops a job and leaves the scene available. Download appears only after generation. Label the isolated player as a Canvas reference. Display framework files as escaped text with lightweight highlighting.

The owner flagged the mobile Motion Studio design as unsatisfactory. Carry this issue to final redesign and device QA. Export does not change the existing timeline layout.

## Phase 07 · Exhibition and workspace

The new identity uses a dotted D, a compact wordmark and a single orange action per primary task. Space Grotesk carries titles, Inter handles controls, IBM Plex Sans Arabic handles the Arabic interface and IBM Plex Mono handles code and metrics. All fonts are local. Use the following palette with the existing darker accent text in light mode.

| Role | Dark | Light |
| --- | --- | --- |
| Canvas surround | #101114 | #F4F5F7 |
| Raised control | #22252B | #EBEDF0 |
| Primary type | #F4F5F7 | #101114 |
| Supporting type | #A1A6AF | #505560 |
| Action | #FF641E | #FF641E |

Use multiples of 4 px for spacing, 160 ms control transitions and 520 ms entrances. Honor reduced motion. Keep the preview background and exported colors independent from the editor theme. Place copy beside the main sculpture on wide screens and above it on narrow screens. Use small technical captions and large, edge-aligned artwork in the collection.

In Studio the primary visual is the artwork. Group edit controls under disclosure headings and expose numeric alternatives. Reserve independent scrolling for panels, the timeline and the isolated scroll demonstration. Motion uses a full-width canvas below 1001 px or on short screens. The bottom toolbar selects a closed, medium or expanded sheet. Treat 44 px as the touch target goal. Compact controls and landscape layouts require physical review. Use logical spacing for RTL, retaining LTR for code and timeline coordinates.

See [design direction](DESIGN.md) and [real screenshots](docs/qa/phase-07/README.md).

### Phase 07.1 · Scroll direction

Keep the origin, burst, photographic surface, lettering, depth, motion and product reveal on one reversible scroll axis. Use a left or RTL-mirrored text column on wide screens. Stack copy above the sculpture on portrait phones and tablets. Keep a direct path to the lab. The 24 individual sculpture controls belong in the gallery and interactive study browser.
