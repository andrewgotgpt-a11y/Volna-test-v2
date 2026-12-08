import beefMushroomQuesadilla from '../assets/dishes/beef_mushroom_quesadilla.jpg';
import beefWrap from '../assets/dishes/beef_wrap.jpg';
import belarusianBurger from '../assets/dishes/belarusian_burger.jpg';
import caesarSalad from '../assets/dishes/caesar_salad.jpg';
import cheesecakeJar from '../assets/dishes/cheesecake_jar.jpg';
import chickenSoup from '../assets/dishes/chicken_soup.jpg';
import chipotleQuesadilla from '../assets/dishes/chipotle_quesadilla.jpg';
import englishBreakfast from '../assets/dishes/english_breakfast.jpg';
import freshRoll from '../assets/dishes/fresh_roll.jpg';
import greekSalad from '../assets/dishes/greek_salad.jpg';
import hashbrowns from '../assets/dishes/hashbrowns.jpg';
import mushroomSoup from '../assets/dishes/mushroom_soup.jpg';
import panSandwich from '../assets/dishes/pan_sandwich.jpg';
import pancakeDessert from '../assets/dishes/pancake_dessert.jpg';
import phoGa from '../assets/dishes/pho_ga.jpg';
import sousVideSandwich from '../assets/dishes/sous_vide_sandwich.jpg';

/**
 * Compile-time verified registry of all 16 original dish photos.
 * Bundled via Vite static imports so images load identically in AI Studio preview,
 * GitHub Pages (волна-лаундж.рф), and both VK Mini Apps.
 */
export const DISH_IMAGES = {
  phoGa,
  chickenSoup,
  mushroomSoup,
  englishBreakfast,
  caesarSalad,
  greekSalad,
  belarusianBurger,
  panSandwich,
  sousVideSandwich,
  freshRoll,
  beefWrap,
  chipotleQuesadilla,
  beefMushroomQuesadilla,
  hashbrowns,
  pancakeDessert,
  cheesecakeJar,
} as const;
