# v2 Portfolio: Build Plan

## 1. The idea in one sentence
A visitor scrolls down to three classic wooden doors in a dark hall, picks one, and a drone-like camera flies through it into a dark space where my work floats as glowing glass cards, one at a time.

Why 3D is worth it here: the doors *are* the navigation. Choosing a door and flying through it is the memorable part, and it's what makes this portfolio mine rather than a template.

## 2. Design read
Developer portfolio for clients and recruiters. Cinematic but calm, one strong idea (the doors) with everything else kept quiet.

- **Theme:** dark across the whole site (one theme, no light/dark flip mid-page). All five project images are dark, and the liquid-metal cursor reads best on dark.
- **Colour:** warm off-black background, off-white text, and one accent: the warm lamplight that leaks through the gaps around each door. The same light becomes the glow behind the cards inside. No second accent anywhere.
- **Type:** one clean sans for everything, self-hosted (no Google Fonts link). A mono font only for small details like the phone number.
- **Copy:** plain, in my voice, only facts from `content/*.json`. No invented numbers, no buzzwords ("neural", "swarms", "orchestrating"), no em-dashes.

## 3. The journey, chapter by chapter

### Chapter 1: Landing (liquid-metal cursor active)
- My name, and one line: student, programmer and AI/ML developer building real products.
- A short second screen: current focus (animated frontend, GSAP) and vibe coding, in two or three sentences.
- The liquid-metal cursor runs here only. It is rebuilt as a small graphics-card shader: same look, much cheaper, and drawn *behind* the text so it never covers my name.

### Chapter 2: The doors
- Native scrolling continues until the door hall fills the screen, then the section holds still (pinned) so all three doors are fully visible.
- The cursor effect fades out as this section arrives.
- Three classic wooden doors: frame and moulding, raised panels, brass handle, a brass plaque with the label, and warm light spilling from the gap underneath.
  - Door 1: **My tech knowledge**
  - Door 2: **My real projects**
  - Door 3: **My contact information**
- Hover (desktop): the door's light grows slightly and the handle tilts. On touch screens, no hover needed: a tap opens it.
- Each door is also a real HTML button under the hood, so keyboard and screen-reader users can open it too.

### Chapter 3: Door opens, the drone flies in
- Click: the handle turns, the door swings open on its hinges, light floods out.
- The camera glides forward through the doorway in one continuous move: eases in, accelerates gently, slows down and settles facing the first card. About 2.5 seconds. No fades, no page swap.
- The URL changes (`#tech`, `#projects`, `#contact`), so the browser Back button works and rooms can be linked directly.

### Chapter 4: Inside a room
- Dark space, no walls. Cards float at different heights, depths and angles, each with a soft glow behind it, drifting very slightly.
- **Scrolling moves the drone** along a curved path from card to card. Each scroll step settles the camera squarely in front of the next card (snap), so the visitor is always reading one card at a time. Scrolling back flies backwards.
- This uses the page's normal scroll, not hijacked wheel events, so trackpads, touch, keyboard (arrow keys, Page Down) and the scrollbar all work.
- Cards are real HTML placed in 3D space: crisp text, selectable, links clickable, frosted-glass look over the dark scene.
- A small "Back to the doors" button is always visible. It flies the camera back out through the door.

**Door 1: My tech knowledge** (`content/tech.json`)
1. Current focus: animated frontend, UI/UX, GSAP, creative frontend
2. Vibe coding
3. ML, deep learning, NLP, with TensorFlow and PyTorch
4. RAG, advanced RAG, RAG evaluation
5. LLM systems, agents and automation

**Door 2: My real projects** (`content/projects.json`)
- *Completed:* Ideal Engineers, AEROX Helmets (website), MIA AI
- A visible gap and a floating "Ongoing" marker in the space
- *Ongoing:* Lument, Quantix AI
- Each card: project image, name, one-line description, and a link if one exists.

**Door 3: My contact information** (`content/contact.json`)
- Email (opens mail app), phone (tap to call), GitHub. LinkedIn card appears once the link is added.

## 4. Mobile
- Same experience, not a cut-down page.
- Portrait screens: the camera pulls back and narrows so all three doors fit, and the labels appear as large tap targets under the doors.
- Cards resize to the screen width. Swiping up/down moves the drone.
- Lighter graphics: lower render resolution, no real-time shadows (lighting baked into textures), smaller textures.
- The liquid-metal effect follows the finger on the landing page.

## 5. Accessibility and fallbacks
- **Reduced motion** (system setting): the door opens with a short fade instead of a flight, and the cards become a normal scrolling list.
- **No WebGL / very weak device:** the same content as plain, well-designed HTML sections. Nothing is ever only inside the 3D scene.
- Visible focus, real buttons and links, readable contrast on every card.
- A short loading state while the door hall loads (the hero is already readable, so nobody stares at a blank screen).

## 6. Tech stack
| Part | Choice | Why |
|---|---|---|
| App | React + TypeScript + Vite | Same stack as v1, fast, familiar |
| 3D | Three.js via React Three Fiber, plus Drei helpers | Declarative scene that fits React; Drei gives HTML-in-3D for the cards |
| Camera choreography | GSAP + ScrollTrigger | Door open, flight timeline, scroll-to-card snapping |
| Styling | Tailwind | Same as v1 |
| Cursor | Small custom shader | Replaces the heavy SVG filter from v1 |
| Smooth scroll | None at first | Native scroll keeps control with the visitor; added later only if needed |

Exact package versions get checked at install (React Three Fiber's current major needs React 19).

## 7. Assets
- **Project images:** already in `public/projects/`. They'll be resized and compressed for the cards.
- **Wood for the doors:** door shapes are built in code. For the wood surface there are two routes:
  - *Recommended:* a free CC0 wood texture set (colour, roughness, normal), about 1-3 MB at 1K resolution. Looks properly real. Needs a download, which I'll ask you about first.
  - *Alternative:* wood grain generated entirely in code. No download, but less convincing up close.
- **Brass:** done with materials and lighting, no download.
- **Font:** self-hosted files from an npm package.

## 8. Folder layout
```
v2_PORTFOLIO/
  content/        projects.json, tech.json, contact.json (single source of truth)
  public/projects/  project images
  src/
    landing/      hero, about, liquid-metal cursor
    scene/        door hall, doors, rooms, cards, camera rig
    fallback/     plain-HTML version of all content
    lib/          scroll/camera timelines, device quality settings
```
The old v1 site is not touched.

## 9. Build order
1. **Scaffold** the project, fonts, colour tokens, content loading.
2. **Landing** sections and the rebuilt liquid-metal cursor.
3. **Door hall**: the three wooden doors, lighting, labels, hover.
4. **Door open + drone flight**, with URL changes and Back.
5. **Rooms**: floating glass cards and scroll-driven camera path for all three doors.
6. **Mobile, reduced motion, fallback**.
7. **Check it in the browser**: desktop and phone sizes, scrolling forwards/backwards, keyboard, console errors, frame rate. Report honestly what was and wasn't tested.

21st MCP will be used to look for references (contact cards, buttons, landing layout) before building those parts. The free plan allows only two code downloads a day, so those are saved for parts we actually use.

## 10. Open decisions
1. Dark theme with the warm lamplight accent: OK?
2. Wood texture: download a free CC0 set (recommended) or generate it in code?
3. Phone number: show it as-is, or as a WhatsApp chat button?
4. LinkedIn URL: whenever you have it.
