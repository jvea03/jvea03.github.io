// Jointed paper puppets. A pose is a handful of numbers; the puppet eases from one pose to the next every frame,
// so each attack only needs a wind-up pose and a strike pose. Adding a fighter means one rig and one pose list.
//  oy lift whole body   y sink the hips    lean/sq tilt and squash the top half   hx hy hr head   spin whole-body turn
//  nx ny nb nr near hand (nb = elbow bend)   fx fy fb fr far hand   ax ay ar back foot   bx by br front foot
//  turn 1 facing, -1 flipped over like a card   cl cloak or tail swing   w bs basket angle and size   k how fast to get there
(function (root) {
  const B = root.FTB = root.FTB || {}, art = B.art, INK = art.INK;
  const sin = Math.sin, PI = Math.PI;
  const lerp = (a, b, t) => a + (b - a) * t;

  const RIG = {
    red: {
      scale: 1.2 * B.SIZE, mid: -130, tip: [0, 82], hip: -75, stride: 34, breath: .115,
      slam: [[27, 'slama'], [44, 'slamb'], [999, 'slamc']], ult: [[12, 'ulta'], [34, 'rush'], [999, 'crouch']],
      base: { oy: 0, y: 0, lean: 0, sq: 1, hx: 0, hy: 0, hr: 0, nx: -74, ny: -98, nb: 16, nr: 0, fx: 72, fy: -168, fb: 26, fr: -10, ax: -32, ay: -2, ar: 0, bx: 38, by: 0, br: 0, spin: 0, turn: 1, cl: 0, w: 5, bs: 1, k: .3 },
      pose: {
        walkF: { lean: 5, cl: .25 }, walkB: { lean: -5, cl: -.12 },
        crouch: { y: 46, sq: .86, lean: 4, ax: -44, bx: 52, nx: -66, ny: -92, fx: 70, fy: -150, hy: 6, k: .4 },
        squat: { y: 34, sq: .84, lean: 6, nx: -80, ny: -70, k: .55 },
        rise: { lean: 4, ax: -30, ay: -26, ar: 28, bx: 30, by: -44, br: -14, nx: -78, ny: -118, fx: 62, fy: -206, cl: -.25, w: 20 },
        fall: { lean: -3, ax: -40, ay: -12, ar: 18, bx: 42, by: -22, br: 6, nx: -90, ny: -164, fx: 82, fy: -206, cl: 1.1, w: 40 },
        land: { y: 26, sq: .88, k: .6 },
        stepF: { y: 14, lean: 15, sq: .95, ax: -66, ay: -6, ar: 24, bx: 62, by: -12, br: -10, cl: .5, k: .55 }, stepB: { y: 12, lean: -14, sq: .95, ax: -64, ay: -10, bx: 56, by: -6, br: -14, cl: -.4, face: 'guard', k: .55 },
        graba: { lean: 8, nx: -20, ny: -170, fx: 40, fy: -150, w: 40, k: .5 }, grabb: { lean: 20, nx: 118, ny: -176, nb: -14, w: -10, fx: 122, fy: -140, fb: 6, ax: -62, bx: 58, face: 'yell', top: 1, k: .7 },
        slama: { y: 30, sq: .92, lean: 24, hr: -8, ax: -58, bx: 56, face: 'guard', top: 1, k: .4 }, slamb: { y: 6, lean: -10, sq: 1.02, ax: -52, bx: 54, face: 'yell', top: 1, cl: .3, k: .35 }, slamc: { y: 26, sq: .94, lean: -34, nx: -112, ny: -196, nb: 20, w: 150, fx: -60, fy: -236, fb: -20, ax: -62, bx: 60, by: -8, br: -14, hr: -10, face: 'yell', top: 1, cl: -.4, k: .6 }, thrown: { lean: -12, nx: -60, ny: -190, fx: 74, fy: -214, ax: -10, ay: -20, ar: -20, bx: 60, by: -44, br: -30, face: 'hurt', cl: -.7, w: 70, k: .6 },
        held: { lean: -10, nx: -50, ny: -190, fx: 70, fy: -210, ax: -20, ay: -14, ar: -20, bx: 48, by: -26, br: -24, w: 60, face: 'hurt', k: .5 },
 
        block: { y: 8, lean: -7, nx: 66, ny: -188, nb: -22, w: -4, bs: 1.12, fx: 48, fy: -120, hx: -8, hy: 4, bx: 48, ax: -42, face: 'guard', top: 1, k: .55 },
        guard: { y: 12, lean: -15, nx: 58, ny: -186, nb: -22, w: 10, bs: 1.12, fx: 44, fy: -120, hx: -12, hy: 4, bx: 54, ax: -50, face: 'guard', top: 1, k: .7 },
        L1a: { lean: -5, fx: 24, fy: -172, fb: 34, k: .6 }, L1b: { lean: 14, fx: 142, fy: -182, fb: 4, fr: 0, bx: 52, hx: 4, face: 'yell', k: .75, cl: .35 },
        L2a: { lean: -6, bx: 40, by: -54, br: -20, k: .55 }, L2b: { lean: -20, bx: 148, by: -104, br: -70, fx: 60, fy: -150, nx: -84, ny: -110, face: 'yell', k: .75, cl: .5 },
        Ha: { lean: -17, nx: -104, ny: -196, nb: 20, w: 122, fx: 66, fy: -150, hr: -5, ax: -44, bx: 44, face: 'yell', cl: -.2, k: .4 }, Hb: { lean: 17, nx: 112, ny: -164, nb: -14, w: 270, bs: 1.25, fx: -30, fy: -118, fb: -20, ax: -72, ar: 34, ay: -8, bx: 60, hx: 6, face: 'yell', top: 1, cl: .9, k: .62 },
        cLa: { y: 48, sq: .85, lean: -4, ax: -40, bx: 40, k: .6 }, cLb: { y: 52, sq: .84, lean: -14, bx: 146, by: -10, br: -12, ax: -34, face: 'yell', k: .75 },
        cHa: { y: 44, sq: .84, lean: 14, nx: -70, ny: -60, w: 34, face: 'guard', k: .5 }, cHb: { y: -10, sq: 1.06, lean: -9, nx: 76, ny: -286, nb: -26, w: -158, bs: 1.25, fx: -44, fy: -110, fb: -14, hr: -12, ax: -24, bx: 34, by: -6, face: 'yell', top: 1, cl: .7, k: .62 },
        aLa: { by: -40, bx: 30, k: .6 }, aLb: { lean: -12, bx: 104, by: -26, br: -24, ax: -10, ay: -46, ar: 40, nx: -86, ny: -150, face: 'yell', cl: .8, k: .7 },
        aHa: { lean: -16, nx: -50, ny: -286, nb: 24, w: 168, ax: -26, ay: -40, ar: 34, by: -30, face: 'yell', k: .5 }, aHb: { lean: 30, nx: 96, ny: -96, nb: -18, w: 292, bs: 1.25, ax: -56, ay: -46, ar: 60, bx: 10, by: -34, face: 'yell', top: 1, cl: 1.2, k: .6 },
        spNa: { oy: -34, lean: -22, sq: 1.05, nx: -34, ny: -300, nb: 26, w: 172, bs: 1.3, fx: 30, fy: -270, fb: -20, ax: -26, ay: -26, ar: 26, bx: 34, by: -40, face: 'yell', top: 1, cl: .4, k: .3 }, spNb: { y: 28, sq: .9, lean: 34, nx: 104, ny: -96, nb: -24, w: 298, bs: 1.5, fx: 60, fy: -90, ax: -66, ar: 30, bx: 58, face: 'yell', top: 1, cl: 1.1, k: .7 },
        spFa: { y: 30, sq: .86, lean: 16, nx: -84, ny: -90, face: 'guard', k: .45 }, spFb: { y: 20, lean: 62, sq: .92, hr: -44, hy: 6, nx: -76, ny: -78, w: 60, fx: -66, fy: -100, fb: -10, ax: -80, ay: -26, ar: 56, bx: -30, by: -8, br: 30, face: 'yell', cl: -.35, k: .6 },
        ulta: { lean: -12, nx: -40, ny: -292, nb: 26, w: 176, bs: 1.45, fx: 34, fy: -272, fb: -20, face: 'yell', top: 1, k: .3 }, rush: { y: 14, lean: 30, hr: -16, nx: -96, ny: -190, w: 120, bs: 1.35, fx: 70, fy: -150, ax: -70, ay: -14, ar: 34, bx: 62, face: 'yell', cl: .9, k: .55 }, ultb: { lean: -8, nx: -58, ny: -128, w: -26, bs: 1.4, fx: -8, fy: -232, fb: 26, face: 'yell', top: 1, k: .7 }, ultc: { lean: 12, nx: -52, ny: -120, w: -34, bs: 1.4, fx: 124, fy: -198, fb: 6, face: 'yell', top: 1, k: .8, cl: .5 }, ultd: { lean: 24, nx: 108, ny: -180, nb: -20, w: 264, bs: 1.5, fx: 70, fy: -150, ax: -66, ar: 30, bx: 60, face: 'yell', top: 1, cl: 1, k: .7 },
        // Being hit. Each reaction is a snap (A) and what the body does next (B); aim() picks and blends them.
        jabA: { lean: -11, hr: -30, hx: -12, hy: -4, nx: -56, ny: -86, fx: 58, fy: -146, ax: -42, bx: 42, face: 'hurt', cl: -.3, k: .8 }, jabB: { lean: -3, hr: 26, hx: 12, hy: 8, nx: -34, ny: -78, fx: 76, fy: -130, ax: -46, bx: 36, face: 'hurt', cl: .3, k: .8 },
        gutA: { y: 12, lean: 20, hr: 16, hx: 10, hy: 8, nx: 24, ny: -98, fx: 50, fy: -98, ax: -48, bx: 34, face: 'hurt', cl: .4, k: .8 },
        reelA: { y: 4, lean: -31, hr: -34, hx: -14, hy: -6, nx: 34, ny: -186, fx: 104, fy: -200, fb: 34, ax: -58, bx: 62, by: -34, br: -38, w: -40, face: 'hurt', cl: -.7, k: .8 }, reelB: { y: 18, lean: 18, hr: 12, hx: 8, hy: 8, nx: -8, ny: -84, fx: 46, fy: -92, ax: -72, bx: 36, w: 14, face: 'hurt', cl: .4, k: .3 },
        foldA: { y: 14, sq: .92, lean: 44, hr: 26, hx: 12, hy: 10, nx: 74, ny: -112, fx: 104, fy: -124, ax: -26, bx: 58, by: -12, br: -18, face: 'hurt', cl: .8, k: .8 }, foldB: { y: 28, sq: .92, lean: 26, hr: 20, hx: 8, hy: 10, nx: 16, ny: -86, fx: 42, fy: -90, ax: -58, bx: 44, face: 'hurt', k: .3 },
        launchA: { sq: 1.13, lean: -13, hr: -40, hy: -8, nx: -46, ny: -62, fx: 46, fy: -74, ax: -20, ay: 12, ar: 40, bx: 12, by: 20, br: 44, spin: -6, w: -20, face: 'hurt', cl: .9, k: .7 }, launchB: { lean: -26, hr: -8, nx: -84, ny: -190, fx: 84, fy: -214, ax: -18, ay: -26, ar: -10, bx: 48, by: -54, br: -40, spin: -14, w: 70, face: 'hurt', cl: 0, k: .2 },
        blastA: { sq: .96, lean: 38, hr: 26, hx: 8, hy: 8, nx: 76, ny: -124, fx: 108, fy: -138, ax: 40, ay: -44, ar: -46, bx: 84, by: -58, br: -62, spin: -10, w: -20, face: 'hurt', cl: 1, k: .75 },
        tripA: { lean: 50, hr: -14, nx: 20, ny: -236, fx: 104, fy: -232, fb: 10, ax: -84, ay: -60, ar: 64, bx: -44, by: -88, br: 76, w: 40, face: 'hurt', cl: -.6, k: .6 },
        dropA: { y: 14, lean: -52, hr: -14, nx: 62, ny: -178, fx: 112, fy: -196, ax: 46, ay: -78, ar: -56, bx: 88, by: -104, br: -72, w: -60, face: 'hurt', cl: .8, k: .26 },
        slamA: { spin: -88, oy: 62, nx: 30, ny: -214, fx: 104, fy: -206, ax: 6, ay: -30, ar: -20, bx: 70, by: -40, br: -30, w: -50, face: 'ko', cl: .5, k: .5 },
        down: { y: 26, lean: -84, hr: -40, nx: 12, ny: -66, fx: 26, fy: -226, fb: 12, ax: 62, ay: -8, ar: -70, bx: 104, by: -12, br: -80, w: -30, face: 'ko', cl: .2, k: .45 }, downF: { y: 30, lean: 84, hr: 12, nx: -6, ny: -226, fx: 4, fy: -250, fb: 8, ax: -108, ay: -8, ar: 74, bx: -72, by: -10, br: 80, w: 80, face: 'ko', cl: -.1, k: .45 },
        getupA: { y: 34, lean: -14, hr: 12, nx: -78, ny: -72, fx: 56, fy: -92, ax: 58, ay: -6, ar: -56, bx: 100, by: -6, br: -62, face: 'guard', k: .3 }, getupF: { y: 34, lean: 50, hr: -10, nx: 40, ny: -76, fx: 86, fy: -84, ax: -92, ay: -6, ar: 60, bx: -36, by: -2, br: 30, face: 'guard', k: .3 },
        getup: { y: 42, sq: .88, lean: 20, hr: 6, nx: -44, ny: -70, fx: 58, fy: -84, ax: -44, ay: -4, ar: 24, bx: 46, face: 'guard', k: .32 },
        guardA: { y: 24, sq: .92, lean: -25, hr: -6, nx: 60, ny: -190, nb: -26, w: 18, bs: 1.12, fx: 50, fy: -128, hx: -16, hy: 8, bx: 66, by: -10, br: -16, ax: -66, ar: 10, face: 'guard', top: 1, k: .8 },
        dizzy: { lean: 0, nx: -58, ny: -70, fx: 50, fy: -84, fb: 14, face: 'ko', k: .2 },
        win: { lean: -4, nx: -46, ny: -296, nb: 24, w: 178, bs: 1.15, fx: 46, fy: -286, fb: -20, face: 'happy', top: 1, k: .3 }, lose: { y: 10, lean: 16, hr: 14, hy: 8, nx: -50, ny: -66, fx: 34, fy: -72, fb: 10, face: 'guard', k: .15 }
      }
    },
    wolf: {
      scale: 1.02 * B.SIZE, mid: -160, hip: -110, stride: 44, breath: .085,
      slam: [[27, 'slama'], [43, 'slamb'], [51, 'slamw'], [999, 'slamc']], ult: [[47, 'ulta'], [120, 'ultb'], [999, '']],
      base: { oy: 0, y: 0, lean: 0, sq: 1, hx: 0, hy: 0, hr: 0, nx: -114, ny: -126, nb: 44, nr: 0, fx: 134, fy: -160, fb: -34, fr: -20, ax: -52, ay: -2, ar: 0, bx: 46, by: 0, br: 0, spin: 0, turn: 1, cl: 0, w: 0, bs: 1, k: .26 },
      pose: {
        walkF: { lean: 6 }, walkB: { lean: -6 },
        crouch: { y: 50, sq: .8, lean: 10, hy: 26, hx: 14, ax: -72, bx: 62, nx: -120, ny: -120, fx: 128, fy: -150, k: .36 },
        squat: { y: 40, sq: .82, lean: 8, hy: 16, k: .5 },
        rise: { ax: -46, ay: -34, ar: 34, bx: 50, by: -54, br: -14, nx: -120, ny: -160, fx: 130, fy: -230, fr: -60, cl: -.4 },
        fall: { lean: 6, ax: -58, ay: -16, ar: 22, bx: 60, by: -28, br: 6, nx: -150, ny: -270, nr: 60, fx: 150, fy: -280, fr: -120, cl: .8 },
        land: { y: 30, sq: .86, hy: 12, k: .6 },
        stepF: { y: 16, lean: 16, sq: .95, ax: -88, ay: -8, ar: 24, bx: 76, by: -14, br: -8, nx: -140, ny: -170, nr: 40, k: .5 }, stepB: { y: 14, lean: -14, sq: .95, ax: -84, ay: -12, bx: 70, by: -8, br: -12, fx: 150, fy: -230, fr: -80, k: .5 },
        graba: { lean: -6, nx: -140, ny: -250, nr: 80, fx: 140, fy: -270, fr: -100, k: .45 }, grabb: { lean: 20, nx: 150, ny: -220, nb: -34, nr: -80, fx: 170, fy: -190, fb: -20, fr: -70, ax: -80, bx: 70, face: 'bite', top: 1, k: .66 },
        slama: { y: 34, sq: .88, lean: 14, hx: 6, hy: 14, ax: -84, bx: 76, face: 'bite', top: 1, k: .4 }, slamb: { lean: -4, sq: 1.05, hx: -8, hr: -14, ax: -72, bx: 72, face: 'happy', top: 1, k: .3 }, slamw: { y: 16, lean: -22, sq: 1, hx: -10, hr: -10, ax: -84, bx: 76, face: 'bite', top: 1, k: .4 }, slamc: { y: 18, lean: 30, hx: 22, hy: 10, nx: 150, ny: -262, nb: -30, nr: -80, fx: 190, fy: -236, fb: -20, fr: -70, ax: -96, ay: -8, ar: 26, bx: 82, face: 'bite', top: 1, k: .65 }, thrown: { lean: -14, hr: -26, nx: -160, ny: -300, nr: 160, fx: 150, fy: -340, fr: 190, ax: -20, ay: -26, ar: -24, bx: 80, by: -44, br: -36, face: 'hurt', cl: -.4, k: .6 },
        held: { lean: -8, nx: -150, ny: -290, nr: 160, fx: 150, fy: -330, fr: 190, ax: -30, ay: -16, ar: -20, bx: 70, by: -30, br: -30, face: 'hurt', k: .5 },
 
        block: { y: 10, lean: -8, nx: 62, ny: -262, nb: -30, nr: 170, fx: 112, fy: -238, fb: -40, fr: 190, hx: -26, hy: 14, ax: -64, bx: 60, face: 'blink', top: 1, k: .5 },
        guard: { y: 14, lean: -15, nx: 58, ny: -262, nb: -30, nr: 170, fx: 106, fy: -238, fb: -40, fr: 190, hx: -30, hy: 14, ax: -74, bx: 66, face: 'blink', top: 1, k: .65 },
        L1a: { lean: -10, fx: 70, fy: -386, fb: -44, fr: -190, k: .55 }, L1b: { lean: 12, fx: 184, fy: -262, fb: -14, fr: -74, bx: 62, face: 'bite', k: .72 },
        L2a: { lean: -10, nx: -150, ny: -310, nr: 150, k: .55 }, L2b: { lean: 16, nx: 150, ny: -176, nb: -34, nr: -66, fx: 60, fy: -150, ax: -74, bx: 66, face: 'bite', top: 1, k: .7 },
        Ha: { lean: -16, sq: 1.02, hx: -30, hr: -26, hy: -8, nx: -150, ny: -200, nr: 40, fx: 150, fy: -280, fr: -110, bx: 54, face: 'bite', k: .3 }, Hb: { lean: 25, hx: 50, hy: 22, hr: 0, nx: -140, ny: -200, nr: 60, fx: -20, fy: -170, fb: 20, ax: -92, ar: 26, ay: -8, bx: 74, face: 'bite', bs: 1.22, cl: .6, k: .66 },
        cLa: { y: 50, sq: .8, lean: 6, hy: 24, fx: 70, fy: -200, k: .55 }, cLb: { y: 56, sq: .78, lean: 26, hy: 16, hx: 14, fx: 170, fy: -84, fb: -20, fr: -62, ax: -76, bx: 60, face: 'bite', k: .72 },
        cHa: { y: 48, sq: .8, lean: -8, hy: 20, turn: -1, cl: -.8, face: 'idle', k: .45 }, cHb: { y: 50, sq: .8, lean: 22, hy: 20, turn: -1, cl: 1.15, bs: 1.38, nx: 40, ny: -90, fx: 110, fy: -100, ax: -60, bx: 60, face: 'bite', k: .5 },
        aLa: { fx: 90, fy: -380, fr: -180, by: -40, k: .55 }, aLb: { lean: 14, fx: 172, fy: -178, fb: -20, fr: -50, by: -30, ay: -34, ar: 30, face: 'bite', k: .7 },
        aHa: { spin: 20, nx: -120, ny: -330, nr: 170, fx: 130, fy: -340, fr: 180, face: 'inhale', k: .4 }, aHb: { spin: 78, oy: 34, nx: -160, ny: -300, nr: 120, fx: 150, fy: -330, fr: -140, ax: -70, ay: -30, ar: 40, bx: 74, by: -30, hr: -40, face: 'happy', cl: .6, k: .5 },
        spNa: { lean: -19, sq: 1.05, hx: -18, hr: -18, nx: -150, ny: -190, nr: 40, fx: 120, fy: -210, face: 'inhale', k: .32 }, spNb: { lean: 18, sq: .97, hx: 22, hy: 12, hr: 4, nx: -150, ny: -230, nr: 60, fx: 70, fy: -150, ax: -78, bx: 70, face: 'blow', k: .6, cl: .5 },
        spFa: { y: 10, lean: -26, sq: 1.08, hx: -26, hr: -24, nx: -156, ny: -210, nr: 50, fx: 130, fy: -250, fr: -90, ax: -74, bx: 64, face: 'inhale', bs: 1.1, k: .17 }, spFb: { y: 16, lean: 26, sq: .95, hx: 26, hy: 18, hr: 4, nx: -160, ny: -250, nr: 80, fx: 60, fy: -150, ax: -88, bx: 78, face: 'blow', bs: 1.16, cl: .7, k: .6 },
        ulta: { lean: -24, sq: 1.09, hx: -26, hr: -30, nx: -160, ny: -240, nr: 70, fx: 160, fy: -290, fr: -120, face: 'inhale', bs: 1.08, k: .14 }, ultb: { lean: 20, sq: .97, hx: 26, hy: 12, nx: -160, ny: -260, nr: 80, fx: 70, fy: -150, ax: -90, bx: 80, face: 'blow', bs: 1.12, cl: .7, k: .55 },
        jabA: { lean: -10, hr: -34, hx: -18, hy: -10, nx: -122, ny: -130, fx: 122, fy: -190, fr: 20, ax: -58, bx: 50, face: 'hurt', cl: -.2, k: .78 }, jabB: { lean: -3, hr: 26, hx: 16, hy: 16, nx: -96, ny: -120, fx: 140, fy: -170, ax: -62, bx: 44, face: 'hurt', cl: .3, k: .78 },
        gutA: { y: 14, lean: 21, hr: 18, hx: 16, hy: 20, nx: 0, ny: -134, nb: 24, nr: -40, fx: 84, fy: -140, fr: 60, ax: -66, bx: 44, face: 'hurt', cl: .3, k: .78 },
        reelA: { y: 6, lean: -28, hr: -42, hx: -20, hy: -16, nx: -30, ny: -330, nr: 170, fx: 170, fy: -330, fr: 200, ax: -76, bx: 80, by: -36, br: -34, face: 'hurt', cl: -.6, k: .78 }, reelB: { y: 22, lean: 19, hr: 16, hx: 14, hy: 22, nx: -50, ny: -120, fx: 92, fy: -128, ax: -90, bx: 50, face: 'hurt', cl: .4, k: .28 },
        foldA: { y: 18, sq: .92, lean: 40, hr: 24, hx: 22, hy: 24, nx: 90, ny: -150, nr: -60, fx: 150, fy: -170, fr: -60, ax: -44, bx: 72, by: -10, br: -16, face: 'hurt', cl: .7, k: .78 }, foldB: { y: 34, sq: .9, lean: 26, hr: 22, hx: 16, hy: 24, nx: 6, ny: -128, fx: 86, fy: -132, ax: -78, bx: 58, face: 'hurt', k: .28 },
        launchA: { sq: 1.12, lean: -12, hr: -46, hx: -10, hy: -16, nx: -104, ny: -96, fx: 96, fy: -110, ax: -34, ay: 14, ar: 40, bx: 22, by: 22, br: 44, spin: -5, face: 'hurt', cl: .9, k: .68 }, launchB: { lean: -24, hr: -20, nx: -150, ny: -290, nr: 150, fx: 160, fy: -300, fr: 190, ax: -30, ay: -28, ar: -10, bx: 64, by: -58, br: -40, spin: -12, face: 'hurt', k: .2 },
        blastA: { sq: .96, lean: 34, hr: 24, hx: 18, hy: 20, nx: 110, ny: -170, nr: -70, fx: 176, fy: -190, fr: -70, ax: 44, ay: -46, ar: -44, bx: 112, by: -62, br: -60, spin: -9, face: 'hurt', cl: .9, k: .72 },
        tripA: { lean: 46, hr: -16, nx: -10, ny: -330, nr: 170, fx: 150, fy: -330, fr: 190, ax: -112, ay: -62, ar: 60, bx: -56, by: -92, br: 70, face: 'hurt', cl: -.6, k: .58 },
        dropA: { y: 18, lean: -50, hr: -20, nx: 60, ny: -270, nr: 190, fx: 176, fy: -260, fr: 220, ax: 54, ay: -84, ar: -54, bx: 112, by: -112, br: -70, face: 'hurt', cl: 1.2, k: .25 },
        slamA: { spin: -88, oy: 82, nx: 20, ny: -300, nr: 190, fx: 160, fy: -270, fr: 220, ax: 0, ay: -34, ar: -20, bx: 88, by: -44, br: -30, face: 'ko', cl: 1.35, k: .5 },
        down: { y: 44, lean: -84, hr: -46, nx: 10, ny: -110, nr: 0, fx: 60, fy: -330, fr: 190, ax: 80, ay: -8, ar: -66, bx: 134, by: -12, br: -76, face: 'ko', cl: 1.35, k: .45 }, downF: { y: 50, lean: 82, hr: 20, nx: -30, ny: -320, nr: 180, fx: 30, fy: -350, fr: 180, ax: -136, ay: -8, ar: 70, bx: -92, by: -10, br: 74, face: 'ko', k: .45 },
        getupA: { y: 52, sq: .94, lean: -12, hr: 14, hy: 8, nx: -128, ny: -106, fx: 100, fy: -130, ax: 72, ay: -6, ar: -52, bx: 128, by: -6, br: -58, face: 'blink', k: .28 }, getupF: { y: 52, sq: .94, lean: 48, hr: -10, hy: 10, nx: 60, ny: -110, fx: 130, fy: -120, ax: -120, ay: -6, ar: 56, bx: -44, by: -2, br: 28, face: 'blink', k: .28 },
        getup: { y: 50, sq: .84, lean: 21, hr: 8, hy: 18, nx: -74, ny: -110, fx: 104, fy: -110, ax: -66, ay: -4, ar: 22, bx: 60, face: 'blink', k: .3 },
        guardA: { y: 28, sq: .9, lean: -23, nx: 60, ny: -268, nb: -34, nr: 170, fx: 108, fy: -244, fb: -44, fr: 190, hx: -34, hy: 20, ax: -88, ar: 10, bx: 80, by: -10, br: -14, face: 'blink', top: 1, k: .78 },
        dizzy: { hy: 6, nx: -100, ny: -100, fx: 100, fy: -110, face: 'ko', k: .2 },
        win: { lean: -8, hr: -34, hx: -12, hy: -10, nx: -118, ny: -190, nb: 60, nr: 40, fx: 122, fy: -190, fb: -60, fr: -40, face: 'bite', k: .2 }, lose: { y: 12, lean: 18, hr: 18, hy: 16, hx: 10, nx: -70, ny: -100, fx: 80, fy: -110, face: 'blink', k: .15 }
      }
    },
    // One egg is both head and body: hx, hy and hr turn his face on the shell. w and fr turn the bricks he carries; bare hides them.
    humpty: {
      scale: 1.1 * B.SIZE, mid: -183, hip: -62, stride: 32, breath: .09,
      slam: [[21, 'slama'], [38, 'slamb'], [54, 'slamw'], [999, 'slamc']], ult: [[33, 'ulta'], [94, 'ultb'], [999, '']],
      base: { oy: 0, y: 0, lean: 0, sq: 1, hx: 0, hy: 0, hr: 0, nx: -112, ny: -88, nb: 30, nr: 0, fx: 134, fy: -178, fb: 28, fr: -8, ax: -48, ay: 0, ar: 0, bx: 42, by: 0, br: 0, spin: 0, turn: 1, cl: 0, w: 10, bs: 1, k: .26 },
      pose: {
        walkF: { lean: 5, hx: 4 }, walkB: { lean: -6, hx: -4 },
        crouch: { y: 40, sq: .82, lean: 4, hy: 8, ax: -66, bx: 60, nx: -122, ny: -70, fx: 136, fy: -150, k: .38 },
        squat: { y: 34, sq: .8, hy: 8, nx: -124, ny: -60, fx: 130, fy: -120, k: .55 },
        rise: { sq: 1.06, lean: 3, ax: -40, ay: -26, ar: 34, bx: 40, by: -38, br: -10, nx: -132, ny: -70, fx: 142, fy: -130, cl: -.3 },
        fall: { ax: -56, ay: -16, ar: 20, bx: 54, by: -22, br: 4, nx: -140, ny: -230, fx: 150, fy: -250, cl: 1, hy: 4 },
        land: { y: 26, sq: .82, hy: 8, k: .6 },
        stepF: { y: 8, lean: 14, hx: 8, ax: -78, ay: -6, ar: 24, bx: 64, by: -12, br: -10, k: .5 }, stepB: { y: 8, lean: -13, hx: -8, ax: -70, ay: -10, bx: 60, by: -6, br: -12, face: 'guard', k: .5 },
        graba: { lean: -6, nx: -130, ny: -200, fx: 110, fy: -230, bare: 1, k: .45 }, grabb: { lean: 17, hx: 8, nx: 120, ny: -110, nb: -30, fx: 184, fy: -196, fb: -10, ax: -76, bx: 64, face: 'yell', bare: 1, top: 1, k: .66 },
        slama: { y: 20, sq: .92, lean: 28, hx: 10, hy: 8, nx: 118, ny: -66, nb: -20, fx: 176, fy: -86, fb: -10, ax: -74, bx: 66, face: 'guard', bare: 1, top: 1, k: .5 },
        slamb: { y: 6, sq: 1.02, nx: -140, ny: -180, fx: 146, fy: -190, face: 'happy', bare: 1, k: .3 }, slamw: { nx: -146, ny: -236, nb: 10, fx: 150, fy: -246, fb: 10, hx: 8, hy: 6, face: 'hurt', bare: 1, k: .3 },
        slamc: { oy: 20, spin: 74, nx: -130, ny: -270, fx: 140, fy: -290, ax: -66, ay: -26, ar: 40, bx: 66, by: -30, br: -20, hx: 8, face: 'yell', bare: 1, k: .3 },
        held: { lean: -10, nx: -120, ny: -250, fx: 130, fy: -260, ax: -40, ay: -16, ar: -20, bx: 52, by: -26, br: -24, face: 'hurt', bare: 1, k: .5 },
        thrown: { nx: -130, ny: -250, fx: 140, fy: -270, ax: -36, ay: -20, ar: -24, bx: 64, by: -36, br: -30, face: 'hurt', bare: 1, cl: -.5, k: .6 },

        block: { y: 6, lean: -8, nx: 64, ny: -150, nb: -30, w: 84, fx: 112, fy: -206, fb: 30, fr: 88, hx: -10, ax: -58, bx: 54, face: 'guard', top: 1, k: .5 },
        guard: { y: 10, lean: -15, nx: 58, ny: -150, nb: -30, w: 88, fx: 104, fy: -206, fb: 30, fr: 92, hx: -14, ax: -66, bx: 60, face: 'guard', top: 1, k: .65 },
        guardA: { y: 20, sq: .92, lean: -22, nx: 58, ny: -152, nb: -34, w: 96, fx: 102, fy: -210, fb: 34, fr: 98, hx: -18, hy: 4, ax: -80, ar: 10, bx: 72, by: -10, br: -14, face: 'guard', top: 1, k: .78 },
        L1a: { lean: -8, fx: 96, fy: -216, fb: 44, fr: 10, k: .55 }, L1b: { lean: 11, hx: 8, fx: 178, fy: -196, fb: 4, fr: 0, bx: 58, face: 'yell', k: .74 },
        L2a: { lean: 4, bx: 44, by: -50, br: -10, k: .55 }, L2b: { lean: -15, hx: 4, bx: 158, by: -96, br: -58, nx: -128, ny: -110, fx: 128, fy: -200, ax: -34, face: 'yell', k: .72 },
        Ha: { lean: -17, sq: 1.04, hx: -8, hy: -4, fx: 70, fy: -352, fb: 26, fr: -70, nx: -134, ny: -110, bx: 50, by: -10, face: 'yell', k: .32 }, Hb: { y: 8, lean: 17, sq: .97, hx: 12, hy: 6, fx: 184, fy: -152, fb: 34, fr: 74, nx: -130, ny: -140, ax: -80, ay: -8, ar: 24, bx: 68, face: 'yell', bs: 1.25, k: .64 },
        cLa: { y: 40, sq: .82, lean: -4, ax: -58, bx: 50, k: .58 }, cLb: { y: 42, sq: .82, lean: -13, ax: -52, bx: 160, by: -6, br: -12, face: 'yell', k: .72 },
        cHa: { y: 48, sq: .72, lean: 12, hy: 10, nx: -118, ny: -60, fx: 128, fy: -110, face: 'guard', k: .5 }, cHb: { oy: -34, sq: 1.17, lean: 13, hy: -14, nx: -110, ny: -50, fx: 120, fy: -84, ax: -30, ay: 10, ar: 30, bx: 26, by: 12, br: 26, face: 'yell', cl: .9, k: .6 },
        aLa: { by: -36, bx: 34, k: .6 }, aLb: { lean: -10, bx: 116, by: -16, br: -16, ax: -22, ay: -40, ar: 36, nx: -130, ny: -170, face: 'yell', k: .7 },
        aHa: { oy: -14, sq: .84, hy: 10, ax: -20, ay: -56, ar: -20, bx: 60, by: -58, br: 10, nx: -116, ny: -80, fx: 124, fy: -110, face: 'guard', k: .4 }, aHb: { oy: 40, sq: 1.08, ax: 60, ay: -104, ar: -50, bx: 118, by: -112, br: -60, nx: -124, ny: -272, fx: 132, fy: -290, face: 'yell', cl: 1.2, k: .5 },
        spNa: { y: 30, sq: .84, lean: 20, hy: 8, hx: 8, nx: -20, ny: -50, nb: 30, fx: 140, fy: -56, bare: 1, face: 'guard', k: .4 }, spNb: { sq: 1.06, lean: -9, hy: -6, nx: -96, ny: -262, nb: 34, fx: 156, fy: -290, fb: 20, bare: 1, face: 'happy', k: .5 },
        shovea: { lean: -8, bx: 60, by: -78, br: -20, nx: -128, ny: -130, k: .4 }, shoveb: { lean: -20, hx: 6, bx: 166, by: -124, br: -66, ax: -30, nx: -134, ny: -150, fx: 110, fy: -230, face: 'yell', k: .7 },
        spFa: { y: 36, sq: .84, lean: 16, hx: 8, hy: 8, nx: -90, ny: -70, fx: 110, fy: -90, bare: 1, face: 'guard', k: .45 }, spFb: { sq: 1, ax: -30, ay: -46, ar: 30, bx: 52, by: -44, br: -10, nx: -74, ny: -92, nb: 40, fx: 92, fy: -110, fb: 30, bare: 1, face: 'yell', k: .85 },
        ulta: { lean: -15, sq: 1.05, hx: 2, hy: -8, fx: 48, fy: -166, fb: 90, fr: -16, nx: -124, ny: -96, horn: 1, bare: 1, face: 'blink', k: .3 }, ultb: { lean: 10, hx: 8, fx: 176, fy: -226, fb: 6, nx: -128, ny: -130, ax: -66, bx: 60, bare: 1, face: 'yell', k: .4 },
        // Being hit: an egg can't fold, so he rocks, wobbles and squashes, and his face and hat do the rest.
        jabA: { lean: -13, hr: -10, hx: -14, hy: -5, nx: -118, ny: -110, fx: 126, fy: -200, ax: -54, bx: 48, face: 'hurt', cl: .3, k: .78 }, jabB: { lean: 8, hr: 10, hx: 14, hy: 6, nx: -100, ny: -80, fx: 138, fy: -150, ax: -58, bx: 40, face: 'hurt', cl: -.2, k: .78 },
        gutA: { y: 12, sq: .88, lean: 15, hx: 10, hy: 8, nx: -30, ny: -86, nb: 40, fx: 104, fy: -110, ax: -64, bx: 40, face: 'hurt', cl: .7, k: .78 },
        reelA: { sq: .96, lean: -31, hr: -14, hx: -16, hy: -8, nx: -110, ny: -262, fx: 140, fy: -280, ax: -70, bx: 74, by: -34, br: -34, face: 'hurt', cl: 1, k: .78 }, reelB: { y: 12, lean: 17, hr: 8, hx: 12, hy: 8, nx: -90, ny: -76, fx: 118, fy: -96, ax: -80, bx: 46, face: 'hurt', k: .28 },
        foldA: { y: 18, sq: .8, lean: 24, hx: 14, hy: 10, nx: 20, ny: -90, nb: 40, fx: 128, fy: -100, ax: -50, bx: 66, by: -8, br: -14, face: 'hurt', cl: .9, k: .78 }, foldB: { y: 22, sq: .88, lean: 14, hx: 10, hy: 8, nx: -70, ny: -72, fx: 108, fy: -90, ax: -70, bx: 54, face: 'hurt', k: .28 },
        launchA: { sq: 1.16, lean: -8, hy: -14, nx: -108, ny: -60, fx: 112, fy: -70, ax: -28, ay: 16, ar: 40, bx: 26, by: 22, br: 44, spin: -5, face: 'hurt', cl: 1.2, k: .68 }, launchB: { lean: -22, hy: -4, nx: -126, ny: -250, fx: 138, fy: -270, ax: -36, ay: -24, ar: -10, bx: 58, by: -50, br: -40, spin: -12, face: 'hurt', cl: .8, k: .2 },
        blastA: { sq: .88, lean: 20, hx: 12, hy: 8, nx: 30, ny: -120, nb: 34, fx: 150, fy: -150, ax: 30, ay: -40, ar: -44, bx: 90, by: -54, br: -58, spin: -10, face: 'hurt', cl: 1.1, k: .72 },
        tripA: { lean: 42, nx: -90, ny: -262, fx: 140, fy: -280, ax: -96, ay: -50, ar: 60, bx: -46, by: -76, br: 70, face: 'hurt', cl: 1, k: .58 },
        dropA: { y: 0, lean: -46, nx: -100, ny: -262, fx: 146, fy: -270, ax: 44, ay: -70, ar: -52, bx: 92, by: -92, br: -66, face: 'hurt', cl: 1.3, k: .25 },
        slamA: { spin: -88, oy: 78, sq: .94, nx: -120, ny: -240, fx: 140, fy: -250, ax: -16, ay: -28, ar: -20, bx: 64, by: -34, br: -30, face: 'ko', cl: 1.2, k: .5 },
        down: { y: -38, lean: -84, hr: -6, nx: -106, ny: -210, fx: 128, fy: -230, ax: 58, ay: -40, ar: -60, bx: 100, by: -58, br: -70, face: 'ko', cl: .9, k: .45 }, downF: { y: -38, lean: 84, nx: -110, ny: -230, fx: 116, fy: -250, ax: -100, ay: -42, ar: 66, bx: -66, by: -60, br: 70, face: 'ko', cl: .4, k: .45 },
        getupA: { y: -14, sq: .94, lean: -34, nx: -124, ny: -120, fx: 130, fy: -140, ax: 56, ay: -6, ar: -52, bx: 100, by: -6, br: -58, face: 'guard', k: .28 }, getupF: { y: -10, sq: .94, lean: 40, nx: -60, ny: -90, fx: 128, fy: -80, ax: -96, ay: -6, ar: 56, bx: -40, by: -2, br: 28, face: 'guard', k: .28 },
        getup: { y: 34, sq: .84, lean: 12, hy: 8, nx: -110, ny: -76, fx: 118, fy: -86, ax: -64, bx: 54, face: 'guard', k: .3 },
        dizzy: { nx: -112, ny: -72, fx: 118, fy: -80, face: 'ko', cl: .6, bare: 1, k: .2 },
        win: { sq: 1.04, lean: -5, nx: -118, ny: -252, nb: 24, fx: 66, fy: -330, fb: 30, hy: -6, cl: 1, bare: 1, face: 'happy', k: .25 }, lose: { y: 14, sq: .94, lean: 12, hx: 10, hy: 10, nx: -108, ny: -66, fx: 112, fy: -72, bare: 1, face: 'hurt', k: .15 }
      }
    }
  };

  // Gingerbread is built much like Red, so he borrows her stances and tumbles, then gets fights and quirks of his own.
  // prop: what he is holding, bag (of icing) or pin.
  RIG.ginger = {
    scale: 1.24 * B.SIZE, mid: -130, hip: -92, stride: 44, breath: .16,
    slam: [[23, 'slama'], [43, 'slamb'], [62, 'slamc'], [999, 'slamd']], ult: [[9, 'ulta'], [32, 'run'], [999, 'crouch']],
    base: Object.assign({}, RIG.red.base, { nx: -80, ny: -108, nb: 10, fx: 86, fy: -160, fb: 14, fr: 0, ax: -42, ay: 0, bx: 48, w: 0, k: .34 }),
    pose: Object.assign({}, RIG.red.pose, {
      walkF: { lean: 9, nx: -84, ny: -128, fx: 82, fy: -140 }, walkB: { lean: -8, nx: -80, ny: -130, fx: 84, fy: -170 },
      crouch: { y: 44, sq: .82, lean: 6, hy: 6, ax: -58, bx: 62, nx: -82, ny: -80, fx: 88, fy: -128, k: .45 }, squat: { y: 38, sq: .78, hy: 6, nx: -84, ny: -76, fx: 84, fy: -90, k: .6 },
      rise: { sq: 1.08, ax: -36, ay: -30, bx: 30, by: -50, nx: -92, ny: -190, fx: 92, fy: -230 }, fall: { ax: -52, ay: -16, bx: 56, by: -26, nx: -104, ny: -206, fx: 108, fy: -216 }, land: { y: 30, sq: .8, k: .6 },
      stepF: { y: 10, lean: 22, ax: -84, ay: -12, bx: 66, by: -16, nx: -96, ny: -150, fx: 86, fy: -120, k: .6 }, stepB: { y: 10, lean: -18, ax: -72, ay: -14, bx: 68, by: -10, nx: -90, ny: -170, fx: 96, fy: -190, face: 'guard', k: .6 },
      graba: { lean: 4, nx: -60, ny: -180, fx: 60, fy: -190, k: .55 }, grabb: { lean: 20, nx: 112, ny: -150, nb: -14, fx: 134, fy: -186, fb: -6, ax: -66, bx: 62, face: 'yell', top: 1, k: .72 },
      slama: { y: 16, lean: 32, nx: 96, ny: -92, nb: -12, fx: 142, fy: -108, fb: -8, ax: -74, bx: 66, face: 'guard', top: 1, k: .55 }, slamb: { lean: -8, sq: 1.05, nx: -64, ny: -262, nb: 12, fx: 78, fy: -272, fb: -12, ax: -30, ay: -26, bx: 44, by: -44, prop: 'pin', face: 'yell', k: .45 },
      slamc: { nx: -112, ny: -176, nb: -10, fx: 120, fy: -188, fb: -8, face: 'happy', k: .5 }, slamd: { y: 20, sq: .88, lean: 8, nx: -104, ny: -190, fx: 110, fy: -200, face: 'happy', k: .5 },
      held: { lean: -8, nx: -96, ny: -206, fx: 100, fy: -222, ax: -34, ay: -14, bx: 54, by: -26, face: 'hurt', k: .5 }, thrown: { lean: -10, nx: -96, ny: -200, fx: 104, fy: -216, ax: -24, ay: -20, bx: 62, by: -44, face: 'hurt', k: .6 },
      block: { y: 8, lean: -8, nx: 50, ny: -178, nb: -28, fx: 82, fy: -206, fb: 38, hx: -10, hy: 4, ax: -52, bx: 54, face: 'guard', top: 1, k: .6 }, guard: { y: 12, lean: -17, nx: 46, ny: -178, nb: -28, fx: 76, fy: -206, fb: 38, hx: -14, hy: 4, ax: -60, bx: 60, face: 'guard', top: 1, k: .7 },
      guardA: { y: 22, sq: .9, lean: -26, nx: 48, ny: -180, nb: -30, fx: 78, fy: -210, fb: 40, hx: -18, hy: 8, ax: -76, bx: 72, by: -10, face: 'guard', top: 1, k: .8 },
      L1a: { lean: -7, fx: 58, fy: -186, fb: 34, k: .7 }, L1b: { lean: 15, hx: 5, fx: 156, fy: -176, fb: 2, nx: -92, ny: -130, ax: -60, bx: 60, face: 'yell', k: .82 },
      L2a: { lean: -4, bx: 46, by: -62, k: .65 }, L2b: { lean: -24, bx: 158, by: -88, fx: 66, fy: -206, nx: -98, ny: -140, ax: -30, face: 'yell', k: .8 },
      Ha: { y: 34, sq: .82, lean: -10, bx: 40, by: -20, nx: -96, ny: -90, fx: 60, fy: -120, face: 'guard', k: .45 }, Hb: { oy: -58, lean: -38, bx: 160, by: -52, ax: 4, ay: -22, nx: -104, ny: -160, fx: 44, fy: -238, hr: 16, face: 'yell', k: .68 },
      cLa: { y: 44, sq: .82, lean: -4, ax: -50, bx: 46, k: .65 }, cLb: { y: 48, sq: .8, lean: -18, ax: -46, bx: 156, by: 0, nx: -92, ny: -80, fx: 60, fy: -150, face: 'yell', k: .78 },
      cHa: { y: 52, sq: .7, lean: 4, hy: 8, nx: -86, ny: -60, fx: 88, fy: -66, face: 'guard', k: .55 }, cHb: { oy: -52, sq: 1.2, lean: 5, nx: -78, ny: -248, nb: 8, fx: 104, fy: -262, fb: -8, ax: -34, ay: 10, bx: 36, by: 12, hy: -8, face: 'happy', k: .66 },
      aLa: { by: -42, bx: 34, k: .65 }, aLb: { lean: -16, bx: 124, by: -26, ax: -16, ay: -48, nx: -100, ny: -160, fx: 70, fy: -210, face: 'yell', k: .75 },
      aHa: { sq: .8, ax: -26, ay: -60, bx: 40, by: -64, nx: -90, ny: -110, fx: 92, fy: -120, face: 'guard', k: .5 }, aHb: { oy: 10, sq: 1.16, ax: -6, ay: 14, bx: 34, by: 18, nx: -78, ny: -244, fx: 88, fy: -254, face: 'happy', k: .55 },
      spNa: { lean: -10, fx: 66, fy: -204, fr: -30, nx: -90, ny: -140, prop: 'bag', face: 'guard', k: .45 }, spNb: { y: 18, sq: .94, lean: 20, hx: 6, fx: 106, fy: -106, fb: 16, fr: 26, nx: 38, ny: -96, nb: 20, ax: -66, bx: 60, prop: 'bag', face: 'happy', top: 1, k: .65 },
      spFa: { y: 32, sq: .84, lean: 24, hr: -12, nx: -96, ny: -130, fx: 72, fy: -100, ax: -80, bx: 50, face: 'idle', k: .5 }, run: { y: 6, lean: 30, hr: -18, nx: -110, ny: -172, nb: -8, fx: 96, fy: -196, face: 'happy', k: .7 }, spFb: { lean: 24, hx: 8, nx: 118, ny: -148, nb: -10, fx: 158, fy: -178, fb: -4, ax: -78, bx: 66, face: 'yell', top: 1, k: .75 },
      ulta: { y: 34, sq: .82, lean: 26, hr: -12, nx: -100, ny: -140, fx: 76, fy: -100, ax: -86, bx: 48, face: 'guard', k: .45 },
      gutA: Object.assign({}, RIG.red.pose.gutA, { nx: 30, ny: -112, fx: 74, fy: -106, top: 1 }), reelA: Object.assign({}, RIG.red.pose.reelA, { nx: -100, ny: -196, fx: 104, fy: -214 }), foldA: Object.assign({}, RIG.red.pose.foldA, { nx: 86, ny: -118, fx: 118, fy: -140, top: 1 }), jabA: Object.assign({}, RIG.red.pose.jabA, { nx: -88, ny: -116, fx: 84, fy: -178 }), jabB: Object.assign({}, RIG.red.pose.jabB, { nx: -78, ny: -96, fx: 92, fy: -130 }),
      down: { y: 48, lean: -84, hr: -14, nx: -66, ny: -200, fx: 92, fy: -186, ax: 72, ay: 6, bx: 104, by: -22, face: 'ko', k: .45 }, downF: { y: 48, lean: 84, hr: 10, nx: -92, ny: -190, fx: 74, fy: -206, ax: -106, ay: 6, bx: -84, by: -22, face: 'ko', k: .45 },
      dizzy: { nx: -82, ny: -78, fx: 84, fy: -84, face: 'ko', k: .2 }, win: { nx: -86, ny: -236, fx: 96, fy: -250, face: 'happy', k: .35 }, lose: { y: 12, lean: 14, hr: 12, hy: 8, nx: -72, ny: -72, fx: 70, fy: -76, face: 'hurt', k: .15 }
    })
  };
  // The Queen and the Godmother stand taller at the waist than Red, so her tumbles are lifted to fit them, then each gets her own manners.
  const REACT = ['held', 'thrown', 'jabA', 'jabB', 'gutA', 'reelA', 'reelB', 'foldA', 'foldB', 'launchA', 'launchB', 'blastA', 'tripA', 'dropA', 'slamA', 'down', 'downF', 'getupA', 'getupF', 'getup'];
  const borrow = (up, sink, legs) => { const o = {}; for (const k of REACT) { const q = Object.assign({}, RIG.red.pose[k]); if ('ny' in q) q.ny -= up; if ('fy' in q) q.fy -= up; delete q.w; delete q.bs; const flat = Math.abs(q.lean || 0) > 48 ? 1 : 0; if (q.y) q.y += sink * flat; if ('ax' in q) q.ax *= flat ? legs : 1.15; if ('bx' in q) q.bx *= flat ? legs : 1.15; o[k] = q; } return o; };
  // w turns the mirror (0 is upright), mir is the look on its face, apple puts one in her other hand.
  RIG.queen = {
    scale: .9 * B.SIZE, mid: -190, hip: -166, stride: 34, breath: .075, shoulder: [[-26, -228], [30, -226]],
    slam: [[24, 'slama'], [36, 'slamb'], [48, 'slamt'], [51, 'slamb'], [57, 'slamt'], [999, 'gloat']], ult: [[23, 'ulta'], [999, 'ultb']], extra: { fairest: 'gloat' },
    base: Object.assign({}, RIG.red.base, { nx: -92, ny: -172, nb: 20, nr: 0, fx: 92, fy: -196, fb: 22, fr: 0, ax: -44, ay: 0, bx: 40, w: -8, k: .27 }),
    pose: Object.assign({}, borrow(84, 84, 1.7), {
      walkF: { lean: 4 }, walkB: { lean: -4 },
      crouch: { y: 74, sq: .84, lean: 6, hy: 8, ax: -56, bx: 58, nx: -96, ny: -160, fx: 100, fy: -186, k: .38 }, squat: { y: 54, sq: .84, ax: -52, bx: 52, k: .55 },
      rise: { sq: 1.05, ax: -26, ay: -26, bx: 34, by: -40, br: -10, nx: -104, ny: -220, fx: 100, fy: -262, cl: -.5 }, fall: { ax: -40, ay: -14, bx: 48, by: -20, nx: -120, ny: -268, w: -30, fx: 116, fy: -280, cl: .9 }, land: { y: 38, sq: .88, k: .6 },
      stepF: { y: 10, lean: 13, ax: -74, ay: -6, ar: 22, bx: 60, by: -10, br: -8, cl: .5, k: .55 }, stepB: { y: 8, lean: -13, ax: -66, ay: -8, bx: 58, by: -6, br: -12, cl: -.4, face: 'guard', k: .55 },
      graba: { lean: -4, nx: -70, ny: -230, fx: 60, fy: -250, k: .5 }, grabb: { lean: 18, nx: 126, ny: -214, nb: -20, w: 24, fx: 150, fy: -236, fb: -4, ax: -70, bx: 62, face: 'yell', top: 1, k: .68 },
      slama: { lean: -8, nx: -96, ny: -190, fx: 128, fy: -300, fb: -10, face: 'yell', k: .4 }, slamb: { lean: 2, nx: -88, ny: -160, w: -14, mir: 'ouch', fx: 84, fy: -226, fb: 30, face: 'idle', k: .4 }, slamt: { lean: 9, nx: -90, ny: -166, w: -14, mir: 'ouch', fx: 152, fy: -238, fb: 6, face: 'idle', k: .75 },
      gloat: { lean: -9, sq: 1.02, hr: -8, nx: -104, ny: -206, w: -16, mir: 'laugh', fx: 52, fy: -266, fb: 44, face: 'happy', k: .3 },
      block: { y: 8, lean: -7, nx: 66, ny: -204, nb: -26, w: 6, mir: 'ouch', fx: 74, fy: -160, hx: -8, hy: 4, ax: -54, bx: 52, face: 'guard', top: 1, k: .55 }, guard: { y: 12, lean: -14, nx: 60, ny: -204, nb: -26, w: 2, mir: 'ouch', fx: 68, fy: -160, hx: -12, hy: 4, ax: -62, bx: 58, face: 'guard', top: 1, k: .7 }, guardA: { y: 26, sq: .93, lean: -22, nx: 60, ny: -206, nb: -30, w: -8, mir: 'ouch', fx: 68, fy: -166, hx: -14, hy: 8, ax: -76, bx: 68, by: -8, face: 'guard', top: 1, k: .8 },
      L1a: { lean: -6, fx: 40, fy: -284, fb: 40, k: .6 }, L1b: { lean: 12, hx: 5, fx: 178, fy: -254, fb: -8, fr: 60, bx: 54, face: 'yell', k: .76 },
      L2a: { lean: -4, bx: 40, by: -64, br: -14, k: .55 }, L2b: { lean: -15, bx: 172, by: -128, br: -46, fx: 80, fy: -240, nx: -108, ny: -190, ax: -34, face: 'yell', cl: .4, k: .74 },
      Ha: { lean: -15, nx: -128, ny: -262, nb: 24, w: -64, mir: 'ouch', fx: 80, fy: -216, ax: -52, bx: 48, face: 'yell', k: .36 }, Hb: { lean: 18, hx: 6, nx: 134, ny: -222, nb: -24, w: 82, bs: 1.25, mir: 'ouch', fx: -40, fy: -196, fb: -20, ax: -82, ar: 28, ay: -6, bx: 64, face: 'yell', top: 1, cl: .7, k: .64 },
      cLa: { y: 72, sq: .84, ax: -52, bx: 46, k: .6 }, cLb: { y: 76, sq: .84, lean: -11, ax: -48, bx: 180, by: -8, br: -8, face: 'yell', k: .74 },
      cHa: { y: 70, sq: .8, lean: 20, hr: 14, hy: 8, nx: -100, ny: -150, fx: 96, fy: -160, face: 'guard', k: .5 }, cHb: { y: -14, sq: 1.1, lean: 8, hr: 6, hy: -10, nx: -116, ny: -140, w: -30, mir: 'ouch', fx: 106, fy: -176, ax: -28, bx: 34, by: -8, bs: 1.22, face: 'happy', cl: .6, k: .62 },
      aLa: { by: -56, bx: 34, k: .6 }, aLb: { lean: -10, bx: 128, by: -34, br: -14, ax: -20, ay: -44, ar: 30, nx: -110, ny: -230, face: 'yell', cl: .7, k: .7 },
      aHa: { lean: -14, nx: -60, ny: -330, nb: 24, w: -30, mir: 'ouch', ax: -26, ay: -34, bx: 30, by: -34, face: 'yell', k: .5 }, aHb: { lean: 26, nx: 128, ny: -160, nb: -24, w: 112, bs: 1.25, mir: 'ouch', ax: -50, ay: -40, ar: 40, bx: 18, by: -30, face: 'yell', top: 1, cl: 1, k: .6 },
      spNa: { lean: -11, fx: 40, fy: -300, fb: 34, apple: 1, nx: -96, ny: -160, face: 'idle', k: .42 }, spNb: { y: 6, lean: 12, fx: 150, fy: -190, fb: 6, nx: -98, ny: -178, mir: 'laugh', face: 'happy', bx: 52, k: .6 },
      spFa: { lean: -4, nx: 60, ny: -210, nb: -26, w: 10, mir: 'focus', top: 1, face: 'idle', k: .7 }, spFb: { lean: -2, nx: 104, ny: -216, nb: -22, w: 8, bs: 1.3, mir: 'focus', fx: 60, fy: -168, ax: -54, bx: 52, face: 'idle', top: 1, k: .75 },
      ulta: { lean: -10, sq: 1.04, nx: -20, ny: -352, nb: 20, w: 0, bs: 1.25, mir: 'focus', fx: 108, fy: -270, face: 'yell', top: 1, k: .28 }, ultb: { lean: 14, nx: 128, ny: -240, nb: -20, w: 34, bs: 1.45, mir: 'laugh', fx: -30, fy: -200, fb: -20, ax: -70, bx: 60, face: 'happy', top: 1, k: .62 },
      dizzy: { nx: -78, ny: -148, w: -60, fx: 74, fy: -160, face: 'ko', mir: 'ouch', k: .2 }, win: { lean: -6, hr: -6, nx: 74, ny: -270, nb: -34, w: 2, mir: 'laugh', fx: 96, fy: -166, fb: 40, face: 'happy', top: 1, k: .22 }, lose: { y: 10, lean: 13, hr: 12, hy: 6, nx: -70, ny: -140, w: -110, mir: 'laugh', fx: 58, fy: -150, face: 'hurt', k: .15 }
    })
  };
  for (const k of REACT) RIG.queen.pose[k].mir = 'ouch';
  // fr turns the wand (0 is upright).
  RIG.fairy = {
    scale: 1.03 * B.SIZE, mid: -160, hip: -106, stride: 26, breath: .13, shoulder: [[-40, -152], [40, -152]],
    slam: [[22, 'slama'], [44, 'slamb'], [59, 'slamw'], [999, 'slamc']], ult: [[27, 'ulta'], [999, 'ultb']],
    base: Object.assign({}, RIG.red.base, { nx: -86, ny: -124, nb: 14, nr: 0, fx: 98, fy: -132, fb: 18, fr: 14, ax: -36, ay: 0, bx: 36, w: 0, k: .3 }),
    pose: Object.assign({}, borrow(16, 34, 1.15), {
      walkF: { lean: 6 }, walkB: { lean: -6 },
      crouch: { y: 48, sq: .82, lean: 4, hy: 6, ax: -48, bx: 50, nx: -92, ny: -100, fx: 104, fy: -116, k: .4 }, squat: { y: 38, sq: .8, hy: 6, k: .55 },
      rise: { sq: 1.07, ax: -24, ay: -24, bx: 26, by: -34, nx: -100, ny: -206, fx: 104, fy: -214, fr: -10, cl: -.5 }, fall: { ax: -36, ay: -12, bx: 42, by: -18, nx: -112, ny: -212, fx: 114, fy: -220, fr: 20, cl: 1 }, land: { y: 28, sq: .82, k: .6 },
      stepF: { y: 6, lean: 16, ax: -62, ay: -8, ar: 20, bx: 54, by: -12, nx: -100, ny: -150, k: .55 }, stepB: { y: 6, lean: -15, ax: -56, ay: -10, bx: 54, by: -8, face: 'hurt', k: .55 },
      graba: { lean: -4, nx: -80, ny: -200, fx: 70, fy: -210, fr: -20, k: .5 }, grabb: { lean: 21, nx: 112, ny: -130, nb: -20, fx: 146, fy: -168, fb: -4, fr: 60, ax: -60, bx: 54, face: 'happy', top: 1, k: .66 },
      slama: { lean: -8, nx: -96, ny: -170, fx: 122, fy: -190, fr: 24, face: 'happy', k: .4 }, slamb: { lean: -12, sq: 1.05, hr: -8, nx: -100, ny: -190, fx: 112, fy: -236, fb: -8, fr: 20, face: 'happy', k: .3 }, slamw: { lean: 6, hr: 8, nx: 62, ny: -176, nb: -30, fx: 96, fy: -168, fb: 40, fr: 6, face: 'guard', top: 1, k: .5 }, slamc: { lean: -14, hx: -8, nx: 40, ny: -206, nb: -60, fx: 72, fy: -214, fb: 60, fr: -40, face: 'hurt', top: 1, k: .6 },
      block: { y: 8, lean: -9, nx: 56, ny: -160, nb: -28, fx: 88, fy: -150, fb: 34, fr: -24, hx: -10, hy: 4, ax: -46, bx: 46, face: 'guard', top: 1, k: .55 }, guard: { y: 12, lean: -17, nx: 52, ny: -160, nb: -28, fx: 82, fy: -150, fb: 34, fr: -30, hx: -14, hy: 4, ax: -54, bx: 52, face: 'guard', top: 1, k: .7 }, guardA: { y: 22, sq: .9, lean: -26, nx: 52, ny: -164, nb: -30, fx: 82, fy: -156, fb: 38, fr: -40, hx: -16, hy: 8, ax: -66, bx: 60, by: -8, face: 'hurt', top: 1, k: .8 },
      L1a: { lean: -7, fx: 70, fy: -190, fb: 34, fr: -40, k: .56 }, L1b: { lean: 14, hx: 5, fx: 128, fy: -152, fb: 2, fr: 76, bx: 48, face: 'yell', k: .74 },
      L2a: { lean: -4, bx: 38, by: -46, br: -14, k: .55 }, L2b: { lean: -20, bx: 150, by: -92, br: -46, fx: 82, fy: -190, fr: -20, nx: -100, ny: -160, ax: -26, face: 'happy', cl: .5, k: .74 },
      Ha: { lean: -20, sq: 1.03, fx: 14, fy: -262, fb: 30, fr: -60, nx: -96, ny: -150, ax: -44, bx: 44, by: -12, face: 'happy', k: .32 }, Hb: { y: 8, lean: 22, hx: 8, fx: 146, fy: -138, fb: -10, fr: 88, bs: 1.45, nx: -104, ny: -176, ax: -70, ay: -10, ar: 28, bx: 56, face: 'yell', cl: .9, k: .64 },
      cLa: { y: 46, sq: .82, ax: -44, bx: 38, k: .58 }, cLb: { y: 50, sq: .8, lean: -16, ax: -40, bx: 156, by: -4, br: -8, face: 'happy', k: .74 },
      cHa: { y: 48, sq: .76, lean: 10, hy: 8, nx: -90, ny: -90, fx: 80, fy: -80, fr: 60, face: 'guard', k: .48 }, cHb: { oy: -20, sq: 1.15, lean: -6, nx: -92, ny: -226, fx: 62, fy: -262, fb: -8, fr: 6, bs: 1.45, ax: -26, ay: 6, bx: 30, by: 8, face: 'happy', cl: .8, k: .6 },
      aLa: { by: -40, bx: 32, k: .6 }, aLb: { lean: -14, bx: 124, by: -26, br: -14, ax: -16, ay: -44, ar: 40, nx: -100, ny: -190, fx: 90, fy: -190, face: 'happy', cl: .7, k: .7 },
      aHa: { sq: .84, ax: -24, ay: -48, bx: 34, by: -50, nx: -96, ny: -120, fx: 100, fy: -130, face: 'guard', k: .45 }, aHb: { oy: 10, sq: 1.08, ax: -40, ay: -14, ar: -10, bx: 48, by: -14, br: 10, nx: -108, ny: -226, fx: 104, fy: -240, fr: 10, face: 'yell', cl: 1.2, k: .5 },
      spNa: { lean: -13, fx: 30, fy: -228, fb: 34, fr: -46, nx: -90, ny: -140, face: 'happy', k: .4 }, spNb: { lean: 13, hx: 5, fx: 136, fy: -168, fb: 4, fr: 72, bs: 1.25, nx: -98, ny: -166, ax: -54, bx: 48, face: 'yell', k: .66 },
      spFa: { lean: -10, sq: 1.03, hr: -10, fx: 62, fy: -246, fb: 10, fr: -10, nx: -90, ny: -150, face: 'happy', k: .34 }, spFb: { y: 6, lean: 10, fx: 120, fy: -118, fb: 10, fr: 104, bs: 1.25, nx: -98, ny: -190, face: 'happy', k: .6 },
      ulta: { oy: -8, lean: -14, sq: 1.06, hr: -10, fx: 40, fy: -272, fb: 14, bs: 1.5, nx: -100, ny: -210, ax: -24, ay: 4, bx: 28, by: 4, face: 'happy', k: .26 }, ultb: { y: 8, lean: 18, hx: 8, fx: 140, fy: -160, fb: 0, fr: 78, bs: 1.6, nx: -110, ny: -190, ax: -66, ay: -6, ar: 24, bx: 54, face: 'yell', cl: .8, k: .62 },
      dizzy: { nx: -82, ny: -96, fx: 86, fy: -100, fr: 70, face: 'ko', k: .2 }, win: { nx: -88, ny: -220, fx: 78, fy: -240, fr: 10, bs: 1.25, face: 'happy', k: .28 }, lose: { y: 12, lean: 14, hr: 12, hy: 8, nx: -76, ny: -84, fx: 74, fy: -90, fr: 120, face: 'hurt', k: .15 }
    })
  };
  // Jack is Red's height, the Giant is hung like the Wolf: each borrows those stances and tumbles, then fights in his own way.
  // w turns whatever is in the near hand (0 is upright): beanpole or hatchet, wooden spoon.   prop: axe, bean, or none for empty hands.
  const plain = src => { const o = {}; for (const k in src) { o[k] = Object.assign({}, src[k]); delete o[k].w; delete o[k].bs; } return o; };
  RIG.jack = {
    scale: 1.2 * B.SIZE, mid: -130, hip: -75, stride: 36, breath: .12, neck: [0, -166], head: [0, -54], shoulder: [[-26, -146], [24, -146]], limb: [17, 19],
    slam: [[24, 'slama'], [40, 'slamb'], [52, 'slamw'], [999, 'slamc']], ult: [[23, 'ulta'], [999, 'ultb']],
    base: Object.assign({}, RIG.red.base, { nx: -70, ny: -106, nb: 14, fx: 70, fy: -138, fb: 26, fr: 0, w: 8, k: .31 }),
    pose: Object.assign(plain(RIG.red.pose), {
      walkF: { lean: 6, w: 14 }, walkB: { lean: -5, w: 2 }, stepF: { y: 14, lean: 18, sq: .95, ax: -68, ay: -6, ar: 24, bx: 62, by: -12, w: -40, k: .56 },
      graba: { lean: 6, nx: -60, ny: -160, fx: 50, fy: -170, w: -20, k: .5 }, grabb: { lean: 21, nx: 108, ny: -130, nb: -12, fx: 132, fy: -170, fb: 2, ax: -62, bx: 58, prop: 'none', face: 'happy', top: 1, k: .7 },
      slama: { y: 16, lean: 22, fx: 116, fy: -66, fb: -6, nx: -78, ny: -110, w: -20, prop: 'bean', face: 'happy', k: .5 }, slamb: { lean: -12, hr: -12, fx: 62, fy: -214, fb: 26, nx: -70, ny: -96, prop: 'none', face: 'happy', k: .35 },
      slamw: { lean: -16, nx: -66, ny: -214, nb: 20, w: -56, fx: 34, fy: -210, fb: 16, bs: 1.2, prop: 'axe', face: 'guard', top: 1, k: .45 }, slamc: { y: 14, lean: 22, nx: 104, ny: -108, nb: -16, w: 96, bs: 1.2, fx: 76, fy: -86, ax: -66, bx: 58, prop: 'axe', face: 'happy', top: 1, k: .7 },
      block: { y: 8, lean: -7, nx: 62, ny: -150, nb: -22, w: 4, fx: 54, fy: -196, hx: -8, hy: 4, bx: 48, ax: -42, face: 'guard', top: 1, k: .55 }, guard: { y: 12, lean: -15, nx: 56, ny: -150, nb: -22, w: 0, fx: 48, fy: -196, hx: -12, hy: 4, bx: 54, ax: -50, face: 'guard', top: 1, k: .7 }, guardA: { y: 24, sq: .92, lean: -25, nx: 58, ny: -154, nb: -26, w: -8, fx: 50, fy: -200, hx: -16, hy: 8, bx: 66, by: -10, ax: -66, face: 'guard', top: 1, k: .8 },
      L1a: { lean: -6, fx: 22, fy: -168, fb: 34, w: 2, k: .6 }, L1b: { lean: 15, fx: 142, fy: -178, fb: 4, nx: -88, ny: -120, w: -24, bx: 54, hx: 4, face: 'happy', k: .76 },
      L2a: { lean: -8, nx: -50, ny: -140, w: 70, k: .6 }, L2b: { lean: 16, nx: 84, ny: -134, nb: -16, w: 86, fx: 40, fy: -150, ax: -62, bx: 58, face: 'yell', top: 1, k: .78 },
      Ha: { lean: -18, nx: -80, ny: -214, nb: 20, w: -62, fx: 60, fy: -190, hr: -5, ax: -46, bx: 44, by: -10, face: 'yell', k: .4 }, Hb: { y: 6, lean: 19, nx: 100, ny: -156, nb: -14, w: 98, bs: 1.12, fx: 48, fy: -128, ax: -74, ar: 34, ay: -8, bx: 62, hx: 6, face: 'yell', top: 1, k: .64 },
      cLa: { y: 48, sq: .85, lean: 2, nx: -70, ny: -70, w: 100, ax: -40, bx: 40, k: .6 }, cLb: { y: 52, sq: .84, lean: 14, nx: 86, ny: -52, nb: -10, w: 98, fx: 60, fy: -120, ax: -52, bx: 48, face: 'yell', top: 1, k: .76 },
      cHa: { y: 46, sq: .82, lean: 14, nx: -30, ny: -66, w: 128, face: 'guard', top: 1, k: .5 }, cHb: { oy: -26, y: -10, sq: 1.07, lean: -9, nx: 66, ny: -244, nb: -26, w: 6, bs: 1.12, fx: -30, fy: -140, hr: -12, ax: -24, ay: 8, bx: 34, by: -30, face: 'yell', top: 1, k: .62 },
      aHa: { lean: -16, nx: -46, ny: -260, nb: 24, w: -46, ax: -26, ay: -40, ar: 34, by: -30, face: 'yell', k: .5 }, aHb: { lean: 28, nx: 98, ny: -112, nb: -18, w: 132, bs: 1.12, ax: -56, ay: -46, ar: 60, bx: 10, by: -34, face: 'yell', top: 1, k: .62 },
      spNa: { lean: -12, fx: 34, fy: -222, fb: 34, w: 2, prop: 'bean', face: 'happy', k: .42 }, spNb: { y: 14, lean: 22, fx: 124, fy: -92, fb: 4, w: -20, nx: -84, ny: -120, ax: -54, bx: 54, face: 'happy', k: .62 },
      spFa: { y: 26, sq: .88, lean: 20, hr: -10, fx: 40, fy: -110, nx: -88, ny: -120, w: -50, face: 'idle', k: .5 }, spFb: { y: 10, lean: 34, hr: -14, fx: 146, fy: -120, fb: -4, nx: -96, ny: -150, w: -76, ax: -84, ay: -12, ar: 34, bx: 58, by: -6, face: 'happy', k: .68 },
      ulta: { oy: -14, lean: -14, sq: 1.05, hr: -8, nx: -76, ny: -232, w: -8, fx: 66, fy: -244, prop: 'bean', ax: -28, ay: -12, bx: 32, by: -18, face: 'yell', k: .3 }, ultb: { y: 18, lean: 24, nx: -96, ny: -170, w: -50, fx: 138, fy: -120, fb: 0, ax: -66, bx: 58, face: 'happy', k: .6 },
      dizzy: { nx: -66, ny: -84, w: 46, fx: 54, fy: -84, fb: 14, face: 'ko', k: .2 }, win: { lean: -4, nx: -76, ny: -140, w: 2, fx: 56, fy: -262, fb: -14, face: 'happy', k: .3 }, lose: { y: 10, lean: 16, hr: 14, hy: 8, nx: -56, ny: -80, w: 30, fx: 34, fy: -72, fb: 10, face: 'hurt', k: .15 }
    })
  };
  RIG.giant = {
    scale: 1.1 * B.SIZE, mid: -170, hip: -110, stride: 46, breath: .07, neck: [8, -312], head: [0, 0], shoulder: [[-92, -276], [88, -276]], limb: [50, 44],
    slam: [[30, 'slama'], [47, 'slamb'], [57, 'slamw'], [999, 'slamc']], ult: [[33, 'ulta'], [999, 'ultb']],
    base: Object.assign({}, RIG.wolf.base, { nx: -142, ny: -140, nb: 26, nr: 0, fx: 146, fy: -156, fb: -24, fr: 0, ax: -58, bx: 50, w: -14, k: .24 }),
    pose: Object.assign(plain(RIG.wolf.pose), {
      crouch: { y: 48, sq: .8, lean: 8, hy: 12, ax: -78, bx: 70, nx: -146, ny: -130, fx: 142, fy: -146, k: .34 }, squat: { y: 40, sq: .82, lean: 6, hy: 8, k: .5 },
      rise: { sq: 1.05, ax: -50, ay: -30, ar: 30, bx: 52, by: -46, br: -12, nx: -150, ny: -200, fx: 146, fy: -250, w: -30 }, fall: { ax: -62, ay: -14, ar: 18, bx: 64, by: -24, nx: -166, ny: -280, fx: 160, fy: -290, w: 10 },
      graba: { lean: -4, nx: -156, ny: -240, fx: 130, fy: -290, k: .45 }, grabb: { lean: 17, nx: 120, ny: -190, nb: -30, fx: 172, fy: -240, fb: -14, ax: -84, bx: 74, prop: 'none', face: 'yell', top: 1, k: .62 },
      slama: { lean: -4, sq: 1.02, fx: 172, fy: -330, fb: 10, nx: -140, ny: -150, prop: 'none', face: 'idle', k: .4 }, slamb: { lean: 6, hx: 8, hr: 6, fx: 172, fy: -334, fb: 10, nx: 34, ny: -250, nb: -50, prop: 'none', face: 'idle', top: 1, k: .35 },
      slamw: { lean: -8, hx: -4, fx: 170, fy: -334, fb: 10, nx: 26, ny: -264, nb: -56, prop: 'none', face: 'happy', top: 1, k: .4 }, slamc: { lean: 15, hx: 8, fx: 120, fy: -350, fb: 10, nx: 176, ny: -250, nb: -20, ax: -84, bx: 76, prop: 'none', face: 'happy', top: 1, k: .72 },
      block: { y: 10, lean: -7, nx: 76, ny: -236, nb: -30, w: 6, fx: 112, fy: -290, fb: -30, hx: -10, hy: 6, ax: -70, bx: 66, face: 'guard', top: 1, k: .48 }, guard: { y: 14, lean: -13, nx: 70, ny: -236, nb: -30, w: 2, fx: 104, fy: -290, fb: -30, hx: -14, hy: 6, ax: -80, bx: 72, face: 'guard', top: 1, k: .62 }, guardA: { y: 26, sq: .92, lean: -20, nx: 70, ny: -242, nb: -34, w: -8, fx: 104, fy: -296, fb: -34, hx: -18, hy: 10, ax: -92, bx: 84, by: -8, face: 'guard', top: 1, k: .75 },
      L1a: { lean: -8, fx: 90, fy: -376, fb: -30, k: .5 }, L1b: { lean: 14, hx: 6, fx: 196, fy: -256, fb: -8, bx: 66, face: 'happy', k: .7 },
      L2a: { lean: 2, bx: 50, by: -60, br: 6, k: .5 }, L2b: { lean: -13, bx: 176, by: -84, br: -30, nx: -156, ny: -190, fx: 150, fy: -230, ax: -40, face: 'yell', k: .7 },
      Ha: { lean: -17, sq: 1.03, nx: -150, ny: -330, nb: 30, w: -58, fx: 130, fy: -260, ax: -66, bx: 58, by: -10, face: 'yell', k: .26 }, Hb: { y: 10, lean: 20, hx: 8, hy: 4, nx: 138, ny: -190, nb: -26, w: 98, bs: 1.12, fx: 70, fy: -180, ax: -100, ar: 26, ay: -8, bx: 80, face: 'yell', top: 1, k: .62 },
      cLa: { y: 48, sq: .8, lean: 2, ax: -70, bx: 54, k: .5 }, cLb: { y: 52, sq: .8, lean: -9, ax: -66, bx: 174, by: -4, br: -10, face: 'yell', k: .7 },
      cHa: { y: 54, sq: .78, lean: 16, hy: 14, nx: 10, ny: -110, w: 128, face: 'guard', top: 1, k: .42 }, cHb: { y: -8, sq: 1.08, lean: -8, nx: 106, ny: -350, nb: -30, w: 8, bs: 1.12, fx: 60, fy: -170, hr: -10, ax: -56, bx: 60, by: -14, face: 'yell', top: 1, k: .6 },
      aLa: { fx: 90, fy: -390, by: -36, k: .5 }, aLb: { lean: 16, fx: 184, fy: -180, fb: -14, by: -28, ay: -30, ar: 26, face: 'yell', k: .68 },
      aHa: { lean: -14, nx: -90, ny: -390, nb: 30, w: -40, fx: 130, fy: -300, ay: -30, by: -40, face: 'yell', k: .42 }, aHb: { lean: 26, nx: 138, ny: -140, nb: -26, w: 128, bs: 1.12, fx: 80, fy: -170, ax: -80, ay: -34, ar: 40, bx: 50, by: -26, face: 'yell', top: 1, k: .58 },
      spNa: { lean: -13, sq: 1.04, bx: 74, by: -140, br: -8, ax: -44, nx: -168, ny: -290, w: -20, fx: 166, fy: -310, face: 'yell', k: .3 }, spNb: { y: 26, sq: .88, lean: 13, hy: 10, bx: 90, by: 0, ax: -88, nx: -172, ny: -170, w: -46, fx: 170, fy: -180, face: 'yell', k: .75 },
      spFa: { y: 52, sq: .76, lean: 12, hy: 14, nx: -160, ny: -150, w: -40, fx: 140, fy: -140, face: 'guard', k: .4 }, spFb: { oy: 6, sq: 1.02, lean: -14, ax: 40, ay: -66, ar: -46, bx: 112, by: -78, br: -52, nx: -172, ny: -330, w: -20, fx: 160, fy: -350, face: 'happy', k: .4 }, sit: { y: 84, sq: .9, lean: -8, hy: 6, ax: 74, ay: -8, ar: -50, bx: 128, by: -6, br: -56, nx: -158, ny: -190, w: -40, fx: 156, fy: -200, face: 'happy', k: .6 },
      ulta: { lean: -15, sq: 1.04, hr: -22, hx: -6, nx: -10, ny: -330, nb: -60, fx: 76, fy: -330, fb: 50, prop: 'none', face: 'yell', top: 1, k: .3 }, ultb: { y: 22, sq: .94, lean: 6, hy: 8, nx: -40, ny: -352, nb: 60, fx: 76, fy: -352, fb: -60, prop: 'none', face: 'blink', top: 1, k: .4 },
      dizzy: { nx: -120, ny: -110, w: 60, fx: 116, fy: -120, face: 'ko', k: .18 }, win: { lean: -6, hr: -6, nx: -150, ny: -330, nb: 30, w: 4, fx: 150, fy: -340, fb: -30, face: 'happy', k: .2 }, lose: { y: 12, lean: 14, hr: 14, hy: 8, nx: -110, ny: -110, w: 60, fx: 100, fy: -116, face: 'hurt', k: .14 }
    })
  };
  // Goldie keeps her porridge in the far hand (fr tips the bowl). prop: chair (w turns it), stir, or none.
  RIG.goldie = {
    scale: 1.2 * B.SIZE, mid: -130, hip: -75, stride: 32, breath: .115, neck: [2, -166], shoulder: [[-24, -148], [24, -148]],
    slam: [[24, 'slama'], [36, 'slamb'], [48, 'slamw'], [999, 'slamc']], ult: [[12, 'ulta'], [34, 'rush'], [999, 'crouch']],
    base: Object.assign({}, RIG.red.base, { nx: -50, ny: -96, nb: 30, fx: 80, fy: -124, fb: 22, fr: 0, w: 20, k: .3 }),
    pose: Object.assign(plain(RIG.red.pose), {
      walkF: { lean: 4, hr: -4, cl: .2 }, walkB: { lean: -5, cl: -.12 }, stepF: { y: 14, lean: 16, sq: .95, ax: -66, ay: -6, ar: 24, bx: 62, by: -12, nx: -70, ny: -110, k: .55 },
      crouch: { y: 46, sq: .86, lean: 4, ax: -44, bx: 52, nx: -52, ny: -90, fx: 80, fy: -112, hy: 6, k: .4 },
      graba: { lean: 6, nx: -40, ny: -160, fx: 40, fy: -150, prop: 'none', k: .5 }, grabb: { lean: 20, nx: 112, ny: -170, nb: -14, fx: 128, fy: -140, fb: 4, ax: -62, bx: 58, prop: 'none', face: 'yell', top: 1, k: .7 },
      slama: { y: -4, sq: 1.04, lean: -4, nx: 74, ny: -270, nb: 18, fx: 104, fy: -262, fb: -10, ax: -48, bx: 48, prop: 'none', face: 'yell', top: 1, k: .45 }, slamb: { y: 26, sq: .92, lean: 30, nx: 108, ny: -90, nb: -12, fx: 124, fy: -84, ax: -66, bx: 58, prop: 'none', face: 'yell', top: 1, k: .6 },
      slamw: { lean: -6, hr: -4, nx: 20, ny: -178, nb: -30, fx: 40, fy: -190, fb: 40, prop: 'none', face: 'happy', top: 1, k: .4 }, slamc: { lean: -8, hr: -20, nx: -58, ny: -96, fx: 74, fy: -226, fb: 30, prop: 'none', face: 'idle', k: .4 },
      block: { y: 8, lean: -7, nx: 62, ny: -160, nb: -22, w: 0, fx: 52, fy: -196, prop: 'chair', bs: .92, hx: -8, hy: 4, bx: 48, ax: -42, face: 'guard', top: 1, k: .55 }, guard: { y: 12, lean: -15, nx: 56, ny: -160, nb: -22, w: -4, bs: .92, fx: 46, fy: -196, prop: 'chair', hx: -12, hy: 4, bx: 54, ax: -50, face: 'guard', top: 1, k: .7 }, guardA: { y: 24, sq: .92, lean: -25, nx: 58, ny: -164, nb: -26, w: -12, bs: .92, fx: 48, fy: -200, prop: 'chair', hx: -16, hy: 8, bx: 66, by: -10, ax: -66, face: 'guard', top: 1, k: .8 },
      L1a: { lean: -6, fx: 26, fy: -168, fb: 34, k: .6 }, L1b: { lean: 14, fx: 140, fy: -168, fb: 4, fr: 62, nx: -64, ny: -112, bx: 54, hx: 4, face: 'yell', k: .76, cl: .3 },
      L2a: { lean: -5, bx: 38, by: -56, br: -20, k: .55 }, L2b: { lean: -19, bx: 148, by: -98, br: -66, fx: 66, fy: -150, nx: -66, ny: -116, face: 'idle', hr: 10, k: .75, cl: .5 },
      Ha: { lean: -18, nx: -78, ny: -206, nb: 20, w: -60, fx: 60, fy: -170, prop: 'chair', hr: -5, ax: -46, bx: 44, by: -10, face: 'yell', cl: -.2, k: .4 }, Hb: { y: 6, lean: 19, nx: 100, ny: -158, nb: -14, w: 98, bs: 1.1, fx: 40, fy: -120, prop: 'chair', ax: -74, ar: 34, ay: -8, bx: 62, hx: 6, face: 'yell', top: 1, cl: .8, k: .64 },
      cLa: { y: 46, sq: .86, lean: -4, ax: -40, bx: 44, by: -34, k: .6 }, cLb: { y: 48, sq: .86, lean: -8, bx: 146, by: -2, br: 4, ax: -36, face: 'yell', k: .76 },
      cHa: { y: 48, sq: .8, lean: 18, hy: 12, nx: -58, ny: -70, fx: 66, fy: -80, face: 'guard', k: .5 }, cHb: { oy: -26, y: -12, sq: 1.1, lean: 10, hx: 6, hy: -18, hr: -14, nx: -74, ny: -80, fx: 78, fy: -96, ax: -26, ay: 8, ar: 30, bx: 30, by: -8, br: 20, face: 'yell', cl: 1, k: .62 },
      aHa: { lean: -16, nx: -46, ny: -254, nb: 24, w: -40, prop: 'chair', ax: -26, ay: -40, ar: 34, by: -30, face: 'yell', k: .5 }, aHb: { lean: 26, nx: 96, ny: -120, nb: -18, w: 132, bs: 1.1, prop: 'chair', ax: -56, ay: -46, ar: 60, bx: 10, by: -34, face: 'yell', top: 1, cl: 1.1, k: .62 },
      spNa: { lean: 3, hr: 6, nx: 76, ny: -166, nb: -26, fx: 90, fy: -112, fb: 28, prop: 'stir', top: 1, k: .4 },
      colda: { lean: -10, fx: 18, fy: -176, fb: 40, fr: -20, nx: -60, ny: -110, face: 'idle', k: .55 }, coldb: { y: 6, lean: 16, fx: 132, fy: -150, fb: 6, fr: 100, nx: -70, ny: -120, ax: -58, bx: 56, face: 'hurt', k: .74 },
      righta: { y: 10, lean: -20, sq: .96, fx: -24, fy: -170, fb: 50, fr: -30, nx: -76, ny: -130, ax: -52, bx: 44, face: 'yell', top: 1, k: .5 }, rightb: { y: 8, lean: 24, fx: 138, fy: -136, fb: 0, fr: 96, bs: 1.2, nx: -84, ny: -170, ax: -76, ay: -6, ar: 24, bx: 66, face: 'happy', cl: .9, k: .7 },
      hota: { y: 12, lean: 8, fx: 74, fy: -120, nx: -60, ny: -120, face: 'hurt', k: .5 }, hotb: { oy: -22, lean: -16, sq: 1.05, fx: 84, fy: -216, fb: 20, fr: -14, bs: 1.12, nx: -70, ny: -220, nb: 20, ax: -50, ay: -30, ar: 30, bx: 54, by: -40, br: -20, hr: -8, face: 'hurt', cl: .6, k: .6 },
      spFa: { y: 22, sq: .9, lean: 16, nx: -70, ny: -150, nb: 30, fx: 60, fy: -126, face: 'idle', k: .5 }, spFb: { lean: -6, fx: 134, fy: -196, fb: 4, nx: -52, ny: -96, prop: 'none', face: 'yell', bx: 52, k: .6 },
      ulta: { lean: -12, nx: -52, ny: -96, fx: 96, fy: -246, fb: 10, prop: 'none', face: 'yell', k: .3 }, rush: { y: 12, lean: 28, hr: -16, nx: -84, ny: -160, fx: 128, fy: -166, fb: 0, prop: 'none', ax: -70, ay: -14, ar: 34, bx: 62, face: 'yell', cl: .9, k: .55 },
      homea: { lean: -14, nx: -60, ny: -120, fx: 136, fy: -190, fb: 0, prop: 'none', ax: -54, bx: 50, face: 'yell', k: .5 }, homeb: { y: 34, lean: -6, ax: 30, ay: -4, bx: 84, by: -2, br: -14, nx: 76, ny: -166, nb: -26, fx: 90, fy: -112, fb: 28, prop: 'stir', face: 'idle', top: 1, k: .3 },
      dizzy: { nx: -58, ny: -70, fx: 58, fy: -92, fb: 14, face: 'ko', k: .2 }, win: { lean: -4, nx: -52, ny: -96, fx: 62, fy: -224, fb: -10, face: 'happy', k: .3 }, lose: { y: 10, lean: 14, hr: 14, hy: 8, nx: -48, ny: -80, fx: 40, fy: -86, fb: 10, face: 'hurt', k: .15 }
    })
  };
  // Three pigs, one coat: hy lifts the top pig out of the collar (his body stretches after him). prop: hay, stick, pot, or nip for the bottom pig.
  RIG.pigs = {
    scale: 1.1 * B.SIZE, mid: -160, hip: -64, stride: 34, breath: .09, neck: [10, -262], shoulder: [[-50, -232], [52, -232]],
    slam: [[28, 'slama'], [40, 'slamb'], [68, 'slamw'], [999, 'slamc']], ult: [[23, 'ulta'], [999, 'ultb']],
    base: Object.assign({}, RIG.wolf.base, { nx: -92, ny: -128, nb: 24, nr: 0, fx: 98, fy: -146, fb: -22, fr: 0, ax: -40, bx: 40, w: 0, k: .27 }),
    pose: Object.assign(plain(RIG.wolf.pose), {
      walkF: { lean: 4 }, walkB: { lean: -6 }, crouch: { y: 34, sq: .74, lean: 4, hy: 6, ax: -58, bx: 54, nx: -100, ny: -120, fx: 104, fy: -130, k: .38 }, squat: { y: 28, sq: .76, hy: 4, k: .55 },
      rise: { sq: 1.07, hy: -8, ax: -34, ay: -26, ar: 28, bx: 36, by: -40, br: -12, nx: -110, ny: -90, fx: 112, fy: -120 }, fall: { sq: 1.02, hy: -20, ax: -44, ay: -14, ar: 18, bx: 48, by: -22, nx: -120, ny: -270, fx: 122, fy: -280 }, land: { y: 20, sq: .8, hy: 6, k: .6 },
      stepF: { y: 8, lean: 15, ax: -66, ay: -6, ar: 22, bx: 58, by: -12, nx: -106, ny: -160, k: .5 }, stepB: { y: 8, lean: -14, ax: -62, ay: -10, bx: 54, by: -6, face: 'guard', k: .5 },
      graba: { lean: -5, nx: -110, ny: -210, fx: 96, fy: -250, k: .45 }, grabb: { lean: 17, nx: 116, ny: -170, nb: -30, fx: 158, fy: -220, fb: -14, ax: -66, bx: 60, face: 'yell', top: 1, k: .64 },
      slama: { sq: 1.08, hy: -30, lean: 2, nx: 96, ny: -350, nb: 10, fx: 140, fy: -346, fb: -10, ax: -46, bx: 46, face: 'yell', top: 1, k: .42 }, slamb: { y: 10, lean: 14, nx: 104, ny: -210, nb: -20, fx: 146, fy: -200, fb: -10, ax: -56, bx: 52, face: 'yell', top: 1, k: .5 },
      slamw: { lean: -5, hr: -4, nx: -80, ny: -130, nb: 40, fx: 92, fy: -160, fb: -40, face: 'happy', k: .3 }, slamc: { lean: -14, nx: -110, ny: -280, fx: 120, fy: -290, ax: -56, bx: 48, face: 'hurt', k: .6 },
      block: { y: 6, lean: -7, nx: 66, ny: -190, nb: -30, fx: 88, fy: -250, fb: -30, hx: -8, hy: 8, ax: -54, bx: 48, face: 'guard', top: 1, k: .5 }, guard: { y: 10, lean: -14, nx: 60, ny: -190, nb: -30, fx: 82, fy: -250, fb: -30, hx: -12, hy: 8, ax: -62, bx: 54, face: 'guard', top: 1, k: .64 }, guardA: { y: 20, sq: .9, lean: -22, nx: 60, ny: -196, nb: -34, fx: 82, fy: -256, fb: -34, hx: -16, hy: 12, ax: -76, bx: 66, by: -8, face: 'guard', top: 1, k: .77 },
      L1a: { lean: -9, fx: 50, fy: -270, fb: -40, k: .55 }, L1b: { lean: 12, hx: 6, fx: 172, fy: -236, fb: -6, bx: 54, face: 'yell', k: .74 },
      L2a: { lean: -8, nx: -120, ny: -170, k: .55 }, L2b: { lean: 14, nx: 146, ny: -168, nb: -22, fx: 60, fy: -180, ax: -60, bx: 56, face: 'yell', top: 1, k: .74 },
      Ha: { lean: -15, nx: -106, ny: -250, nb: 24, w: -30, fx: 70, fy: -200, prop: 'hay', ax: -52, bx: 46, by: -10, face: 'yell', k: .45 }, Hb: { y: 6, lean: 18, nx: 146, ny: -190, nb: -26, w: 30, bs: 1.1, fx: 60, fy: -150, prop: 'hay', ax: -74, ar: 26, ay: -8, bx: 62, face: 'yell', top: 1, k: .68 },
      H2a: { lean: -13, nx: -70, ny: -170, nb: 34, w: 86, fx: 70, fy: -180, prop: 'stick', ax: -56, bx: 44, face: 'guard', top: 1, k: .4 }, H2b: { y: 6, lean: 16, nx: 108, ny: -184, nb: -20, w: 88, fx: 40, fy: -190, prop: 'stick', ax: -76, ar: 26, ay: -8, bx: 64, face: 'yell', top: 1, k: .74 },
      H3a: { lean: -15, sq: 1.05, nx: -40, ny: -330, nb: 30, w: -24, fx: 60, fy: -330, fb: 20, prop: 'pot', ax: -56, bx: 50, face: 'yell', top: 1, k: .3 }, H3b: { y: 18, sq: .92, lean: 24, nx: 116, ny: -170, nb: -24, w: 112, bs: 1.12, fx: 120, fy: -130, fb: -10, prop: 'pot', ax: -80, ar: 26, ay: -8, bx: 68, face: 'yell', top: 1, k: .64 },
      cLa: { y: 34, sq: .76, lean: -4, k: .55 }, cLb: { y: 36, sq: .74, lean: 4, nx: -110, ny: -120, fx: 116, fy: -130, prop: 'nip', face: 'yell', k: .7 },
      cHa: { y: 34, sq: .72, hy: 18, lean: 4, nx: -104, ny: -110, fx: 104, fy: -120, face: 'guard', k: .5 }, cHb: { oy: -6, sq: 1.08, hy: -104, hx: 14, lean: 6, nx: -116, ny: -150, fx: 120, fy: -160, face: 'yell', k: .64 },
      aLa: { by: -40, bx: 34, k: .55 }, aLb: { lean: -10, bx: 118, by: -30, br: -20, ax: 40, ay: -70, ar: -16, nx: -120, ny: -230, face: 'yell', k: .7 },
      aHa: { oy: -10, sq: .84, ax: -20, ay: -50, bx: 50, by: -52, nx: -110, ny: -120, face: 'guard', k: .4 }, aHb: { spin: 74, oy: 60, hy: -20, nx: -140, ny: -260, fx: 140, fy: -280, ax: -52, ay: -20, ar: 24, bx: 52, by: -26, br: -20, face: 'yell', k: .45 },
      spNa: { y: 34, sq: .68, hy: 34, nx: -104, ny: -150, fx: 104, fy: -160, face: 'guard', k: .5 }, spNb: { oy: -14, sq: 1.12, hy: -36, nx: -132, ny: -230, nb: 10, fx: 136, fy: -236, fb: -10, face: 'happy', k: .5 },
      spFa: { sq: 1.08, hy: -18, lean: -10, nx: -110, ny: -330, fx: 112, fy: -340, face: 'hurt', k: .3 }, spFb: { y: 18, oy: -16, sq: 1.05, hy: -26, hr: -18, lean: 83, nx: -96, ny: -330, fx: 100, fy: -350, ax: -52, ay: -10, ar: 40, bx: 6, by: -4, br: 30, face: 'yell', k: .4 },
      ulta: { lean: -12, nx: -110, ny: -280, fx: 60, fy: -310, fb: 20, face: 'yell', k: .32 }, ultb: { y: 18, lean: 22, fx: 150, fy: -110, fb: -10, nx: -110, ny: -190, ax: -66, bx: 58, face: 'happy', k: .6 },
      dizzy: { nx: -80, ny: -110, fx: 84, fy: -116, face: 'ko', k: .2 }, win: { lean: 0, hy: -30, nx: -116, ny: -300, nb: 20, fx: 120, fy: -310, fb: -20, face: 'happy', k: .22 }, lose: { y: 10, sq: .9, lean: 10, hr: 14, hy: 10, nx: -84, ny: -110, fx: 80, fy: -110, face: 'hurt', k: .15 }
    })
  };
  // Where a head's middle is and how big to wear it on something else: a pumpkin, a window, a portrait.
  B.HEADS = { red: [14, -8, .74], wolf: [30, -26, .6], humpty: [30, -196, .95], ginger: [8, -204, .84], queen: [8, -318, .8], fairy: [8, -232, .72], jack: [14, 4, .8], giant: [12, -330, .72], goldie: [14, 6, .72], pigs: [8, -4, .84] };
  B.headName = (id, mood, form) => id === 'duck' && form ? 'duck.swan.' + mood : id + '.head' + (id === 'pigs' && form || '') + '.' + mood;
  B.formOf = f => f.def.id === 'duck' ? f.tier || 0 : f.form || 0;
  const NUM = Object.keys(RIG.red.base).filter(k => k !== 'k');
  // How a body takes a hit, shared by every fighter. Returns [pose, how much of it, extra numbers]; the rest is the normal stance.
  // The head goes first, the arms trail, and a foot steps back to catch the weight: nobody just tips over like a board.
  function react(f, clock) {
    const T = f.t, s = f.state, wag = sin(clock * .8), late = (from, to) => Math.min(1, Math.max(0, (T - from) / Math.max(1, to - from)));
    if (s === 'hurt') {
      const heavy = f.react === 'heavy', a = heavy ? f.low ? 'foldA' : 'reelA' : f.low ? 'gutA' : f.swing ? 'jabA' : 'jabB';
      if (heavy && T > 8) return [f.low ? 'foldB' : 'reelB', 1 - late(f.stun - 8, f.stun) * .7];             // stagger, then gather themselves
      return [a, heavy ? 1 : 1 - late(5, f.stun) * .85];
    }
    if (s === 'fly') {
      if (f.react === 'slam') return ['slamA', 1];
      if (f.react === 'squash') return ['downF', 1, { sq: T < 5 ? .7 : 1 }];                                    // flattened from above
      if (f.react === 'trip') return ['tripA', 1, { lean: Math.min(80, 44 + T * 1.6) }];                         // feet swept away, face first
      if (f.react === 'launch' && f.vy < 5) return [f.vy < -6 ? 'launchA' : 'launchB', 1];                      // stretched going up, limp at the top
      if ((f.react === 'blast' || f.react === 'light') && T < 9) return ['blastA', f.react === 'light' ? .6 : 1]; // folded round the hit
      return ['dropA', 1, { by: RIG[f.def.id].pose.dropA.by + wag * 10, ay: RIG[f.def.id].pose.dropA.ay - wag * 10 }];
    }
    if (s === 'down') { const front = f.fall === 'front', q = T < 14 ? Math.abs(sin(T / 14 * PI * 2)) * (14 - T) / 14 : 0, p = RIG[f.def.id].pose[front ? 'downF' : 'down'];      // two little bounces
      return [front ? 'downF' : 'down', 1, { oy: -q * 26, by: p.by - q * 60, ay: p.ay - q * 40, sq: T < 4 ? .9 : 1 }]; }
    if (s === 'getup') return [T < 10 ? f.fall === 'front' ? 'getupF' : 'getupA' : 'getup', T > 17 ? .35 : 1];    // sit or push up, crouch, stand
    if (s === 'guard') return [f.hard && T < 9 ? 'guardA' : T < 7 ? 'guard' : 'block', 1];                       // rocked back, then settled behind the guard
  }
  // Which pose should this fighter be heading for right now?
  function aim(f, clock) {
    const s = f.state, m = f.mv, o = {}, hit = react(f, clock), rig = RIG[f.def.id]; let p = '';
    if (hit) { const q = rig.pose[hit[0]], r = Object.assign({}, rig.base, q); if (hit[1] < 1) for (const k of NUM) if (k !== 'w') r[k] = lerp(rig.base[k], r[k], hit[1]); return Object.assign(r, hit[2]); }
    if (s === 'held' && f.pinned) return Object.assign({}, rig.base, rig.pose.downF, { face: 'hurt', by: rig.pose.downF.by - 14 - sin(clock * .5) * 16 });      // flat on the floor, kicking
    if (s === 'attack') {
      const T = f.t, when = list => list.find(q => T < q[0])[1], own = rig.choose && rig.choose(f, m, T);
      if (own !== undefined && own !== null) p = own;
      else if (f.move === 'ult') p = when(rig.ult);
      else if (f.move === 'rush') p = T > m.s - 2 ? 'cHb' : T > m.s - 13 ? 'cHa' : ['L1b', 'Hb', 'L2b', 'Ha', 'Hb', 'cHb', 'L1b', 'Hb', 'Ha', 'Hb', 'L2b'][Math.floor((T + 3) / 7) % 11];
      else if (f.move === 'laps') { const n = Math.floor(T / 7); p = T < 84 ? 'run' : T < 91 ? 'Ha' : 'Hb'; if (T < 84 && n % 2) o.turn = -1; }
      else if (f.def.id === 'ginger' && f.move === 'spF') p = T < 8 ? 'spFa' : T < m.past.to + 1 ? 'run' : T < m.s + m.a + m.r * .45 ? 'spFb' : '';
      else if (f.move === 'home') p = T < 18 ? 'homea' : T < 98 ? 'homeb' : 'win';
      else if (f.move === 'build') p = T < 100 ? 'spNa' : 'win';
      else if (f.def.id === 'pigs' && f.move === 'spF' && T >= m.s - 4) { p = T < 58 ? 'spFb' : ''; if (f.contact === 'block' && p) o.lean = 46; }
      else if (m.leap) p = T < m.leap[0] ? f.move + 'a' : f.y < 0 ? f.move + 'b' : T < m.s + m.a + m.r * .6 ? 'sit' : '';
      else if (rig.extra && rig.extra[f.move]) p = rig.extra[f.move];
      else if (f.move === 'slam') p = T < (m.pin ? 9 : 16) ? 'grabb' : T > m.s + 13 ? '' : when(rig.slam);
      else p = f.t < m.s - 2 ? f.move + 'a' : f.t < m.s + m.a + m.r * .45 ? f.move + 'b' : f.mv.low ? 'crouch' : m.air ? 'fall' : '';
    } else if (s === 'walk') {
      const fwd = f.vx * f.face > 0, a = clock * (fwd ? .27 : .23) * f.stage.walk * (fwd ? 1 : -1); p = fwd ? 'walkF' : 'walkB'; const n = rig.stride, b = rig.base;
      Object.assign(o, { ax: b.ax + 12 + sin(a) * n, ay: Math.min(0, -Math.cos(a) * 24), ar: -sin(a) * 14, bx: b.bx - 12 - sin(a) * n, by: Math.min(0, Math.cos(a) * 24), br: sin(a) * 14, y: Math.abs(sin(a)) * 7 - 2, w: 5 + sin(a) * 12, k: .5 });
    } else if (s === 'jump') p = f.vy < 2 ? 'rise' : 'fall';
    else if (s === 'win' && f.def.id === 'red') { p = 'win'; o.oy = -Math.abs(sin(f.t * .13)) * 46; }
    else if (s === 'step') p = f.dir === f.face ? 'stepF' : 'stepB';
    else if (s !== 'idle') p = s;
    if (s === 'held') Object.assign(o, { spin: f.spin, ay: -14 + sin(clock * .9) * 16, by: -26 - sin(clock * .9) * 16 });
    if (s === 'thrown') { const a = clock * .75, b = rig.pose.thrown; Object.assign(o, { spin: f.spin, w: 70 + clock * 9 % 360, nx: b.nx + sin(a) * 40, ny: b.ny + Math.cos(a) * 34, fx: b.fx + sin(a + 2.4) * 40, fy: b.fy + Math.cos(a + 2.4) * 34, ax: -20 + sin(a) * 34, bx: 44 - sin(a) * 34 }); }      // arms and legs windmill
    if (s === 'dizzy') Object.assign(o, { lean: sin(clock * .11) * 11, hx: sin(clock * .11 + 1) * 10 });
    if (s === 'idle') { const q = clock * rig.breath + f.side * 2; Object.assign(o, { y: 3 + sin(q) * 4, hy: sin(q - .7) * 3, lean: sin(q * .5) * 1.6 }); }
    if (s === 'attack' && f.move === 'ult' && f.def.id === 'wolf') Object.assign(o, f.t < m.s - 3 ? { bs: 1.04 + f.t / m.s * .3, sq: 1.02 + f.t / m.s * .12, hy: sin(clock * 1.7) * f.t * .06 } : f.t < m.s + m.a + 6 ? { lean: 20 + sin(clock * 1.9) * 2.5, hy: 12 + sin(clock * 2.3) * 3, bs: 1.2 } : {});
    if (f.def.id === 'humpty') {
      if (s === 'walk') o.lean = (rig.pose[p].lean || 0) + sin(clock * .24 * f.stage.walk) * 5;                   // waddles
      if (p === 'spFb') { const a = (f.t - 12) * 15, r = a * PI / 180; Object.assign(o, { spin: a, oy: 183 - Math.hypot(133 * Math.cos(r), 104 * sin(r)) }); }      // rolls end over end, the way eggs do
      if (p === 'slamw') { const q = (f.t - 38) / 16; o.lean = sin(f.t * .55) * (6 + q * 13); }                    // steady... steady...
      if (s === 'idle' && f.tier === 2) o.hx = sin(clock * .5) * 2;
      if (s === 'win') o.oy = -Math.abs(sin(f.t * .12)) * 26;
      if (s === 'jump' && f.vy >= 2) o.ay = -16 + sin(clock * .7) * 10;
    }
    if (f.def.id === 'queen') {
      if (f.move === 'fairest' || p === 'gloat' || s === 'win') Object.assign(o, { hy: -Math.abs(sin(clock * .32)) * 7, sq: 1 + Math.abs(sin(clock * .32)) * .03 });      // cackling
      if (s === 'idle') o.w = -8 + sin(clock * .04) * 9;
    }
    if (f.def.id === 'fairy') {
      if (s === 'walk') o.lean = (rig.pose[p].lean || 0) + sin(clock * .27) * 4;                                  // bustles
      if (s === 'idle') { o.fr = 14 + sin(clock * .09) * 12; o.fy = -132 + sin(clock * .13) * 6; }
      if (p === 'slamw') { o.fr = 6 + sin(clock * 1.7) * 38; o.hy = sin(clock * 1.7) * 3; }                        // why has it stopped?
      if (p === 'slamb') { o.fx = 112 + sin(f.t * .3) * 14; o.fr = 20 + sin(f.t * .3) * 18; }
      if (s === 'win') { const a = f.t * .14; Object.assign(o, { oy: -Math.abs(sin(a)) * 44, fr: sin(a * 2) * 24, lean: sin(a) * 6 }); }
    }
    if (f.def.id === 'jack') {
      if (s === 'idle') o.w = 8 + sin(clock * .06) * 5;
      if (s === 'win') { const a = f.t * .15; Object.assign(o, { oy: -Math.abs(sin(a)) * 40, lean: sin(a) * 7, fr: sin(a * 2) * 20 }); }
    }
    if (f.def.id === 'goldie') {
      if (m && m.charge || p === 'homeb') { const a = clock * (m.charge ? .3 : .16); Object.assign(o, { nx: 78 + Math.cos(a) * 11, ny: -166 + sin(a) * 6 }); if (m.charge && f.vx) { const b = clock * .2, d = Math.sign(f.vx * f.face); Object.assign(o, { ax: -20 + sin(b) * 20 * d, ay: Math.min(0, -Math.cos(b) * 14), bx: 26 - sin(b) * 20 * d, by: Math.min(0, Math.cos(b) * 14) }); } if (p === 'homeb' && f.t % 26 > 17) Object.assign(o, { nx: 52, ny: -206, hr: 5 }); }      // round and round, and a taste
      if (s === 'win') { const a = f.t * .13; Object.assign(o, { oy: -Math.abs(sin(a)) * 22, hr: sin(a) * 6 }); }
    }
    if (f.def.id === 'pigs') {
      if (s === 'walk') { o.lean = (rig.pose[p].lean || 0) + sin(clock * .25) * 5; o.hx = -sin(clock * .25) * 7; }                 // nobody is really steering
      if (s === 'idle') { o.lean = sin(clock * .045) * 3; o.hx = -sin(clock * .045 - .5) * 6; }
      if (f.move === 'spN' && f.t > m.swap - 3 && f.t < m.swap + 4) o.turn = -1;
      if (f.move === 'spF' && f.t < m.s - 4) { o.lean = -10 + sin(f.t * .7) * (3 + f.t * .35); o.hx = sin(f.t * .7 + 1) * 10; }         // whoa... whoa...
      if (s === 'win') { const a = f.t * .16; Object.assign(o, { oy: -Math.abs(sin(a)) * 24, lean: sin(a) * 6, hy: -18 - Math.abs(Math.cos(a)) * 26 }); }
    }
    if (f.def.id === 'giant') {
      if (s === 'walk') o.lean = (rig.pose[p].lean || 0) + sin(clock * .2) * 4;                                    // lumbers
      if (p === 'slamb') { o.hr = 6 + sin(f.t * .3) * 5; o.fy = -334 + sin(f.t * .4) * 4; }                         // what have we here?
      if (s === 'win') { o.oy = -Math.abs(sin(f.t * .1)) * 16; o.lean = sin(f.t * .1) * 6; }
    }
    if (f.def.id === 'ginger') {
      if (p === 'run') { const a = f.t * 1.05; Object.assign(o, { ax: sin(a) * 66 - 6, ay: Math.min(0, -Math.cos(a) * 44), bx: -sin(a) * 66 + 6, by: Math.min(0, Math.cos(a) * 44), oy: -Math.abs(Math.cos(a)) * 12, nx: -108 + sin(a) * 14, fy: -196 + sin(a) * 26 }); if (f.vault && m.past) o.oy = -sin(Math.max(0, Math.min(1, (f.t - m.past.from) / (m.past.to - m.past.from))) * PI) * 235; }      // little legs, very fast
      if (p === 'slamc') { const a = f.t * 1.2; Object.assign(o, { ax: -20 + sin(a) * 12, ay: Math.min(0, -Math.cos(a) * 26), bx: 22 - sin(a) * 12, by: Math.min(0, Math.cos(a) * 26), lean: sin(f.t * .45) * 11, ny: -176 + sin(f.t * .7) * 24, fy: -188 - sin(f.t * .7) * 24 }); }      // log rolling
      if (s === 'win') { const a = f.t * .2; Object.assign(o, { oy: -Math.abs(sin(a)) * 34, lean: sin(a) * 13, bx: 48 + Math.max(0, sin(a)) * 40, by: -Math.max(0, sin(a)) * 40, ax: -42 + Math.min(0, sin(a)) * 40, ay: Math.min(0, sin(a)) * 40 }); }      // a jig
      if (s === 'idle') { o.by = -Math.max(0, sin(clock * .24 + f.side)) * 13; o.fy = -160 + sin(clock * .16) * 6; }      // never quite stands still
    }
    if (rig.aim) rig.aim(f, clock, o, p);
    const r = Object.assign({}, RIG[f.def.id].base, RIG[f.def.id].pose[p] || {}, o);
    // Lunges are steps, not slides: the back foot stays where it was planted.
    if (s === 'attack' && m.go && !m.air && !m.low && f.t < m.s + m.a && !m.ult) r.ax -= Math.min(52, Math.max(0, (f.x - f.fromX) * f.face / RIG[f.def.id].scale));
    return r;
  }

  class Puppet {
    constructor(id, alt) { this.id = id; this.rig = RIG[id]; this.alt = alt; this.p = Object.assign({}, this.rig.base); this.face = 1; this.cl = 0; this.cv = 0; this.trail = []; this.look = 'idle'; this.top = 0; this.tier = 0; this.flat = 1; this.ghosts = []; }
    update(f, clock) {
      const p = this.p, t = aim(f, clock);
      if (f.face !== this.face) { this.face = f.face; p.turn = -p.turn; if (f.state === 'fly' || f.state === 'down') p.turn = 1; }
      while (t.w - p.w > 180) t.w -= 360; while (t.w - p.w < -180) t.w += 360;
      while (t.spin - p.spin > 180) t.spin -= 360; while (t.spin - p.spin < -180) t.spin += 360;
      for (const k of NUM) p[k] = lerp(p[k], t[k], k === 'turn' ? Math.max(.3, t.k) : t.k);
      if (Math.abs(p.spin) > 180) p.spin -= Math.sign(p.spin) * 360;
      if (f.victim && f.state === 'attack' && f.mv.toss && !f.mv.float) this.grip(f, f.victim);
      this.look = t.face || ((clock + f.side * 70) % 190 < 7 ? 'blink' : 'idle'); this.top = t.top; this.bare = t.bare; this.horn = t.horn; this.prop = t.prop; this.mir = t.mir || ''; this.apple = t.apple; this.odd = f.odd || 0; this.beat = clock; this.moving = f.state === 'walk' || f.move === 'bump'; this.tier = f.tier || 0; this.form = B.formOf(f); if (this.prop === 'glove') this.sprung = this.sprung || clock; else this.sprung = 0; const pan = f.mv && f.mv.charge && !f.mv.charge.nose ? f.mv.charge : null; this.bowl = pan ? f.heat >= pan.at[1] ? '.hot' : f.heat >= pan.at[0] ? '.gold' : '' : f.move === 'right' ? '.gold' : f.move === 'hot' ? '.hot' : '';
      this.flat = lerp(this.flat, f.flat ? .3 : 1, f.flat ? .6 : .34);
      // Too fast to see properly: leaves faded copies of himself behind.
      const T = f.t, dash = f.state === 'attack' && f.mv && (f.mv.past ? T >= f.mv.past.from && T <= f.mv.past.to : f.move === 'laps' ? T < 86 : this.id === 'ginger' && f.move === 'ult' && T > 9 && T < 32);
      for (const g of this.ghosts) g.life--; this.ghosts = this.ghosts.filter(g => g.life > 0); if (dash && T % 3 === 0) this.ghosts.push({ x: f.x, y: f.y, face: f.face, life: 10 });
      // cloak and tail lag behind on a spring
      const want = t.cl + Math.min(1, Math.max(-.6, f.vx * f.face * .05)) + (f.y < 0 ? f.vy * .02 : 0) + sin(clock * .06 + f.side) * .05; this.cv = (this.cv + (want - this.cl) * .13) * .8; this.cl = Math.min(1.35, Math.max(-.85, this.cl + this.cv));
      const live = f.state === 'attack' && f.mv && f.mv.big && f.t >= f.mv.s - 3 && f.t < f.mv.s + f.mv.a + 2 && f.move !== 'spF' && !f.mv.shots && f.move !== 'grab' && f.move !== 'slam' && f.move !== 'aH' && !(f.move === 'ult' && (f.mv.into || f.mv.shots)) && f.move !== 'bump' && !/^(glove|nose\d|swF)$/.test(f.move) && f.mv.dmg > 0 || f.move === 'rush' && f.state === 'attack' && f.t > 4 && f.t < f.mv.s + 2;
      if (live) this.trail.push(this.tip(f)); else this.trail.shift(); if (this.trail.length > 8) this.trail.shift();
    }
    // Puts both hands on the fighter being held, wherever the throw has carried them.
    grip(f, v) {
      const p = this.p, s = this.rig.scale, hip = this.rig.hip, R = PI / 180, a = p.lean * R, q = v.spin * R, mid = RIG[v.def.id].mid * RIG[v.def.id].scale;
      const hand = (gx, gy, X, Y) => {
        const wx = v.x + v.face * (gx * Math.cos(q) - gy * sin(q)), wy = v.y + mid + gx * sin(q) + gy * Math.cos(q), lx = (wx - f.x) / (s * f.face), ly = (wy - f.y) / s - p.oy - hip - p.y;
        p[X] = lerp(p[X], (lx * Math.cos(a) + ly * sin(a)) / (1 + (1 - p.sq) * .5), .7); p[Y] = lerp(p[Y], (ly * Math.cos(a) - lx * sin(a)) / p.sq + hip, .7);
      };
      hand(34, -62, 'fx', 'fy'); hand(26, 34, 'nx', 'ny');
    }
    // Where the wind comes out, in the world. Follows the head.
    mouth(f) { const p = this.p, s = this.rig.scale, r = PI / 180, a = p.lean * r, hip = this.rig.hip, x = 24 + p.hx + 120, y = (-304 + p.hy - hip) * p.sq; return [f.x + (x * Math.cos(a) - y * sin(a)) * s * f.face, f.y + (x * sin(a) + y * Math.cos(a) + hip + p.y + p.oy) * s]; }
    // World position of whatever is doing the hitting, for the swoosh.
    tip(f) {
      const p = this.p, s = this.rig.scale, r = Math.PI / 180; let x, y;
      if (this.rig.tip && Array.isArray(this.rig.tip) === false) [x, y] = this.rig.tip(p, f); else if (this.id === 'goldie') { const a = p.w * r, chair = f.move === 'H' || f.move === 'aH'; x = f.move === 'cH' ? 10 : chair ? p.nx + sin(a) * 146 : p.fx + 20; y = f.move === 'cH' ? -296 + p.hy : chair ? p.ny - Math.cos(a) * 146 : p.fy; } else if (this.id === 'pigs') { const a = p.w * r, u = { H: 34, H2: 188, H3: 104 }[f.move] || 0; x = f.move === 'cH' ? 14 + p.hx : p.nx + sin(a) * u; y = f.move === 'cH' ? -360 + p.hy : p.ny - Math.cos(a) * u; } else if (this.id === 'jack' || this.id === 'giant') { const a = p.w * r, u = (this.id === 'jack' ? 140 : 160) * p.bs; if (f.move === 'spF') { x = p.fx; y = p.fy; } else { x = p.nx + sin(a) * u; y = p.ny - Math.cos(a) * u; } } else if (this.id === 'humpty') { x = f.move === 'cH' ? 10 : p.fx + 20; y = f.move === 'cH' ? -330 : p.fy; } else if (this.id === 'ginger') { if (f.move !== 'cH') return [f.x + p.bx * s * f.face, f.y + (p.by - 32 + p.oy) * s]; x = 10; y = -262; } else if (this.id === 'queen') { const a = p.w * r, u = 78 * p.bs; x = f.move === 'cH' ? 10 : p.nx + sin(a) * u; y = f.move === 'cH' ? -420 : p.ny - Math.cos(a) * u; } else if (this.id === 'fairy') { const a = p.fr * r, u = 106 * p.bs; x = f.move === 'aH' ? 0 : p.fx + sin(a) * u; y = f.move === 'aH' ? -20 : p.fy - Math.cos(a) * u; } else if (this.id === 'red') { const a = p.w * r; x = p.nx - sin(a) * 74 * p.bs; y = p.ny + Math.cos(a) * 74 * p.bs; } else if (f.move === 'cH') { x = -p.turn * 60 - 130 * p.turn; y = -50; return [f.x + x * s * f.face, f.y + y * s]; } else { x = 24 + p.hx + 120; y = -318 + p.hy; }
      const a = p.lean * r, hip = this.rig.hip; y = (y - hip) * p.sq; return [f.x + (x * Math.cos(a) - y * sin(a)) * s * f.face, f.y + (x * sin(a) + y * Math.cos(a) + hip + p.y + p.oy) * s];
    }
    limb(x, pass, x0, y0, x1, y1, bend, w, c, dash) {
      const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, mx = (x0 + x1) / 2 - dy / l * bend, my = (y0 + y1) / 2 + dx / l * bend;
      x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(mx, my, x1, y1); x.lineCap = 'round';
      if (pass === 'edge') { x.strokeStyle = art.PAPER; x.lineWidth = w + 23; x.stroke(); return; }
      x.strokeStyle = INK; x.lineWidth = w + 10; x.stroke(); x.strokeStyle = c; x.lineWidth = w; x.stroke();
      if (dash) { x.lineCap = 'butt'; x.strokeStyle = dash; x.setLineDash([5, 9]); x.stroke(); x.setLineDash([]); }
    }
    bit(x, pass, name, px, py, r, s, sy) { x.save(); x.translate(px, py); if (r) x.rotate(r * PI / 180); if (s && s !== 1 || sy) x.scale(s, sy || s); art.stamp(x, name, pass, this.alt); x.restore(); }
    body(x, hip, fn) { const p = this.p; x.save(); x.translate(0, hip + p.y); x.rotate(p.lean * PI / 180); x.scale(1 + (1 - p.sq) * .5, p.sq); x.translate(0, -hip); fn(); x.restore(); }
    cloak(x, pass) {
      const col = c => art.colour('red', this.alt, c), k = this.cl;
      const bend = (a, b) => { const dx = a, dy = b + 166, r = Math.hypot(dx, dy), q = k * Math.min(1.25, r / 120) * .95; return [dx * Math.cos(q) - dy * sin(q), -166 + dx * sin(q) + dy * Math.cos(q)]; };
      const path = pts => { x.beginPath(); x.moveTo(...bend(pts[0][0], pts[0][1])); for (let i = 1; i < pts.length; i++) { const q = pts[i]; x.bezierCurveTo(...bend(q[0], q[1]), ...bend(q[2], q[3]), ...bend(q[4], q[5])); } x.closePath(); };
      path([[-16, -172], [-70, -150, -112, -74, -128, -28], [-104, -40, -88, -20, -64, -28], [-42, -14, -12, -30, 10, -22], [30, -14, 50, -26, 70, -32], [62, -90, 46, -150, 20, -172], [10, -176, -6, -176, -16, -172]]);
      x.lineJoin = 'round';
      if (pass === 'edge') { x.strokeStyle = x.fillStyle = art.PAPER; x.lineWidth = 18; x.stroke(); x.fill(); return; }
      x.fillStyle = col('#c4203a'); x.fill(); x.save(); x.clip(); x.fillStyle = col('#8e1236'); x.globalAlpha *= .75;
      path([[-150, -10], [-80, -30, -44, -110, -10, -172], [-60, -172, -140, -120, -150, -10]]); x.fill();
      path([[0, 0], [6, -40, 4, -100, 2, -160], [20, -100, 26, -50, 30, 0], [20, 4, 10, 4, 0, 0]]); x.fill(); x.restore();
      path([[-16, -172], [-70, -150, -112, -74, -128, -28], [-104, -40, -88, -20, -64, -28], [-42, -14, -12, -30, 10, -22], [30, -14, 50, -26, 70, -32], [62, -90, 46, -150, 20, -172], [10, -176, -6, -176, -16, -172]]); x.strokeStyle = INK; x.lineWidth = 5; x.stroke();
    }
    paint(x, pass) {
      const p = this.p, red = this.id === 'red', C = c => art.colour(this.id, this.alt, c);
      if (this.odd) { this.pumpkin(x, pass); return; }
      if (this.rig.paint) { this.rig.paint(this, x, pass, C); return; }
      if (this.id === 'queen' || this.id === 'fairy') { this.lady(x, pass, C); return; }
      if (this.id === 'jack' || this.id === 'giant') { this.folk(x, pass, C); return; }
      if (this.id === 'goldie') { this.girl(x, pass, C); return; }
      if (this.id === 'pigs') { this.stack(x, pass, C); return; }
      if (this.id === 'ginger') { this.dough(x, pass, C); return; }
      if (this.id === 'humpty') {
        const hip = this.rig.hip, leg = (jx, fx, fy, fr) => { const a = fr * PI / 180; this.limb(x, pass, jx, hip - 6 + p.y + (jx < 0 ? -p.lean : p.lean) * .3, fx + sin(a) * 14, fy - 14 * Math.cos(a), jx < 0 ? 7 : -7, 13, C('#5b4a8a')); this.bit(x, pass, 'humpty.shoe', fx, fy, fr); };
        this.body(x, hip, () => { this.limb(x, pass, 82, -154, p.fx, p.fy, p.fb, 13, '#fff1dc'); if (this.horn) this.bit(x, pass, 'humpty.horn', p.fx + 6, p.fy, p.fr); else if (!this.bare) this.bit(x, pass, 'humpty.brick', p.fx + 8, p.fy - 6, p.fr, p.bs); this.bit(x, pass, 'humpty.glove', p.fx, p.fy, p.fr); });
        leg(-34, p.ax, p.ay, p.ar); leg(34, p.bx, p.by, p.br);
        const near = () => { if (!this.bare) this.bit(x, pass, 'humpty.brick', p.nx - 4, p.ny + 12, p.w); this.limb(x, pass, -86, -154, p.nx, p.ny, p.nb, 13, '#fff1dc'); this.bit(x, pass, 'humpty.glove', p.nx, p.ny, 160 + p.nr); };
        this.body(x, hip, () => {
          if (!this.top) near();
          const k = Math.max(0, this.cl), open = this.tier === 2;
          this.bit(x, pass, 'humpty.shell.' + this.tier, 0, 0);
          if (!open) this.bit(x, pass, 'humpty.hat', 10 + p.hx * .5 - this.cl * 4, -313 - k * 26, 9 + p.hr - this.cl * 9);
          if (open) this.bit(x, pass, 'humpty.cap', 14 + p.hx * .5 - this.cl * 5, -334 - k * 30, 12 + p.hr - this.cl * 10);
          if (pass === 'top') { x.save(); x.translate(p.hx + 30, p.hy - 190); x.rotate(p.hr * PI / 180); x.scale(1 - Math.abs(p.hx) * .004, 1); x.translate(-30, 190); art.stamp(x, 'humpty.head.' + (this.look === 'bite' ? 'yell' : this.look), pass, this.alt); x.restore(); }
          if (this.top) near();
        });
        return;
      }
      if (red) {
        this.body(x, -75, () => this.cloak(x, pass));
        const leg = (jx, fx, fy, fr) => { const a = fr * PI / 180; this.limb(x, pass, jx, -78 + p.y, fx + sin(a) * 26, fy - Math.cos(a) * 26, -8, 17, '#fff1dc', C('#e02f3f')); this.bit(x, pass, 'red.boot', fx, fy, fr); };
        leg(-18, p.ax, p.ay, p.ar); leg(20, p.bx, p.by, p.br);
        const near = () => { this.bit(x, pass, 'red.basket', p.nx, p.ny, p.w, p.bs); this.limb(x, pass, -24, -142, p.nx, p.ny, p.nb, 18, '#fff1dc'); this.bit(x, pass, 'red.fist', p.nx, p.ny, 170 - p.w * .2); };
        this.body(x, -75, () => {
          this.limb(x, pass, 20, -142, p.fx, p.fy, p.fb, 18, '#fff1dc'); this.bit(x, pass, 'red.fist', p.fx, p.fy, p.fr);
          this.bit(x, pass, 'red.body', 0, 0); if (!this.top) near(); this.bit(x, pass, 'red.collar', 0, 0);
          x.save(); x.translate(p.hx, -166 + p.hy); x.rotate((p.hr - p.lean * .45) * PI / 180); x.translate(0, -56); art.stamp(x, 'red.head.' + this.look, pass, this.alt); x.restore();
          this.bit(x, pass, 'red.bow', 0, 0); if (this.top) near();
        });
      } else {
        const big = this.look === 'bite' || this.look === 'blow' || this.look === 'inhale' ? Math.max(1, p.bs) : 1, tail = Math.abs(p.turn) > .3 && p.turn < 0 ? p.bs : 1;
        this.body(x, -110, () => this.bit(x, pass, 'wolf.tail', -50, -120, -this.cl * 38 + (p.turn < 0 ? -34 : 0), tail));
        this.body(x, -110, () => { this.limb(x, pass, 66, -256, p.fx, p.fy, p.fb, 36, C('#475a80')); this.bit(x, pass, 'wolf.paw', p.fx, p.fy, p.fr, .95); });
        const leg = (jx, fx, fy, fr, c) => { this.limb(x, pass, jx, -84 + p.y, fx + 2, fy - 24, jx < 0 ? 6 + p.y * .4 : -6 - p.y * .4, 30, C(c)); this.bit(x, pass, 'wolf.foot', fx, fy, fr); };
        leg(-40, p.ax, p.ay, p.ar, '#475a80'); leg(40, p.bx, p.by, p.br, '#6f86a8');
        const near = () => { this.limb(x, pass, -72, -256, p.nx, p.ny, p.nb, 38, C('#6f86a8')); this.bit(x, pass, 'wolf.paw', p.nx, p.ny, p.nr); };
        const look = this.look === 'guard' ? 'blink' : this.look;
        this.body(x, -110, () => { this.bit(x, pass, 'wolf.body', 0, 0); if (!this.top) near(); x.save(); x.translate(-6 + p.hx, -288 + p.hy); x.rotate((p.hr - p.lean * .5) * PI / 180); x.scale(big, big); x.translate(30, -30); art.stamp(x, 'wolf.head.' + look, pass, this.alt); x.restore(); if (this.top) near(); });
      }
    }
    // A skirt hangs from the waist to wherever the feet are, so it swings, folds and falls over with whoever is wearing it.
    skirt(x, pass, C, o) {
      const p = this.p, hip = this.rig.hip, W = [Math.sin(p.lean * PI / 180) * 4, hip + p.y], mx = (p.ax + p.bx) / 2, my = (p.ay + p.by) / 2, far = Math.hypot(mx - W[0], my - W[1]) || 1, ux = (mx - W[0]) / far, uy = (my - W[1]) / far, nx = uy, ny = -ux;
      const len = Math.min(o.len, Math.max(far - o.gap, o.len * .45)), wide = Math.min(o.wide * 1.3, Math.max(o.wide + (o.len - len) * .3, Math.abs(p.bx - p.ax) * .42 + 22)), sway = -this.cl * 26, at = (a, b) => { const k = b * b; return [W[0] + nx * (a + sway * k) + ux * b * len, W[1] + ny * (a + sway * k) + uy * b * len]; };
      const path = () => { x.beginPath(); x.moveTo(...at(-o.waist, -.06)); x.bezierCurveTo(...at(-o.waist - o.puff, .16), ...at(-wide * .92, .55), ...at(-wide, .96)); const n = 5; for (let i = 0; i < n; i++) { const a = -wide + wide * 2 * i / n, b = -wide + wide * 2 * (i + 1) / n; x.quadraticCurveTo(...at((a + b) / 2, 1.11), ...at(b, i === n - 1 ? .96 : 1)); } x.bezierCurveTo(...at(wide * .92, .55), ...at(o.waist + o.puff, .16), ...at(o.waist, -.06)); x.closePath(); };
      const strip = (l0, r0, l1, r1, c, a) => { x.globalAlpha = a || 1; x.fillStyle = c; x.beginPath(); x.moveTo(...at(l0, -.1)); x.quadraticCurveTo(...at((l0 + l1) / 2 - 4, .5), ...at(l1, 1.2)); x.lineTo(...at(r1, 1.2)); x.quadraticCurveTo(...at((r0 + r1) / 2 - 4, .5), ...at(r0, -.1)); x.fill(); x.globalAlpha = 1; };
      x.lineJoin = x.lineCap = 'round'; path(); if (pass === 'edge') { x.strokeStyle = x.fillStyle = art.PAPER; x.lineWidth = 18; x.stroke(); x.fill(); return; }
      x.save(); x.fillStyle = C(o.c); x.fill(); x.clip(); strip(-o.waist * 3, -o.waist * .5, -wide * 2, -wide * .42, C(o.dark), .8);
      if (this.id === 'queen') { strip(-4, 4, -wide * .28, wide * .34, C('#d6337c')); strip(-4, 0, -wide * .28, 0, C('#8a1a58'), .6); x.strokeStyle = INK; x.lineWidth = 5; for (const d of [-.28, .34]) { x.beginPath(); x.moveTo(...at(d * 14, -.1)); x.quadraticCurveTo(...at(wide * d * .5 - 4, .5), ...at(wide * d, 1.2)); x.stroke(); } x.strokeStyle = C('#3f8a8c'); x.lineWidth = 4; for (const d of [-.62, .66]) { x.beginPath(); x.moveTo(...at(wide * d * .5, .4)); x.lineTo(...at(wide * d, .88)); x.stroke(); } }
      else for (const [a, b, r] of [[-.45, .5, 8], [.1, .34, 7], [.52, .62, 9], [-.1, .74, 8], [-.72, .84, 6], [.3, .92, 6]]) { const q = at(a * wide, b); x.fillStyle = C('#ffd84a'); x.beginPath(); for (let i = 0; i < 10; i++) { const t = i * PI / 5 + a * 3, k = i % 2 ? r * .48 : r * 1.15; x[i ? 'lineTo' : 'moveTo'](q[0] + Math.cos(t) * k, q[1] + sin(t) * k); } x.fill(); }
      x.restore(); path(); x.strokeStyle = INK; x.lineWidth = 5; x.stroke();
    }
    lady(x, pass, C) {
      const p = this.p, q = this.id === 'queen', hip = this.rig.hip, [nS, fS] = this.rig.shoulder, look = this.look === 'bite' ? 'yell' : this.look, wand = q ? 0 : p.bs;
      const leg = (jx, fx, fy, fr, shoe) => { const a = fr * PI / 180; this.limb(x, pass, jx, hip + p.y + 20, fx + sin(a) * 24, fy - Math.cos(a) * 24, jx < 0 ? 6 : -6, q ? 15 : 14, q ? '#3b2350' : C('#a9683f')); this.bit(x, pass, shoe, fx, fy, fr); };
      this.body(x, hip, () => {
        if (q) this.bit(x, pass, 'queen.collar', p.hx * .4, p.hy * .5, this.cl * 4); else this.bit(x, pass, 'fairy.wings', 0, 0, this.cl * 10 + sin(this.beat * .7) * 7);
        this.limb(x, pass, fS[0], fS[1], p.fx, p.fy, p.fb, q ? 20 : 19, C(q ? '#163f47' : '#5f3fa6'));
        if (q && this.apple) this.bit(x, pass, 'queen.apple', p.fx + 8, p.fy - 34, p.fr); if (wand) this.bit(x, pass, 'fairy.wand', p.fx, p.fy, p.fr, p.bs); this.bit(x, pass, this.id + '.hand', p.fx, p.fy, q ? p.fr : p.fr * .5);
      });
      leg(-16, p.ax, p.ay, p.ar, q ? 'queen.boot' : 'fairy.fuzzy'); leg(16, p.bx, p.by, p.br, q ? 'queen.boot' : 'fairy.glass');
      this.skirt(x, pass, C, q ? { c: '#1f5a60', dark: '#0f3440', len: 154, gap: 14, wide: 108, waist: 38, puff: 4 } : { c: '#8d6ad6', dark: '#5f3fa6', len: 84, gap: 20, wide: 84, waist: 48, puff: 26 });
      const near = () => { if (q) this.bit(x, pass, 'queen.mirror.' + (this.mir || (this.look === 'hurt' || this.look === 'ko' ? 'ouch' : 'bored')), p.nx, p.ny, p.w, p.bs); this.limb(x, pass, nS[0], nS[1], p.nx, p.ny, p.nb, q ? 20 : 19, C(q ? '#1f5a60' : '#8d6ad6')); this.bit(x, pass, this.id + '.hand', p.nx, p.ny, p.nr); };
      this.body(x, hip, () => {
        this.bit(x, pass, this.id + '.body', 0, 0); if (!this.top) near();
        const n = q ? [6, -256] : [6, -168]; x.save(); x.translate(n[0] + p.hx, n[1] + p.hy); x.rotate((p.hr - p.lean * .45) * PI / 180); x.translate(-n[0], -n[1]); art.stamp(x, this.id + '.head.' + look, pass, this.alt); x.restore();
        if (this.top) near();
      });
    }
    // Trousers, a body, two arms and a head: Jack and the Giant.
    folk(x, pass, C) {
      const p = this.p, j = this.id === 'jack', rig = this.rig, hip = rig.hip, [nS, fS] = rig.shoulder, [aw, lw] = rig.limb, id = this.id, look = { bite: 'yell', blow: 'yell', inhale: 'guard' }[this.look] || this.look, sleeve = C(j ? '#fbeccb' : '#8aa04a'), hold = this.prop || (j ? 'pole' : 'spoon');
      const leg = (jx, fx, fy, fr) => { const a = fr * PI / 180, up = j ? 26 : 30; this.limb(x, pass, jx, hip + (j ? -3 : 26) + p.y, fx + sin(a) * up, fy - Math.cos(a) * up, jx < 0 ? 5 + p.y * .2 : -5 - p.y * .2, lw, C(j ? '#4a78b0' : '#7a4a34')); this.bit(x, pass, id + (j ? '.boot' : '.foot'), fx, fy, fr); };
      // The sleeve stops short of the wrist, so there is some arm to see.
      const arm = (S0, hx, hy, b, c) => { this.limb(x, pass, S0[0], S0[1], hx, hy, b, aw * .8, C(j ? '#e3a877' : '#f0b896')); const dx = hx - S0[0], dy = hy - S0[1], l = Math.hypot(dx, dy) || 1, q = j ? .62 : .5; this.limb(x, pass, S0[0], S0[1], S0[0] + dx * q - dy / l * b * .5, S0[1] + dy * q + dx / l * b * .5, b * .4, aw, c); };
      const hand = j ? 'jack.fist' : 'giant.hand';
      this.body(x, hip, () => {
        if (!j) this.bit(x, pass, 'giant.cloud', -58 + sin(this.beat * .02) * 16 - this.cl * 20, -396 + sin(this.beat * .035) * 6 + p.hy, 0, .8);
        arm(fS, p.fx, p.fy, p.fb, C(j ? '#fbeccb' : '#58702e')); if (hold === 'bean') this.bit(x, pass, 'jack.bean', p.fx + 8, p.fy - 20, p.fr); this.bit(x, pass, hand, p.fx, p.fy, p.fr);
      });
      leg(j ? -18 : -52, p.ax, p.ay, p.ar); leg(j ? 20 : 50, p.bx, p.by, p.br);
      const near = () => { if (hold === 'axe' || hold === 'pole' || hold === 'spoon') this.bit(x, pass, id + '.' + hold, p.nx, p.ny, p.w, p.bs); arm(nS, p.nx, p.ny, p.nb, sleeve); this.bit(x, pass, hand, p.nx, p.ny, p.nr); };
      this.body(x, hip, () => {
        this.bit(x, pass, id + '.body', 0, 0); if (!this.top) near(); if (j) this.bit(x, pass, 'jack.scarf', 0, 0);
        const [cx, cy] = rig.neck; x.save(); x.translate(cx + p.hx, cy + p.hy); x.rotate((p.hr - p.lean * .45) * PI / 180); if (j) x.translate(...rig.head); else x.translate(-cx, -cy);
        art.stamp(x, id + '.head.' + look, pass, this.alt);
        if (j) { const up = Math.max(0, this.cl), hen = look === 'hurt' || look === 'ko' ? 'ouch' : up > .3 || look === 'yell' ? 'flap' : 'calm'; this.bit(x, pass, 'jack.hen.' + hen, 6 - this.cl * 6, -50 - up * 26, -this.cl * 9 + sin(this.beat * .09) * 2, .92); }
        x.restore(); if (this.top) near();
      });
    }
    girl(x, pass, C) {
      const p = this.p, hip = this.rig.hip, [nS, fS] = this.rig.shoulder, look = { bite: 'yell', blow: 'yell', inhale: 'guard' }[this.look] || this.look, skin = C('#f8cba6'), hold = this.prop || 'bowl';
      const leg = (jx, fx, fy, fr) => { const a = fr * PI / 180; this.limb(x, pass, jx, hip + 2 + p.y, fx + sin(a) * 20, fy - Math.cos(a) * 20, jx < 0 ? 5 : -5, 16, '#fffdf3', C('#5b9bd8')); this.bit(x, pass, 'goldie.shoe', fx, fy, fr); };
      const arm = (S0, hx, hy, b) => { this.limb(x, pass, S0[0], S0[1], hx, hy, b, 15, skin); this.bit(x, pass, 'goldie.puff', S0[0] + (hx - S0[0]) * .12, S0[1] + 6 + (hy - S0[1]) * .12, 0); };
      this.body(x, hip, () => {
        if (!this.away) this.bit(x, pass, 'goldie.cub', -56 - this.cl * 7, -122 - Math.max(0, this.cl) * 16 + sin(this.beat * .05) * 2, -8 - this.cl * 14, .96);
        arm(fS, p.fx, p.fy, p.fb); if (hold === 'bowl' || hold === 'stir') this.bit(x, pass, 'goldie.bowl' + (this.bowl || ''), p.fx + 12, p.fy - 16, p.fr, hold === 'stir' || this.bowl ? Math.max(1.12, p.bs) : .92); this.bit(x, pass, 'goldie.fist', p.fx, p.fy, p.fr * .5);
      });
      leg(-17, p.ax, p.ay, p.ar); leg(18, p.bx, p.by, p.br);
      const near = () => { if (hold === 'chair') this.bit(x, pass, 'goldie.chair', p.nx, p.ny, p.w, p.bs); if (hold === 'stir') this.bit(x, pass, 'goldie.spoon', p.nx, p.ny, 196); arm(nS, p.nx, p.ny, p.nb); this.bit(x, pass, 'goldie.fist', p.nx, p.ny, p.nr); };
      this.body(x, hip, () => {
        this.bit(x, pass, 'goldie.body', 0, 0); if (!this.top) near(); this.bit(x, pass, 'goldie.collar', 0, 0);
        x.save(); x.translate(2 + p.hx, -166 + p.hy); x.rotate((p.hr - p.lean * .45 - this.cl * 3) * PI / 180); x.translate(0, -54); art.stamp(x, 'goldie.head.' + look, pass, this.alt); x.restore(); if (this.top) near();
      });
    }
    stack(x, pass, C) {
      const p = this.p, hip = this.rig.hip, [nS, fS] = this.rig.shoulder, look = { bite: 'yell', blow: 'yell', inhale: 'guard' }[this.look] || this.look, n = this.form, pink = ['#f9bfc0', '#f3a8a4', '#e58f88'], peek = look === 'hurt' || look === 'ko' ? 'hurt' : look === 'yell' || look === 'happy' ? 'yell' : 'idle', hold = this.prop;
      const leg = (jx, fx, fy, fr) => { const a = fr * PI / 180; this.limb(x, pass, jx, hip + p.y, fx + sin(a) * 18, fy - Math.cos(a) * 18, jx < 0 ? 4 : -4, 19, C(pink[(n + 2) % 3])); this.bit(x, pass, 'pigs.shoe', fx, fy, fr); };
      const arm = (S0, hx, hy, b, c) => { this.limb(x, pass, S0[0], S0[1], hx, hy, b, 15, C(pink[(n + 1) % 3])); const dx = hx - S0[0], dy = hy - S0[1], l = Math.hypot(dx, dy) || 1, q = .76; this.limb(x, pass, S0[0], S0[1], S0[0] + dx * q - dy / l * b * .7, S0[1] + dy * q + dx / l * b * .7, b * .5, 29, c); this.bit(x, pass, 'pigs.hoof', hx, hy, Math.atan2(dy, dx) * 180 / PI, .92); };
      this.body(x, hip, () => arm(fS, p.fx, p.fy, p.fb, C('#8d6b3a')));
      leg(-26, p.ax, p.ay, p.ar); leg(28, p.bx, p.by, p.br);
      const near = () => { if (hold === 'hay' || hold === 'stick' || hold === 'pot') this.bit(x, pass, 'pigs.' + hold, p.nx + (hold === 'hay' ? 18 : 0), p.ny, p.w, p.bs); arm(nS, p.nx, p.ny, p.nb, C('#c8a368')); };
      this.body(x, hip, () => {
        const top = [14 + p.hx, -304 + p.hy]; this.limb(x, pass, 8, -236, top[0] - 4, top[1] + 30, 0, 48, C(pink[n]));      // the top pig, from the collar up
        this.bit(x, pass, 'pigs.coat', 0, 0); this.bit(x, pass, 'pigs.hole', 8, -172, 0, .86); this.bit(x, pass, 'pigs.peek' + (n + 1) % 3 + '.' + peek, 6 + p.hx * .3, -172, sin(this.beat * .05 + 1) * 3, .56);
        this.bit(x, pass, 'pigs.hole', 8, -84, 0, .9); if (hold !== 'nip') this.bit(x, pass, 'pigs.peek' + (n + 2) % 3 + '.' + peek, 5, -84, sin(this.beat * .043) * 3, .58); this.bit(x, pass, 'pigs.belt', 0, 0);
        if (hold === 'nip') { this.limb(x, pass, 10, -84, 116, -62, 6, 34, C(pink[(n + 2) % 3])); this.bit(x, pass, 'pigs.peek' + (n + 2) % 3 + '.yell', 138, -60, 8, .8); }
        if (!this.top) near(); x.save(); x.translate(...top); x.rotate((p.hr - p.lean * .42) * PI / 180); art.stamp(x, B.headName('pigs', look, n), pass, this.alt); x.restore(); if (this.top) near();
      });
    }
    // Midnight Makeover: whoever it is, they are now a pumpkin on legs with their own face still on top.
    pumpkin(x, pass) {
      const p = this.p, k = B.SIZE / this.rig.scale, a = this.beat * .42, go = this.moving, hop = go ? Math.abs(sin(a)) * 13 : Math.abs(sin(this.beat * .12)) * 3, HEAD = B.HEADS[this.id];
      x.save(); x.scale(k, k); x.translate(0, -90); x.rotate(p.lean * .8 * PI / 180); x.translate(0, 90);
      for (const d of [-1, 1]) this.bit(x, pass, 'odd.foot', d * 26 - 4 + (go ? sin(a) * d * 16 : 0), go ? -Math.max(0, Math.cos(a) * d) * 14 : 0, 0);
      x.translate(0, -hop - 8); const sq = 1 + sin(a) * (go ? .05 : 0); x.scale(1 / sq, sq);
      const head = () => { x.save(); x.translate(4, -142); x.rotate(sin(a) * (go ? 5 : 1.5) * PI / 180); x.scale(HEAD[2], HEAD[2]); x.translate(-HEAD[0], -HEAD[1]); if (this.id === 'ginger') art.stamp(x, 'ginger.disc', pass, this.alt); if (this.id !== 'humpty') art.stamp(x, B.headName(this.id, this.id === 'wolf' && this.look === 'guard' ? 'blink' : this.look === 'idle' || this.look === 'yell' && this.id !== 'wolf' ? 'hurt' : this.look, this.form), pass, this.alt); x.restore(); };
      head(); this.bit(x, pass, 'odd.body', 0, 0); if (this.id === 'humpty') { if (pass === 'top') { x.save(); x.translate(4, -76); x.scale(.95, .95); x.translate(-30, 196); art.stamp(x, 'humpty.head.hurt', 'top', this.alt); x.restore(); } this.bit(x, pass, 'humpty.hat', 8, -122, 8); } else this.bit(x, pass, 'odd.leaf', 0, -108, 0);
      x.restore();
    }
    // Gingerbread is one piece of dough: every limb is outlined first, then all of them are filled, so no seams show.
    dough(x, pass, C) {
      const p = this.p, hip = this.rig.hip, a = p.lean * PI / 180, ca = Math.cos(a), sa = sin(a), at = (px, py) => { const X = px * (1 + (1 - p.sq) * .5), Y = (py - hip) * p.sq; return [X * ca - Y * sa, X * sa + Y * ca + hip + p.y]; };
      const bend = (A, Z, b) => { const dx = Z[0] - A[0], dy = Z[1] - A[1], l = Math.hypot(dx, dy) || 1; return [A, [(A[0] + Z[0]) / 2 - dy / l * b, (A[1] + Z[1]) / 2 + dx / l * b], Z]; };
      const H0 = at(0, -92), S0 = at(2, -138), low = Math.max(0, p.y) * .5, legs = [bend(H0, [p.ax, p.ay - 32], 4 + low), bend(H0, [p.bx, p.by - 32], -4 - low)], near = bend(at(-6, -138), at(p.nx, p.ny), p.nb), far = bend(at(10, -138), at(p.fx, p.fy), p.fb), body = bend(S0, H0, 0);
      const nearOver = this.top || p.nx > -30, farOver = this.top || p.fx < 34, list = [[legs[0], 42], [legs[1], 42], [body, 64]]; if (!nearOver) list.push([near, 38]); if (!farOver) list.push([far, 38]);
      const line = (q, w, c) => { x.beginPath(); x.moveTo(...q[0]); x.quadraticCurveTo(...q[1], ...q[2]); x.lineCap = 'round'; x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
      const head = fn => { const n = at(8 + p.hx, -204 + p.hy); x.save(); x.translate(...n); x.rotate((p.lean * .55 + p.hr) * PI / 180); x.translate(-8, 204); fn(); x.restore(); }, disc = Puppet.disc || (Puppet.disc = new Path2D(art.cookie));
      const all = (grow, c) => { for (const [q, w] of list) line(q, w + grow, c); head(() => { x.fillStyle = c; x.fill(disc); if (grow) { x.lineJoin = 'round'; x.lineWidth = grow; x.strokeStyle = c; x.stroke(disc); } }); };
      const cuff = q => { const dx = q[2][0] - q[1][0], dy = q[2][1] - q[1][1]; x.save(); x.translate(q[2][0], q[2][1]); x.rotate(Math.atan2(dy, dx)); x.translate(-9, -17); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(8, 4, 0, 9); x.quadraticCurveTo(-8, 13, 0, 18); x.quadraticCurveTo(8, 22, 0, 27); x.quadraticCurveTo(-6, 31, 0, 34); x.lineCap = 'round'; x.lineWidth = 11; x.strokeStyle = INK; x.stroke(); x.lineWidth = 6; x.strokeStyle = '#fffdf3'; x.stroke(); x.restore(); };
      const over = (q, w) => { if (pass === 'edge') { line(q, w + 23, art.PAPER); return; } line(q, w + 11, INK); line(q, w, C('#d58a3f')); cuff(q); };
      if (this.prop === 'pin') { const n = near[2], f = far[2]; this.bit(x, pass, 'ginger.pin', (n[0] + f[0]) / 2, (n[1] + f[1]) / 2, Math.atan2(f[1] - n[1], f[0] - n[0]) * 180 / PI, .95); }
      if (pass === 'edge') all(23, art.PAPER);
      else {
        x.save(); x.translate(-6, 4); all(11, INK); all(0, C('#8a4a22')); x.restore(); all(11, INK); all(0, C('#d58a3f'));
        cuff(legs[0]); cuff(legs[1]); if (!nearOver) cuff(near); if (!farOver) cuff(far);
        this.bit(x, pass, 'ginger.button', ...at(5, -132), p.lean); this.bit(x, pass, 'ginger.button2', ...at(4, -102), p.lean);
        head(() => art.stamp(x, 'ginger.head.' + (this.look === 'bite' ? 'yell' : this.look), 'top', this.alt));
      }
      if (farOver) over(far, 38); if (this.prop === 'bag') { const f = far[2]; this.bit(x, pass, 'ginger.bag', f[0] + 14, f[1], p.lean + p.fr); if (pass === 'top') { line([[f[0] - 9, f[1] + 7], [f[0], f[1] + 3], [f[0] + 7, f[1] - 5]], 30, INK); line([[f[0] - 9, f[1] + 7], [f[0], f[1] + 3], [f[0] + 7, f[1] - 5]], 19, C('#d58a3f')); } } if (nearOver) over(near, 38);
    }
    // Draws onto a spare canvas first (so the whole puppet casts one shadow), then onto the stage at x, y.
    draw(ctx, x, y, face, res, o) {
      o = o || {}; const W = 860, H = 720, ox = W / 2, oy = 570, c = Puppet.sheet || (Puppet.sheet = art.canvas(10, 10)), w = Math.ceil(W * res), h = Math.ceil(H * res), dark = Puppet.dark || (Puppet.dark = art.canvas(10, 10));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'), p = this.p, s = this.rig.scale;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
      for (const pass of ['edge', 'top']) {
        g.setTransform(res, 0, 0, res, ox * res, oy * res); const t = Math.abs(p.turn) < .08 ? .08 : p.turn; g.scale(face * t * s * (1 + (1 - this.flat) * .22), s * this.flat); g.translate(0, p.oy + this.rig.mid); g.rotate(p.spin * PI / 180); g.translate(0, -this.rig.mid);
        this.paint(g, pass);
      }
      if (o.flash) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = o.flash; g.fillStyle = o.tint || '#fff'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
      const sw = w >> 1, sh = h >> 1; if (dark.width !== sw || dark.height !== sh) { dark.width = sw; dark.height = sh; } const k = dark.getContext('2d');       // the shadow, at half size
      k.globalCompositeOperation = 'copy'; k.drawImage(c, 0, 0, sw, sh); k.globalCompositeOperation = 'source-in'; k.fillStyle = INK; k.fillRect(0, 0, sw, sh);
      const a = o.alpha || 1; ctx.save(); ctx.globalAlpha = .3 * a; ctx.drawImage(dark, x - ox + 8, y - oy + 9, W, H); ctx.globalAlpha = a; if (o.grey) ctx.filter = 'grayscale(1) contrast(.8) brightness(1.08)'; ctx.drawImage(c, x - ox, y - oy, W, H); ctx.restore();
    }
  }
  B.Puppet = Puppet; B.RIG = RIG; B.kit = { lerp, borrow, plain };
})(window);
