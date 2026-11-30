# Word Magic
Play at https://word-spell.balagan.live/. Free practice is local. The paid game maintains one server-authoritative run per Balagan user and UTC date, charging 15 tokens once. Reach levels 20, 60, 80, and 100 for incremental rewards of 5, 15, 30, and 80 tokens.

Each fighter has a 50-card draw pool per duel. Cast a selected card or discard that card to draw one replacement. A run ends if its remaining attacks cannot defeat the rival. Three.js animates each cast and its outcome, with a Canvas fallback. Wounds carry forward into level 81. At level 90 the rival gains 20% more maximum health. The 33 healing, 33 defense, and 34 attack spells per element each come in two variants.

Run `wrangler dev` for local practice. The shared Balagan and wallet Workers provide the paid flow.
