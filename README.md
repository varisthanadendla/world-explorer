# 🌍 World Explorers

A colorful geography game that helps elementary kids learn all 197 countries, their flags and capital cities.

## Games

| Game | How it works |
|---|---|
| 🃏 **Flash Cards** | One big card at a time. The front shows the flag (or the name); tap to flip and see the capital, a famous place, the language and a fun fact. "✅ I know it" removes the card, "🔁 Practice again" sends it to the back of the deck. Swipe, arrow keys and space bar work too. |
| 🔗 **Match It!** | Tap an item on the left, then its partner on the right. A colored line connects each correct pair. Choose Flags, Capitals, Landmarks or Mix. 5 boards per game (4 pairs on Easy, 6 on Tricky). |
| 🕵️ **Clue Detective** | Clues show up one at a time (continent, fun fact, language, capital, first letter). Kids pick the country (or the capital) from 4 colorful buttons. Using fewer clues earns more stars. A wrong answer gives a free extra clue; after 2 wrong answers the game shows the answer. |
| 🔤 **Flag Letters** | A flag appears with the country (or capital) name missing some letters. Kids tap letter tiles, or type, to fill the gaps. Hints and "Say it" (read aloud) buttons help. |
| 📖 **Flag Book** | Flip cards for every country to learn its capital, language and a fun fact. Includes search. |

**Options:** pick a continent (or the whole world) and a level: 🐣 Easy (more clues, fewer gaps, easier choices) or 🦁 Tricky (choices from the same continent, more gaps).

**Rewards:** stars, confetti, sounds, a "Countries you know" progress bar and ✅ badges in the Flag Book. Progress is saved in the browser (localStorage).

## Files

```
index.html      page layout (all screens)
css/style.css   colors, animations, phone layout
js/data.js       the country list (code, name, capital, continent, language, fun clue) and a landmark for each
js/app.js        shared logic, Clue Detective, Flag Letters, Flag Book
js/flashcards.js Flash Cards
js/match.js      Match It!
```

To add or change a country or clue, edit one line in `js/data.js`.
Flags load from [flagcdn.com](https://flagcdn.com) by country code. If a device is offline, emoji flags show instead.

## Run locally

```bash
python3 -m http.server 8000
```
Then open http://localhost:8000

## Host on GitHub Pages

1. Create a new GitHub repository and push this folder to it.
2. In the repository, go to **Settings → Pages**.
3. Under **Source**, choose **Deploy from a branch**, then pick `main` and `/ (root)`.
4. After about a minute the game is live at `https://<your-username>.github.io/<repo-name>/`.

## Ideas for later

- Map game: tap the country on a world map
- Timed "speed round" and a high-score board
- Badges for finishing each continent
- More clues: famous animals, foods, landmarks pictures
- Several player profiles (one per kid)
- Spelling mode with no letter tiles
