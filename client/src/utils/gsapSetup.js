import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';

gsap.registerPlugin(
  ScrollTrigger,
  Flip,
  SplitText,
  DrawSVGPlugin,
  MorphSVGPlugin,
  Draggable,
  InertiaPlugin,
);

export {
  gsap,
  ScrollTrigger,
  Flip,
  SplitText,
  DrawSVGPlugin,
  MorphSVGPlugin,
  Draggable,
  InertiaPlugin,
};
