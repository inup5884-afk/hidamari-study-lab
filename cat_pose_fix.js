(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CatPoseFix = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const LIMIT = Math.PI * 32 / 180;
  const STEP = 1 / 30;
  const TARGETS = ['mixamorig:Neck', 'mixamorig:Head'];

  function wrapAngle(value) {
    while (value > Math.PI) value -= Math.PI * 2;
    while (value < -Math.PI) value += Math.PI * 2;
    return value;
  }

  function clampWorldYaw(scene, clip, rawBoneName, limit) {
    const THREE = globalThis.THREE;
    const boneName = THREE.PropertyBinding.sanitizeNodeName(rawBoneName);
    const bone = scene.getObjectByName(boneName);
    const trackName = boneName + '.quaternion';
    const track = clip.tracks.find(item => item.name === trackName);
    if (!bone || !bone.parent || !track || clip.duration <= 0) return;

    const mixer = new THREE.AnimationMixer(scene);
    const action = mixer.clipAction(clip);
    action.reset().play();
    const count = Math.max(1, Math.ceil(clip.duration / STEP));
    const times = new Float32Array(count + 1);
    const values = new Float32Array((count + 1) * 4);
    const parentWorld = new THREE.Quaternion();
    const world = new THREE.Quaternion();
    const inverseParent = new THREE.Quaternion();
    const correction = new THREE.Quaternion();
    const local = new THREE.Quaternion();
    const worldForward = new THREE.Vector3(0, 0, 1);
    const yAxis = new THREE.Vector3(0, 1, 0);

    for (let index = 0; index <= count; index++) {
      const time = clip.duration * index / count;
      times[index] = time;
      mixer.setTime(time);
      scene.updateMatrixWorld(true);
      bone.parent.getWorldQuaternion(parentWorld);
      bone.getWorldQuaternion(world);
      const forward = worldForward.clone().applyQuaternion(world);
      const yaw = Math.atan2(forward.x, forward.z);
      const targetYaw = Math.max(-limit, Math.min(limit, yaw));
      correction.setFromAxisAngle(yAxis, wrapAngle(targetYaw - yaw));
      world.premultiply(correction);
      inverseParent.copy(parentWorld).invert();
      local.multiplyQuaternions(inverseParent, world).normalize();
      const offset = index * 4;
      values[offset] = local.x;
      values[offset + 1] = local.y;
      values[offset + 2] = local.z;
      values[offset + 3] = local.w;
    }

    action.stop();
    mixer.uncacheClip(clip);
    const replacement = new THREE.QuaternionKeyframeTrack(
      trackName,
      times,
      values,
      THREE.InterpolateLinear
    );
    clip.tracks[clip.tracks.indexOf(track)] = replacement;
    clip.resetDuration();
  }

  function applyCatPoseFix(scene, animations) {
    if (!scene || !Array.isArray(animations)) throw new TypeError('scene and animations are required');
    if (!globalThis.THREE) throw new Error('Three.js must be loaded before CatPoseFix');
    const analysisRoot = scene.clone(true);
    return animations.map(original => {
      const clip = original.clone();
      for (const boneName of TARGETS) clampWorldYaw(analysisRoot, clip, boneName, LIMIT);
      return clip;
    });
  }

  return Object.freeze({ applyCatPoseFix, limitRadians: LIMIT });
});
