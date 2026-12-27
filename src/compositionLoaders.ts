/** Keep loader identities stable when Studio rewrites defaults in Root.tsx.
 * Return the original component reference; do not add a scene wrapper. */
export const loadImpactStudy = () =>
  import("./Movie").then((module) => ({ default: module.Movie }));

export const loadVoyager = () =>
  import("./VoyagerScene").then((module) => ({ default: module.VoyagerScene }));

export const loadFrogRig = () =>
  import("./frog/FrogRigScene").then((module) => ({ default: module.FrogRigScene }));

export const loadFrogVoyager = () =>
  import("./frog/FrogVoyagerTimelineScene").then((module) => ({ default: module.FrogVoyagerTimelineScene }));

export const loadFrogVoyagerMotionBlur = () =>
  import("./frog/FrogVoyagerTimelineScene").then((module) => ({ default: module.FrogVoyagerMotionBlurTimelineScene }));

export const loadFrogVoyagerSafeArea = () =>
  import("./frog/FrogVoyagerPortraitSafeAreaScene").then((module) => ({ default: module.FrogVoyagerPortraitSafeAreaScene }));

export const loadVastSpace = () =>
  import("./frog/VastSpaceStudyScene").then((module) => ({ default: module.VastSpaceStudyScene }));

export const loadClawdRig = () =>
  import("./characters/ClawdRigScene").then((module) => ({ default: module.ClawdRigScene }));

export const loadCapeStudentRig = () =>
  import("./characters/CapeStudentRigScene").then((module) => ({ default: module.CapeStudentRigScene }));

