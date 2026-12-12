# Hoodlum Asylum (Maat preview)

This is the earlier Maat-themed preview, kept for reference. The current site is at the repository root (https://hoodlumasylum.com/).

# Hoodlum Asylum

A community platform built on **Maat**: truth, balance, justice and harmony.

**Live:** https://hoodlumasylum.com/ (also https://hoodlumasylum.github.io/asylum/)

Front-end preview (static HTML/CSS/JS, hash routing, demo data in `localStorage`).

## Your profile
Open `#/profile` (or the **C** avatar, **Profile** in the top bar, or **Your profile** in the side menu).

**AI Theme & Banner Studio** paints a header banner and a matching theme from a sentence, entirely in the browser:

1. Type a vibe, or tap an inspiration chip.
2. Optionally add a picture. Leave "Use my picture as the banner" on to frame that photo, or turn it off to only borrow its colours.
3. **Generate** previews the banner and theme on your profile. **Generate again** keeps the colours and changes the layout.
4. **Download banner** saves a 1920×640 PNG.
5. **Apply to my profile** stores the theme in `localStorage` (`ha_profile_theme_v1`) so it survives a reload. **Reset to default** restores Maat.

No account, no backend, no API key.

## Inside
- **Profile** with the AI Theme & Banner Studio
- **Temple** home with the Maat story, the scales and the feather
- **Maat** page: the Weighing of the Heart, ib / ba / ka, and some of the earliest writings on the inner self
- **Halls** for music, mental health, creators, gaming, podcasts, film, spirit, fitness, style, community and gatherings
- **VS Arena**: talent battles (talent, not beef) with votes, chat and demo gifts
- **Concept Lab**: AI hosts, clearly badged as AI; concepts owned by Hoodlum Asylum Concept Lab
- **C-Notes**: demo balance only. No real payments
- **Wellbeing**: UK helplines (Samaritans 116 123, Shout 85258, NHS 111, 999 in an emergency). Peer support, not clinical advice

## Art
All artwork is original SVG/CSS made for this site. Fonts: Cinzel and Inter (Google Fonts).

## Run locally
```bash
python3 -m http.server 8080
```
