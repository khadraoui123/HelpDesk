# The Landing Page Blueprint: Build Landing Pages That Sell

## Mission
Create implementation-ready, token-driven UI guidance for The Landing Page Blueprint: Build Landing Pages That Sell that is optimized for consistency, accessibility, and fast delivery across marketing site.

## Brand
- Product/brand: The Landing Page Blueprint: Build Landing Pages That Sell
- URL: https://www.dannypostma.com/landing-page?ref=landingfolio
- Audience: readers and knowledge seekers
- Product surface: marketing site

## Style Foundations
- Visual style: structured, tokenized, content-first
- Main font style: `font.family.primary=LP Plus Jakarta Sans`, `font.family.stack=LP Plus Jakarta Sans, Plus Jakarta Sans, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Noto Sans, sans-serif`, `font.size.base=16px`, `font.weight.base=400`, `font.lineHeight.base=24px`
- Typography scale: `font.size.xs=12px`, `font.size.sm=13px`, `font.size.md=14px`, `font.size.lg=15px`, `font.size.xl=16px`, `font.size.2xl=17px`, `font.size.3xl=18px`, `font.size.4xl=19px`
- Color palette: `color.text.primary=#f3efe6`, `color.text.secondary=#b9b4ab`, `color.text.tertiary=#8d8a85`, `color.text.inverse=#0b0b0c`, `color.surface.base=#000000`, `color.surface.muted=#141416`, `color.surface.raised=#5fd69b`, `color.border.default=#e7e5e4`, `color.border.muted=rgb(231, 229, 228) rgb(231, 229, 228) rgb(42, 42, 46)`, `color.border.strong=rgb(231, 229, 228) rgb(231, 229, 228) rgb(231, 229, 228) rgb(42, 42, 46)`
- Spacing scale: `space.1=6px`, `space.2=8px`, `space.3=10px`, `space.4=12px`, `space.5=14px`, `space.6=16px`, `space.7=18px`, `space.8=20px`
- Radius/shadow/motion tokens: `radius.xs=6px`, `radius.sm=12px`, `radius.md=9999px` | `shadow.1=rgb(42, 42, 46) 0px 0px 0px 1px inset`, `shadow.2=rgba(255, 210, 63, 0.35) 0px 0px 0px 1px inset`, `shadow.3=rgb(255, 210, 63) 0px 0px 0px 2px inset, rgba(255, 210, 63, 0.12) 0px 0px 0px 4px` | `motion.duration.instant=150ms`, `motion.duration.fast=500ms`

## Accessibility
- Target: WCAG 2.2 AA
- Keyboard-first interactions required.
- Focus-visible rules required.
- Contrast constraints required.

## Writing Tone
Concise, confident, implementation-focused.

## Rules: Do
- Use semantic tokens, not raw hex values, in component guidance.
- Every component must define states for default, hover, focus-visible, active, disabled, loading, and error.
- Component behavior should specify responsive and edge-case handling.
- Interactive components must document keyboard, pointer, and touch behavior.
- Accessibility acceptance criteria must be testable in implementation.

## Rules: Don't
- Do not allow low-contrast text or hidden focus indicators.
- Do not introduce one-off spacing or typography exceptions.
- Do not use ambiguous labels or non-descriptive actions.
- Do not ship component guidance without explicit state rules.

## Guideline Authoring Workflow
1. Restate design intent in one sentence.
2. Define foundations and semantic tokens.
3. Define component anatomy, variants, interactions, and state behavior.
4. Add accessibility acceptance criteria with pass/fail checks.
5. Add anti-patterns, migration notes, and edge-case handling.
6. End with a QA checklist.

## Required Output Structure
- Context and goals.
- Design tokens and foundations.
- Component-level rules (anatomy, variants, states, responsive behavior).
- Accessibility requirements and testable acceptance criteria.
- Content and tone standards with examples.
- Anti-patterns and prohibited implementations.
- QA checklist.

## Component Rule Expectations
- Include keyboard, pointer, and touch behavior.
- Include spacing and typography token requirements.
- Include long-content, overflow, and empty-state handling.
- Include known page component density: links (21), cards (18), buttons (11), lists (6), navigation (4).


## Quality Gates
- Every non-negotiable rule must use "must".
- Every recommendation should use "should".
- Every accessibility rule must be testable in implementation.
- Teams should prefer system consistency over local visual exceptions.
