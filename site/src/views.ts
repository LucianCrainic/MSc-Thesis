/**
 * What each state looks like and says.  `describe` is pure: the 3D scene and the
 * panel are two halves of one answer, so they cannot show different numbers.
 */
import { describeEngine } from "./chapters/engine";
import { describeHardware } from "./chapters/hardware";
import { isHardware, type State } from "./state";
import type { View } from "./view";

export const describe = (s: State): View =>
  isHardware(s.chapter) ? describeHardware(s, s.chapter) : describeEngine(s, s.chapter);
