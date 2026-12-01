# Hoos Free? design guide

Hoos Free helps a group choose a meeting time from their availability.
The interface moves from event setup to availability to results, with calendar actions at the end.

## Ten scheduling references

These are desktop viewport screenshots of the live first-party pages, captured November 30, 2026.
Visual observations describe the captured pages, and the type descriptions refer to visible styles rather than inferred font names.

### 1. Rallly

![Rallly with an example group poll](docs/design-references/rallly.jpg)

**Layout:** A large example poll starts just under a left-aligned introduction, putting the participant and organizer views in context.
**Type:** A bold, closely spaced sans-serif headline gives way to compact poll labels.
**Color:** Purple identifies the action and poll header, while green and amber identify voting states.
**Spacing:** The outside margin gives the example room, and the poll compresses related fields into small groups.
[Live Rallly page](https://rallly.co/)

### 2. LettuceMeet

![LettuceMeet date picker](docs/design-references/lettucemeet.jpg)

**Layout:** The date picker itself is the homepage, with the question and next action on one row above the calendar.
**Type:** Rounded sans-serif for the prompt and restrained day labels keep attention on the dates.
**Color:** Green marks today and the main action against white and light gray.
**Spacing:** Equal day columns and large gaps between weeks let the calendar breathe without heavy borders.
[Live LettuceMeet page](https://lettucemeet.com/)

### 3. Crab Fit

![Crab Fit event creation form](docs/design-references/crab-fit.jpg)

**Layout:** A narrow event form with its calendar begins immediately below the crab mark.
**Type:** A pixel-style title sets the personality, with quieter sans-serif labels on the form.
**Color:** Amber on charcoal ties the brand, active mode, and date grid together.
**Spacing:** The fields are closely grouped, with roomy outer margins that keep the form readable at desktop widths.
[Live Crab Fit page](https://crab.fit/)

### 4. Timeful

![Timeful with a meeting preview beneath the create action](docs/design-references/timeful.jpg)

**Layout:** One centered create action is followed by a wide meeting preview with the real edit and copy actions in view.
**Type:** The short sans-serif title is visibly larger than the supporting copy.
**Color:** Green directs the eye to the next action on pale gray and white.
**Spacing:** A wide preview makes the most of the desktop canvas while the text stays in a short centered column.
[Live Timeful page](https://timeful.app/)

### 5. WhenMost

![WhenMost with a result preview next to its creation form](docs/design-references/whenmost.jpg)

**Layout:** A sample availability result and winning time sit directly beside the live creation form.
**Type:** Heavy sans-serif display text contrasts with small, aligned calendar numerals.
**Color:** Warm coral draws attention to the result and primary button on a dark brown surface.
**Spacing:** The gap between the two columns distinguishes explanation from input, and the date grid uses a regular rhythm.
[Live WhenMost page](https://whenmost.com/)

### 6. Group When

![Group When showing a sample time poll with voting states](docs/design-references/group-when.jpg)

**Layout:** A plain-language introduction sits beside a sample vote matrix with the best time called out above it.
**Type:** A weighty sans-serif headline anchors the left column, and compact labels hold the matrix together.
**Color:** Teal carries the action, while pale green, amber, and red separate the vote states.
**Spacing:** Outer gutters and repeating cell sizes keep the example easy to scan.
[Live Group When page](https://groupwhen.com/)

### 7. zcal

![zcal meeting poll page and booking example](docs/design-references/zcal.jpg)

**Layout:** One action and a booking example divide the first screen into a clear left and right.
**Type:** A strong black sans-serif headline and smaller body text create a short reading path.
**Color:** Neutral UI chrome gives the event image and avatar room to supply color.
**Spacing:** A generous gap around the example separates it from the page navigation and social proof.
[Live zcal meeting poll page](https://zcal.co/features/meeting-poll)

### 8. Overlap

![Overlap with a calendar form and miniature heatmap](docs/design-references/overlap.jpg)

**Layout:** A pitch and small heatmap share one side, while a real event form starts at the top of the other.
**Type:** A large serif heading carries the expressive tone, with smaller sans-serif text for controls and instructions.
**Color:** Rose is reserved for emphasis, while green communicates availability on deep navy.
**Spacing:** The form sits in one calm panel with related fields grouped and separated by consistent gaps.
[Live Overlap page](https://overlap.redleg.dev/)

### 9. FindMeetingTime

![FindMeetingTime event entry page](docs/design-references/findmeetingtime.jpg)

**Layout:** A centered headline and single event action establish a clear path, with New Event also available in the header.
**Type:** A large, heavy serif headline contrasts with compact, utilitarian control labels.
**Color:** Orange and coral carry the main action against a darker navigation bar and a soft hero surface.
**Spacing:** The headline, use cases, and action panel have distinct group spacing.
[Live FindMeetingTime page](https://www.findmeetingtime.com/)

### 10. Align by Joinue

![Align group poll page with a live form](docs/design-references/align.jpg)

**Layout:** A short centered introduction leads to a form paired with account-free usage notes on desktop.
**Type:** A bold sans-serif heading leads into compact but consistently weighted field labels.
**Color:** Blue-violet accents identify active actions and controls against dark indigo.
**Spacing:** Consistent card insets and a visible gap between notes and fields keep each side readable.
[Live Align page](https://www.joinue.com/p)

## Rules for every screen

- Use the header for the Hoos Free wordmark and one new-event action.
- Use an action or object as the page heading, such as “Create an event,” “Review availability,” or “Best times.”
- Use a clean, friendly utility style with rounded controls and room around each task.
- Use the system sans-serif throughout, with stronger weight for headings and tabular figures for the time preview.
- Use UVA navy `#232D4B` for primary actions and the schedule preview, UVA orange `#E57200` for accents and focus, white `#FFFFFF` for working surfaces, and warm paper `#F8F5EF` for the page.
- Pair availability colors with symbols or readable labels.
- Show the current step with a filled tab and mark availability complete after saving.
- Give selected slots a persistent outline and preserve a separate keyboard focus style.
- Use a common 8px spacing rhythm and fluid gutters.
- On desktop, use two columns when work benefits from comparison: event form with its live preview, schedule input with its grid, and the group grid with participants.
- On setup, show the selected start and end time together with their calculated length in the preview.
- On phones, let the main action come first and keep horizontal scrolling inside the schedule grid.
- Preserve 44px touch targets and keep the keyboard focus ring visible within scrolling regions.
- Show one Eastern Time label per view where possible.
- Put persistent labels above fields and use placeholders for examples.
- Place feedback near the relevant control without moving the main buttons.
- Explain why a button is disabled and offer an available next step.
- Use empty states to name the next action and keep explanatory lines under about 60 characters.
- Place any destructive action away from routine controls.
- Put the three best times before the group grid and keep the reason for each recommendation visible.
- Use native disclosure for the organizer link and preserve the native calendar dialog.
- Keep motion tied to interaction and respect reduced motion.
- Keep page components in charge of their own labels and a shared stylesheet in charge of layout and visual states.

## Changes by screen

| Screen | Desktop | Phone |
| --- | --- | --- |
| Create event | Title and live time preview beside a white form with an orange top rule | Title, form and example action, then the live preview |
| Your availability | Schedule input and review grid aligned side by side | Schedule input before the review grid and save action |
| Group results | Recommended times in one row when space allows, with the group grid and people below | Recommendations stack before the grid |
| Calendar options | Centered dialog with the selected time and direct export actions | Same dialog with contained scrolling and large controls |
