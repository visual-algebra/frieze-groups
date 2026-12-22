# Frieze groups

[Launch the app](https://visual-algebra.github.io/frieze-groups/) · [Visual Algebra gallery](https://visual-algebra.github.io/)

Open [index.html](index.html) in a browser, or share [Frieze Groups.html](dist/Frieze%20Groups.html) as a single file. Both run offline. The app pairs the friezes from Chapter 1 of Matthew Macauley’s *Visual Algebra* with Cayley graphs from Chapter 2 and conjugation diagrams from Chapter 3.

![The two cosets of the glide and reflection subgroup in the box graph](two-curtains.png)
## A first exploration

1. Start with Fri₁. Uncheck t and v, check g, then check **Color cosets**. The two cosets of ⟨g,h⟩ form interlocking curtains in the box graph. You can also open this example from **Things to try**.
2. Uncheck **Color cosets** to fade the other curtain. **Subgroup only** draws the ladder on its own. **Subgroup frieze** shows the alternating diamond pattern.
3. Return to Fri₁. Choose **Add generator**, enter `h_0, h_1`, and check **Replace the current generating set**. Compare with `h_0, h_2`. The smallest translations are t and t², giving indices 2 and 4 in Fri₁.
4. In Fri₁, turn off t to see the four-element subgroup ⟨h,v⟩ ≅ V₄. Select **Subgroup only** to inspect its square.

## Different generators, same group

In Fri₁, replace v with r to draw ⟨t, h, r⟩. Check **Rearrange** to straighten the crossing edges, then uncheck it to compare the two layouts. Try the same with ⟨t, v, r⟩. Changing the layout preserves the current element, the word and every edge. The standard ⟨t, h, v⟩ box already has straight sides, so this checkbox stays hidden.

In Fri₃, open **Generating sets** and choose **Two reflections**. The ladder becomes an infinite line. The colors alternate between h₀ and h₁, the reflections across ℓ₀ and ℓ₁. Click the two products below the graph. Reading left to right, h₀h₁ = t and h₁h₀ = t⁻¹. The vertex labels give the motions, and the words beneath them show how to get there using reflections. Choose **Translation and reflection** to return to the ladder.

In Fri₇, try **Steps of 2 and 3**. The arcs on opposite sides of the line represent t² and t³. Can you get from 1 to t using only these generators and their inverses?

## Compare paths

Open **Relations** in Fri₁. Under **Basic relations**, try hᵢt = hᵢ₊₁ and change i. The numbers travel with the motifs while the grid stays fixed. Read the diagram, play either path or step through both. To build a custom diagram, perform a word, press **Compare paths**, then perform another word.

Under **Conjugation**, choose h₀ and conjugate by t. Follow the blue pair from ℓ₋₂ to ℓ₀ and back. In left-to-right order, th₀t⁻¹ = h₋₂. One translation spans two grid intervals, so the pair on ℓ₋₂ carries column number −1. Try h₁ instead. Which even and odd axes can you reach? Use **Hide answer** to predict the index before revealing it.

The Cayley graph holds all four sides of the diagram in view while the frieze animates. Gold marks the start and purple marks the endpoint. The dashed purple path expresses the direct side using the selected generators. In the standard box, h₋₂ can be reached by h followed by two backwards t steps. The last step overlaps the three-move route. Choose a side above the graph to isolate it, or use **All paths** to compare them. If a move lies outside the generated subgroup, its path is unavailable.

## Conventions

| Type | IUC | Standard generators | Abstract group |
|---|---|---|---|
| Fri₁ | p2mm | t, h, v | D∞ × C₂ |
| Fri₂ | p2mg | g, h | D∞ |
| Fri₃ | p1m1 | t, h | D∞ |
| Fri₄ | p211 | t, r | D∞ |
| Fri₅ | p11m | t, v | C∞ × C₂ |
| Fri₆ | p11g | g | C∞ |
| Fri₇ | p111 | t | C∞ |

One unit is the shortest positive translation t of Fri₁. Line ℓᵢ crosses the midline at pᵢ, a distance i/2 from the origin. The map hᵢ reflects left to right across ℓᵢ. The map rᵢ is a half-turn about pᵢ. We abbreviate h₀ by h and r₀ by r. The top-bottom reflection v equals g₀. A glide gᵢ translates by i and flips top and bottom, so g = g₁ and g² = t². The same grid is used in every subgroup.

Select **Book**, **Letter F** or **Footprints** above the frieze to switch motifs without losing your current position. **Numbers** is on by default. Each top and bottom pair starts with the same number.

The default reading order is left to right. Pressing h and then t gives ht = h₁. Click **Reading order** in the top bar for an illustrated comparison of ht under both conventions. Switching the order rewrites the current word while preserving the motions. The conjugation diagram keeps the expression xyx⁻¹ fixed, so right-to-left playback starts with x⁻¹.

Shading and the tracked mark help follow individual motifs. Neither affects the calculation of the symmetry group. A faded frieze shows the orbit of a motif under the subgroup. Use **Subgroup frieze** to see a pattern with the subgroup’s own symmetries.

## Controls and limits

- Click a switchboard key, reflection axis, rotation center or graph vertex. **One motion** applies the net motion to the chosen vertex. **Step by step** follows a shortest path if found within 6,000 visited vertices and 80 moves. For longer searches or vertices in other components, it applies the net motion.
- The **Numbers** checkbox beside the motif selector controls the main frieze. The diagrams in **Relations** always show numbered book motifs.
- Drag a diagram horizontally to pan. Zoom and recenter each view independently. **Reset** clears the path. The reset icon beside **Add generator** restores the group defaults.
- Custom generator input accepts signed integer indices up to 10⁹ in magnitude. Examples include `h_2`, `r_-3`, `t^5`, `g_2` and `g^2`. Very large jumps can leave the visible window. Large generating sets can produce overlapping edges.
- Components are cosets for the selected moves. The color palette repeats beyond eight components. The identity component retains its own color. Subgroup membership, periods and indices are computed algebraically, independent of the viewing window.

## Development

- `algebra.js` represents a motion by its integral displacement and two signs. For each reachable sign pair it finds a representative. The gcd of the translation differences around cycles gives the translation period.
- `draw.js` renders the motifs, axes, labels and graph. `app.js` manages controls, animations and path diagrams.
- Run `node --test test/algebra.test.cjs` for the algebra checks. Run `node portable.cjs` after edits to rebuild the standalone page.
- With Playwright and Google Chrome available, run `node test/browser.cjs` for the browser checks and `node test/preview.cjs` to capture sample views in the temporary directory.
- The two KaTeX fonts are included under their [MIT license](fonts/LICENSE).
