/* Ruhepol – Inhalte: Meditationstexte, Atemmuster, Kurs, Wissen.
   Schritt-Typen:
   S(text)        sprechen
   P(sek)         feste Pause
   F(gewicht)     dehnbare Stille (füllt die gewählte Länge auf)
   BELL()         Klangschale
   PH(titel)      Abschnittsname im Player
   BR(muster, {sek | w, cues})  geführte Atmung (Kreis + Klang)          */

const S = t => ({ t: 'say', text: t });
const P = s => ({ t: 'pause', sec: s });
const F = (w = 1) => ({ t: 'flex', w });
const BELL = () => ({ t: 'bell' });
const PH = l => ({ t: 'phase', label: l });
const GO = () => ({ t: 'go' }); // hierhin springt „Einführung überspringen“
const BR = (pat, o = {}) => ({ t: 'breath', pat, sec: o.sec || 0, cycles: o.cycles || 0, w: o.w || 0, cues: o.cues ?? 2, counts: o.counts || 0 });

/* ---------- Atemmuster ---------- */
// Phasen: in = einatmen, in2 = nachatmen (Seufzer), hold = halten, out = ausatmen
// intro: wird in der geführten Takt-Atmung gesprochen
const PATTERNS = {
  ruhetakt: { name: 'Ruhe-Takt', short: '4 · 2 · 6', phases: [['in', 4], ['hold', 2], ['out', 6]], best: true,
    intro: 'Vier Sekunden einatmen, zwei Sekunden halten, sechs Sekunden ausatmen.',
    desc: 'Unsere Empfehlung mit Halten: 5 Atemzüge pro Minute, kurze Pause, lange Ausatmung. Genau im Bereich, in dem langsames Atmen am besten belegt ist.' },
  resonanz: { name: 'Resonanzatmung', short: '5 · 5', phases: [['in', 5], ['out', 5]], best: true,
    intro: 'Fünf Sekunden einatmen, fünf Sekunden ausatmen.',
    desc: '6 Atemzüge pro Minute. In diesem Tempo steigt die Herzratenvariabilität am stärksten an – ein Zeichen für einen aktiven Vagusnerv.' },
  lang: { name: 'Lange Ausatmung', short: '4 · 6', phases: [['in', 4], ['out', 6]], best: true,
    intro: 'Vier Sekunden einatmen, sechs Sekunden ausatmen.',
    desc: 'Die Ausatmung ist länger als die Einatmung. Beim Ausatmen bremst der Vagusnerv den Herzschlag – und lange Ausatmungen werden als besonders entspannend erlebt.' },
  seufzer: { name: 'Zyklisches Seufzen', short: '2 + 1 · 7', phases: [['in', 2.5], ['in2', 1], ['out', 7]],
    intro: 'Tief durch die Nase einatmen, kurz nachatmen, und lang durch den Mund aus.',
    desc: 'Tief durch die Nase einatmen, kurz nachatmen, lang durch den Mund aus. In einer Stanford-Studie (2023) hob das die Stimmung am stärksten.' },
  tief: { name: 'Tiefe Ausatmung', short: '4 · 8', phases: [['in', 4], ['out', 8]],
    intro: 'Vier Sekunden einatmen, acht Sekunden ausatmen.',
    desc: 'Nur 5 Atemzüge pro Minute mit sehr langer Ausatmung. Gut am Abend. Für Fortgeschrittene – fang mit „Lange Ausatmung“ an.' },
  box: { name: 'Box-Atmung', short: '4 · 4 · 4 · 4', phases: [['in', 4], ['hold', 4], ['out', 4], ['hold', 4]],
    intro: 'Vier Sekunden einatmen, vier halten, vier ausatmen, und vier Sekunden halten.',
    desc: 'Ein, halten, aus, halten. Eher sammelnd als einschläfernd. Achtung: Im direkten Vergleich wirkte sie schwächer auf den Vagusnerv als 6 Atemzüge pro Minute und war schwerer durchzuhalten.' },
  f478: { name: '4-7-8-Atmung', short: '4 · 7 · 8', phases: [['in', 4], ['hold', 7], ['out', 8]],
    intro: 'Vier Sekunden einatmen, sieben Sekunden halten, acht Sekunden ausatmen.',
    desc: 'Beliebte Einschlaf-Atmung, aber wenig erforscht – im direkten Vergleich schwächer als 6 Atemzüge pro Minute. Wird das lange Halten unangenehm: „Ruhe-Takt“ nehmen.' },
  eigen: { name: 'Eigener Takt', short: '', phases: [['in', 4], ['hold', 2], ['out', 6]],
    intro: 'Du atmest in deinem eigenen Takt.',
    desc: 'Stell Einatmen, Halten und Ausatmen selbst ein.' }
};
const cycleLen = pat => pat.phases.reduce((a, p) => a + p[1], 0);
const hasHold = pat => pat.phases.some(p => p[0] === 'hold');

/* ---------- Bausteine ---------- */
const ARRIVE_SIT = [
  S('Willkommen. Schön, dass du dir diese Zeit nimmst.'),
  S('Setz dich bequem hin. Aufrecht, aber nicht steif. Die Füße stehen auf dem Boden, die Hände ruhen auf den Oberschenkeln.'),
  S('Wenn es sich gut anfühlt, schließe die Augen. Oder lass den Blick weich vor dir auf den Boden sinken.'),
  P(3), GO()
];
const ARRIVE_LIE = [
  S('Willkommen. Schön, dass du dir diese Zeit nimmst.'),
  S('Leg dich bequem auf den Rücken. Die Arme liegen locker neben dem Körper. Die Beine sind ausgestreckt, die Füße dürfen leicht nach außen fallen.'),
  S('Wenn du magst, leg ein Kissen unter die Knie. Und wenn es sich gut anfühlt, schließe die Augen.'),
  P(3), GO()
];
const ARRIVE_ANY = [
  S('Willkommen. Schön, dass du dir diese Zeit nimmst.'),
  S('Mach es dir bequem, im Sitzen oder im Liegen. So, dass dein Körper nichts halten muss.'),
  S('Wenn es sich gut anfühlt, schließe die Augen.'),
  P(3), GO()
];
const SIGHS = n => [
  PH('Ankommen'),
  S('Wir beginnen mit ein paar tiefen Seufzern. Atme durch die Nase tief ein. Dann noch ein kleines Stück nachatmen. Und dann lang und langsam durch den Mund aus. Wann du nachatmest, zeigt dir ein leises Pling.'),
  GO(), BR(PATTERNS.seufzer, { cycles: n, cues: 2 }),
  S('Gut. Lass den Atem jetzt wieder von allein fließen.'),
  P(4)
];
const CLOSE = [
  PH('Ausklang'),
  S('Langsam kommst du zum Ende dieser Übung.'),
  S('Spür noch einmal deinen ganzen Körper, so wie er jetzt gerade ist.'),
  P(4),
  S('Nimm einen etwas tieferen Atemzug.'),
  P(5),
  S('Bewege sanft deine Finger und Zehen. Vielleicht magst du dich strecken.'),
  S('Und wenn du so weit bist, öffne die Augen. Nimm diese Ruhe mit in das, was jetzt kommt.'),
  P(2),
  BELL()
];
const CLOSE_SHORT = [
  PH('Ausklang'),
  S('Spür noch einmal nach, wie es dir jetzt geht.'),
  P(4),
  S('Wenn du so weit bist, öffne die Augen.'),
  P(1),
  BELL()
];
const CLOSE_SLEEP = [
  PH('Einschlafen'),
  S('Du musst jetzt nichts mehr tun.'),
  S('Lass den Atem kommen und gehen, ganz von allein. Lass den Körper schwer sein.'),
  P(8),
  S('Wenn Gedanken kommen, lass sie vorbeiziehen wie Wolken.'),
  P(8),
  S('Du darfst jetzt einfach schlafen.'),
  F(1)
];
const REMIND = [
  S('Wenn du merkst, dass deine Gedanken abgeschweift sind, ist das völlig in Ordnung. Genau dieser Moment des Bemerkens ist die Übung. Kehre freundlich zurück.'),
  S('Es gibt nichts zu erreichen. Du musst nichts Besonderes fühlen. Nur wahrnehmen, was gerade da ist.'),
  S('Wenn du an einer Stelle nichts spürst, ist auch das eine Wahrnehmung. Bleib einfach mit deiner Aufmerksamkeit dort.'),
  S('Mit jeder Ausatmung darfst du ein bisschen mehr loslassen.'),
  S('Wenn Unruhe auftaucht, ist auch sie willkommen. Spür, wo sie im Körper sitzt, und atme sanft dorthin.'),
  S('Du machst das gut. Einfach weiter, Atemzug für Atemzug.')
];
const remind = i => REMIND[i % REMIND.length];
// Eine Minute langsames Atmen: tägliche Atempraxis in jeder Kurswoche (HRV-Training wirkt durch Regelmäßigkeit)
const SLOW_MIN = [PH('Ruhig atmen'), S('Bevor wir beginnen, eine Minute ruhiger Atem. Vier Sekunden ein, sechs Sekunden aus.'),
  BR({ phases: [['in', 4], ['out', 6]] }, { sec: 60, cues: 1 }), S('Lass den Atem wieder frei.'), P(2)];

/* ---------- Bodyscan ---------- */
const R = {
  ground: 'Spüre, wo dein Körper die Unterlage berührt. Die Fersen, die Waden, das Becken, der Rücken, der Hinterkopf. Lass dich tragen. Mit jeder Ausatmung darfst du ein bisschen schwerer werden.',
  groundSit: 'Spüre, wo dein Körper Kontakt hat. Die Füße auf dem Boden, das Gesäß auf der Sitzfläche, vielleicht der Rücken an der Lehne. Lass dich tragen.',
  lToes: 'Lenke deine Aufmerksamkeit nun wie einen sanften Lichtstrahl hinunter zu den Zehen des linken Fußes. Der große Zeh, der kleine Zeh, die Zehen dazwischen. Vielleicht Wärme, Kühle oder ein Kribbeln. Was auch immer da ist, ist in Ordnung.',
  lFoot: 'Weite die Aufmerksamkeit auf den ganzen linken Fuß aus. Die Fußsohle, die Ferse, den Fußrücken, den Knöchel.',
  breatheFoot: 'Stell dir vor, du atmest bis hinunter in den Fuß. Beim Einatmen strömt der Atem durch den Körper nach unten. Beim Ausatmen wird der Fuß weich und schwer.',
  lLower: 'Wandere nun weiter zum linken Unterschenkel. Die Wade, das Schienbein. Und dann das Knie, die Kniescheibe, die Kniekehle.',
  lUpper: 'Jetzt der linke Oberschenkel. Spüre seine Länge und sein Gewicht. Die großen Muskeln müssen gerade nichts tun.',
  lLeg: 'Spüre das ganze linke Bein, von den Zehen bis zur Hüfte. Und dann lass es los, ganz sanft.',
  rToes: 'Wechsle nun zum rechten Fuß. Zu den Zehen. Zum großen Zeh, zum kleinen Zeh, zu den Zehen dazwischen.',
  rFoot: 'Die ganze rechte Fußsohle, die Ferse, der Fußrücken, der Knöchel. Atme sanft in den Fuß hinein, und lass ihn beim Ausatmen schwer werden.',
  rLower: 'Der rechte Unterschenkel. Die Wade, das Schienbein, das Knie, die Kniekehle.',
  rUpper: 'Der rechte Oberschenkel. Spüre sein Gewicht, die Auflage, die Wärme.',
  rLeg: 'Das ganze rechte Bein, von den Zehen bis zur Hüfte. Und dann lass auch dieses Bein los.',
  feet: 'Lenke deine Aufmerksamkeit nun wie einen sanften Lichtstrahl hinunter zu deinen Füßen. Die Zehen, die Fußsohlen, die Fersen. Vielleicht Wärme, Kühle oder ein Kribbeln. Was auch immer da ist, ist in Ordnung.',
  legsLower: 'Wandere weiter zu den Unterschenkeln. Die Waden, die Schienbeine, die Knie.',
  legsUpper: 'Und dann die Oberschenkel. Spüre ihr Gewicht. Beide Beine dürfen jetzt ganz schwer werden.',
  legs: 'Wandere von den Füßen langsam nach oben. Die Unterschenkel, die Knie, die Oberschenkel. Beide Beine werden schwer und ruhig.',
  pelvis: 'Komm nun zum Becken. Die Hüften, das Gesäß, der Kontakt zur Unterlage. Lass hier alles schwer werden.',
  belly: 'Wandere zum Bauch. Spüre, wie er sich mit dem Atem hebt und senkt. Ganz von allein. Du musst den Atem nicht machen, er atmet dich.',
  back: 'Jetzt der Rücken. Der untere Rücken, die Mitte, der Bereich zwischen den Schulterblättern. Vielleicht gibt es Stellen, die fest sind. Atme freundlich hinein und lass sie so sein, wie sie sind.',
  chest: 'Die Brust. Der Brustkorb weitet sich beim Einatmen und sinkt beim Ausatmen. Vielleicht spürst du sogar deinen Herzschlag. Wenn nicht, ist das auch in Ordnung.',
  trunk: 'Komm nun zum Rumpf. Der Bauch hebt und senkt sich mit dem Atem. Der Brustkorb weitet sich und sinkt. Der Rücken ruht. Alles geschieht von allein.',
  hands: 'Lenke die Aufmerksamkeit zu beiden Händen. Die Fingerspitzen, die Handflächen, die Handrücken. Vielleicht pulsiert es leicht, vielleicht ist es warm.',
  arms: 'Die Unterarme, die Ellenbogen, die Oberarme. Beide Arme liegen schwer und entspannt.',
  armsHands: 'Lenke die Aufmerksamkeit zu den Händen. Die Fingerspitzen, die Handflächen. Und dann die Arme hinauf bis zu den Schultern. Schwer und entspannt.',
  shoulders: 'Die Schultern. Hier sammelt sich oft Anspannung. Atme ein, und beim Ausatmen lass die Schultern ein kleines Stück sinken.',
  neck: 'Der Nacken, die Seiten des Halses, die Kehle. Weich und weit.',
  face: 'Komm nun zum Gesicht. Der Kiefer darf locker werden, die Zähne lösen sich leicht voneinander. Die Zunge liegt weich im Mund. Die Wangen, die Lippen.',
  eyes: 'Die Augen ruhen schwer in ihren Höhlen. Die Stirn wird glatt und weit.',
  faceAll: 'Komm nun zum Gesicht. Lass den Kiefer locker. Die Zunge liegt weich im Mund. Die Augen ruhen schwer. Die Stirn wird glatt und weit.',
  head: 'Der Hinterkopf, die Schläfen, die Kopfhaut, der Scheitel.',
  whole: 'Und jetzt weite deine Aufmerksamkeit auf den ganzen Körper aus. Von den Zehen bis zum Scheitel. Ein Körper, der atmet. Stell dir vor, du atmest durch den ganzen Körper ein, und beim Ausatmen sinkt alles noch ein wenig tiefer in die Ruhe.'
};
// [Text, Gewicht der Stille danach]
const SCAN_SHORT = [['feet', 1], ['legs', 1], ['trunk', 1.2], ['armsHands', 1], ['shoulders', 1], ['faceAll', 1], ['whole', 1.5]];
const SCAN_MED = [['feet', 1], ['legsLower', 0.8], ['legsUpper', 0.8], ['pelvis', 0.8], ['belly', 1], ['back', 1], ['chest', 1],
  ['hands', 0.8], ['arms', 0.6], ['shoulders', 0.8], ['neck', 0.6], ['faceAll', 1], ['head', 0.6], ['whole', 1.5]];
const SCAN_LONG = [['lToes', 1], ['lFoot', 0.8], ['breatheFoot', 1], ['lLower', 1], ['lUpper', 1], ['lLeg', 0.6],
  ['rToes', 1], ['rFoot', 1], ['rLower', 1], ['rUpper', 1], ['rLeg', 0.6],
  ['pelvis', 1], ['belly', 1.2], ['back', 1.2], ['chest', 1.2], ['hands', 1], ['arms', 1], ['shoulders', 1],
  ['neck', 0.8], ['face', 1], ['eyes', 0.8], ['head', 0.8], ['whole', 2]];

function scanSteps(list, { sitting = false, remindEvery = 4 } = {}) {
  const out = [PH('Bodyscan'), S(sitting ? R.groundSit : R.ground), F(0.8),
    S('Wir wandern jetzt langsam mit der Aufmerksamkeit durch den Körper. Du musst nichts verändern. Nur spüren, was da ist.'), P(2)];
  let r = 0;
  list.forEach(([k, w], i) => {
    out.push(S(R[k]), F(w));
    if (remindEvery && i > 0 && i % remindEvery === 0 && i < list.length - 2) out.push(remind(r++), F(0.4));
  });
  return out;
}

/* ---------- Freie Meditationen ---------- */
function breathAnchor(min) {
  const blocks = Math.max(1, Math.round(min / 3.5));
  const s = [...ARRIVE_SIT, ...SIGHS(3), PH('Atem als Anker'),
    S('Du musst den Atem jetzt nicht verändern. Lass ihn so, wie er ist.'),
    S('Suche dir die Stelle, an der du ihn am deutlichsten spürst. Vielleicht an der Nase, wo die Luft kühl hinein und warm hinaus strömt. Vielleicht in der Brust. Oder im Bauch, der sich hebt und senkt.'),
    S('Bleib mit deiner Aufmerksamkeit an dieser Stelle. Das ist dein Anker.'), F(1)];
  if (min <= 10) s.push(S('Wenn es dir hilft, zähle die Ausatmungen. Eins, zwei, bis zehn. Und dann wieder von vorn. Wenn du dich verzählst, fang einfach wieder bei eins an.'), F(1));
  for (let i = 0; i < blocks; i++) s.push(remind(i), F(1.5));
  s.push(S('Lass den Anker jetzt los. Spüre den ganzen Körper, der hier sitzt und atmet.'), F(0.5), ...CLOSE);
  return s;
}
function bodyscan(min) {
  const list = min <= 8 ? SCAN_SHORT : min <= 14 ? SCAN_MED : SCAN_LONG;
  return [...(min <= 8 ? ARRIVE_ANY : ARRIVE_LIE), ...(min <= 8 ? [] : SIGHS(2)), ...scanSteps(list, { remindEvery: min <= 8 ? 0 : 4 }), ...(min <= 8 ? CLOSE_SHORT : CLOSE)];
}
function breathTrainer(patKey, min) {
  const pat = PATTERNS[patKey];
  return [PH(pat.name), S(pat.name + '.'), S('Folge dem Kreis. Er wird größer, wenn du einatmest, und kleiner, wenn du ausatmest. Du kannst auch die Augen schließen und dem Klang folgen.'),
    S(patKey === 'seufzer' ? 'Durch die Nase ein, kurz nachatmen, und dann lang durch den Mund aus. Wann du nachatmest, zeigt dir ein leises Pling.' : 'Atme möglichst durch die Nase, sanft und ohne Anstrengung.'),
    ...(hasHold(pat) ? [S('Beim Halten bleibt alles weich. Nicht pressen, der Hals bleibt offen. Wird es unangenehm, lass das Halten einfach weg.')] : []),
    GO(), P(1), BR(pat, { w: 1, cues: 3, counts: hasHold(pat) ? 2 : 0 }), PH('Nachspüren'), S('Lass den Atem jetzt wieder frei fließen. Spür nach, wie es dir geht.'), P(10), BELL()];
}
// Geführte Meditation im Takt: Die Stimme zählt die Sekunden mit, dann trägt dich der Klang.
function guidedTakt(patKey, min) {
  const pat = PATTERNS[patKey];
  const blocks = Math.max(1, Math.round(min / 4));
  const s = [PH('Ankommen'), S('Willkommen. Mach es dir bequem, im Sitzen oder im Liegen, und schließe die Augen, wenn du magst.'), P(2),
    PH('Atmen im Takt'), S(pat.intro), S('Ich zähle am Anfang mit. Atme sanft durch die Nase.')];
  if (hasHold(pat)) s.push(S('Beim Halten bleibt alles weich, ohne zu pressen.'));
  const all = typeof ST === 'function' && ST().countAll;
  s.push(P(1), BR(pat, { cycles: 4, cues: 4, counts: 4 }),
    S(all ? 'Bleib in deinem Takt. Ich zähle weiter mit.' : 'Ab jetzt zähle ich nicht mehr. Der Klang und der Kreis tragen dich. Bleib in deinem Takt.'), BR(pat, { w: 1, cues: 0 }));
  const mid = [
    S('Spüre, wie der Körper mit jeder Ausatmung etwas schwerer wird.'),
    S('Wenn die Gedanken abschweifen, kehre einfach freundlich zum Takt zurück.'),
    S('Lass die Schultern sinken. Lass das Gesicht weich werden.'),
    S('Du musst nichts erreichen. Nur atmen, im Takt.')
  ];
  for (let i = 1; i < blocks; i++) s.push(mid[(i - 1) % mid.length], BR(pat, { w: 1, cues: 1 }));
  s.push(PH('Nachspüren'), S('Lass den Takt jetzt los. Der Atem darf wieder ganz von allein fließen.'), F(0.25), ...CLOSE);
  return s;
}
function deepRelax(min) {
  const list = min <= 18 ? SCAN_MED : SCAN_LONG;
  return [...ARRIVE_LIE, ...SIGHS(3), PH('Lange Ausatmung'),
    S('Wir verlängern jetzt die Ausatmung. Folge dem Klang: vier Sekunden ein, sechs Sekunden aus.'),
    BR(PATTERNS.lang, { w: 0.9, cues: 3 }), S('Lass den Atem wieder von allein fließen.'), P(3),
    ...scanSteps(list), PH('Stille'), S('Ruhe jetzt einfach in dieser Stille. Ohne etwas zu tun.'), F(1.5), ...CLOSE];
}
function sleepSession(min) {
  const list = min <= 12 ? SCAN_SHORT : SCAN_MED;
  return [S('Leg dich so hin, wie du gleich einschlafen möchtest. Mach das Licht aus. Lass das Handy einfach neben dir liegen.'), P(4),
    PH('Atem verlangsamen'), S('Atme ein paar Mal langsam ein, und noch länger aus. Folge dem Klang.'),
    GO(), BR(PATTERNS.tief, { w: 0.7, cues: 2 }), S('Lass den Atem jetzt los. Er findet seinen eigenen Rhythmus.'), P(3),
    ...scanSteps(list, { remindEvery: 0 }).filter(x => x.t !== 'phase'), ...CLOSE_SLEEP];
}
function sos() {
  return [PH('Akut runterfahren'), S('Du bist hier. Du bist sicher. Wir fahren jetzt gemeinsam runter.'),
    S('Atme durch die Nase tief ein, atme kurz nach, und lass die Luft lang durch den Mund raus. Wie ein Seufzer. Wann du nachatmest, zeigt dir ein leises Pling.'),
    BR(PATTERNS.seufzer, { cycles: 4, cues: 2 }), PH('Lange Ausatmung'), S('Jetzt ruhiger. Vier ein, sechs aus.'),
    BR(PATTERNS.lang, { w: 1, cues: 2 }), S('Spüre deine Füße auf dem Boden. Du hast das gerade selbst gemacht.'), P(4), BELL()];
}
function silence(min, interval) {
  const s = [PH('Stille'), S('Stille. Die Glocke begleitet dich.'), BELL()];
  const parts = interval ? Math.max(1, Math.round(min / interval)) : 1;
  for (let i = 0; i < parts; i++) { s.push(F(1)); if (i < parts - 1) s.push(BELL()); }
  s.push(BELL(), P(1), BELL());
  return s;
}

/* ---------- Progressive Muskelentspannung (nach Jacobson, Kurzform nach Bernstein & Borkovec) ---------- */
// je Muskelgruppe: [anspannen, loslassen] – etwa 6 s Spannung, danach lange Entspannung
const PMR_G = {
  haende: [S('Die Hände. Balle beide Hände zu Fäusten. Fest, aber ohne Schmerz. Spür die Spannung in Händen und Unterarmen.'), S('Und loslassen. Die Finger öffnen sich, ganz weich.')],
  arme: [S('Die Oberarme. Beuge die Arme und drück die Ellbogen nach unten. Spür die Spannung in den Oberarmen.'), S('Und loslassen. Die Arme sinken zurück, schwer und locker.')],
  gesicht: [S('Das Gesicht. Runzle die Stirn, kneif die Augen zusammen und beiß die Zähne leicht aufeinander.'), S('Und lösen. Das ganze Gesicht wird weich.')],
  stirn: [S('Die Stirn. Zieh die Augenbrauen hoch und runzle die Stirn.'), S('Und lösen. Die Stirn wird glatt und weit.')],
  augen: [S('Augen und Wangen. Kneif die Augen zusammen und rümpf die Nase.'), S('Und loslassen. Die Augen ruhen, die Wangen werden weich.')],
  kiefer: [S('Der Kiefer. Beiß die Zähne leicht aufeinander und drück die Zunge an den Gaumen.'), S('Und lösen. Die Zähne gehen auseinander, die Zunge liegt locker.')],
  nacken: [S('Der Nacken. Zieh das Kinn ein wenig Richtung Brust und spür die Spannung im Nacken.'), S('Und loslassen. Der Kopf ruht wieder ganz entspannt.')],
  schultern: [S('Die Schultern. Zieh beide Schultern hoch zu den Ohren.'), S('Und fallen lassen. Spür, wie die Schultern sinken.')],
  ruecken: [S('Der Rücken. Zieh die Schulterblätter nach hinten zusammen, die Brust wird weit.'), S('Und loslassen. Der Rücken sinkt zurück.')],
  bauch: [S('Der Bauch. Spann die Bauchmuskeln an, als würdest du dich auf einen Stoß vorbereiten.'), S('Und loslassen. Der Bauch wird weich, der Atem fließt frei.')],
  beine: [S('Die Beine. Drück die Oberschenkel zusammen und zieh die Zehenspitzen zu dir heran.'), S('Und loslassen. Die Beine werden schwer und warm.')],
  gesaess: [S('Gesäß und Oberschenkel. Drück die Oberschenkel fest zusammen und spann das Gesäß an.'), S('Und lösen. Die Beine werden schwer.')],
  waden: [S('Die Waden. Zieh die Zehenspitzen zu dir heran, Richtung Schienbein.'), S('Und loslassen. Die Füße fallen locker zur Seite.')],
  fuesse: [S('Die Füße. Krall die Zehen nach unten ein.'), S('Und lösen. Die Zehen werden weich.')]
};
const PMR_RELAX = [
  S('Spür den Unterschied zwischen Anspannung und Entspannung.'),
  S('Lass die Entspannung sich ausbreiten. Mit jeder Ausatmung ein bisschen mehr.'),
  S('Bleib mit der Aufmerksamkeit bei diesem Gefühl der Lockerheit.'),
  S('Atme ruhig weiter. Nichts tun, nur spüren.')
];
function pmr(min) {
  const list = min <= 12 ? ['haende', 'arme', 'gesicht', 'schultern', 'bauch', 'beine']
    : ['haende', 'arme', 'stirn', 'augen', 'kiefer', 'nacken', 'schultern', 'ruecken', 'bauch', 'gesaess', 'waden', 'fuesse'];
  const s = [...ARRIVE_ANY, PH('Muskelentspannung'),
    S('Bei dieser Übung spannst du nacheinander einzelne Muskelgruppen an, hältst die Spannung ein paar Sekunden und lässt dann los. So lernt der Körper den Unterschied zwischen Anspannung und Entspannung.'),
    S('Spanne nur so stark an, dass es nicht wehtut. Hast du an einer Stelle Schmerzen oder eine Verletzung, lass diese Stelle einfach aus. Atme beim Anspannen ruhig weiter.'),
    GO(), S('Wir beginnen.'), P(2)];
  list.forEach((k, i) => {
    const [tense, release] = PMR_G[k];
    s.push(tense, P(6), release, P(4), PMR_RELAX[i % PMR_RELAX.length], F(1));
  });
  s.push(PH('Ganz entspannt'), S('Spür jetzt deinen ganzen Körper. Von den Füßen bis zum Kopf, entspannt und schwer.'), F(1.5), ...CLOSE);
  return s;
}

/* ---------- Kurze Übungen (Alltag) ---------- */
const MINIS = {
  seufzer3: { title: 'Drei Seufzer', min: 1, desc: 'Schnellste Bremse für zwischendurch.', build: () => [PH('Drei Seufzer'),
    S('Drei Seufzer. Durch die Nase tief ein, kurz nachatmen, lang durch den Mund aus. Wann du nachatmest, zeigt dir ein leises Pling.'), BR(PATTERNS.seufzer, { cycles: 3, cues: 3 }), S('Gut. Spür kurz nach.'), P(4), BELL()] },
  atemraum: { title: 'Atemraum', min: 3, desc: 'Drei Minuten in drei Schritten: wahrnehmen, sammeln, weiten.', build: () => [
    PH('Wahrnehmen'), S('Der Atemraum. Richte dich auf und schließe die Augen.'), S('Erster Schritt: Was ist gerade da? Welche Gedanken? Welche Gefühle? Was spürst du im Körper? Nur bemerken, nichts ändern.'), P(40),
    PH('Sammeln'), S('Zweiter Schritt: Sammle die Aufmerksamkeit beim Atem. Im Bauch. Einatmen, ausatmen.'), P(45),
    PH('Weiten'), S('Dritter Schritt: Weite die Aufmerksamkeit auf den ganzen Körper aus. Den ganzen Körper, wie er atmet.'), P(40),
    S('Und dann öffne die Augen und geh mit dieser Weite weiter.'), BELL()] },
  fuesse: { title: 'Füße spüren', min: 1, desc: 'Erden in Sekunden, auch mit offenen Augen.', build: () => [PH('Füße spüren'),
    S('Spür deine Füße. Wie sie den Boden berühren. Das Gewicht, das nach unten sinkt.'), P(12),
    S('Drück die Füße ganz leicht in den Boden, und lass wieder los.'), P(12), S('Der Boden trägt dich.'), P(10), BELL()] },
  schultern: { title: 'Schultern & Kiefer lösen', min: 2, desc: 'Für Bildschirmtage und festen Nacken.', build: () => [PH('Lösen'),
    S('Zieh beim Einatmen die Schultern hoch zu den Ohren. Halte kurz. Und beim Ausatmen lass sie fallen.'), P(8),
    S('Noch einmal. Hoch, halten, und fallen lassen.'), P(8), S('Ein letztes Mal.'), P(9),
    S('Jetzt der Kiefer. Öffne den Mund ein wenig und lass den Unterkiefer hängen. Die Zunge liegt weich.'), P(15),
    S('Lass die Stirn glatt werden. Die Augen weich.'), P(15), S('Atme noch zweimal lang aus.'), P(14), BELL()] },
  benennen: { title: 'Gedanken benennen', min: 2, desc: 'Abstand gewinnen zu Grübeln und Kopfkino.', build: () => [PH('Benennen'),
    S('Schließe die Augen und spür deinen Atem.'), P(8),
    S('Wenn ein Gedanke kommt, gib ihm leise ein Wort: Planen. Erinnern. Sorgen. Bewerten. Und kehre dann zum Atem zurück.'), P(40),
    S('Du bist nicht deine Gedanken. Du kannst sie sehen, wie Autos auf einer Straße.'), P(40), BELL()] },
  herz: { title: 'Hand aufs Herz', min: 2, desc: 'Beruhigende Berührung, freundliche Worte.', build: () => [PH('Hand aufs Herz'),
    S('Leg eine Hand auf die Brust, auf dein Herz. Oder beide. Spür die Wärme der Hand.'), P(12),
    S('Atme langsam unter deiner Hand. Lang aus.'), P(15),
    S('Sag dir innerlich: Das ist gerade schwer. Es ist in Ordnung, dass es schwer ist. Ich bin für mich da.'), P(20),
    S('Bleib noch einen Moment so, mit der Hand auf dem Herzen.'), P(20), BELL()] },
  sos: { title: 'Akut runterfahren', min: 2, desc: 'Wenn Herz und Gedanken rasen.', build: () => sos() }
};

/* ---------- Freie Auswahl ---------- */
const FREE = [
  { id: 'bodyscan', title: 'Bodyscan', sub: 'Den Körper Stück für Stück spüren und loslassen. Liegend am schönsten.', lens: [7, 10, 20, 30], build: bodyscan, def: 10 },
  { id: 'anker', title: 'Atem als Anker', sub: 'Den Atem beobachten, ohne ihn zu machen. Die Grundübung.', lens: [5, 10, 15, 20], build: breathAnchor, def: 10 },
  { id: 'tief', title: 'Tiefenentspannung', sub: 'Lange Ausatmung, dann Bodyscan, dann Stille.', lens: [15, 25, 35], build: deepRelax, def: 25 },
  { id: 'schlaf', title: 'Einschlafen', sub: 'Langsamer Atem und weicher Bodyscan. Kein Weckklang am Ende.', lens: [10, 20], build: sleepSession, def: 20, sleep: true },
  { id: 'stille', title: 'Stille mit Glocke', sub: 'Ohne Anleitung. Die Klangschale zu Beginn, zwischendurch und am Ende.', lens: [5, 10, 15, 20, 30], build: m => silence(m, m >= 15 ? 5 : 0), def: 10 }
];

/* ---------- Top 5 nach Studienlage ---------- */
// Reihenfolge: Menge und Qualität der Studien + Stärke der beruhigenden Wirkung (Stand Dezember 2026)
const TOP = [
  { id: 'resonanz', title: 'Resonanzatmung', tag: '6 Atemzüge pro Minute', lens: [5, 10, 15, 20], def: 10,
    what: 'Fünf Sekunden ein, fünf Sekunden aus. Die Stimme zählt mit, du kannst die Augen schließen.',
    why: 'Am besten belegt: Eine Übersichtsarbeit mit über 200 Studien zeigt, dass langsames Atmen um 6 Atemzüge pro Minute den Vagusnerv messbar aktiviert (Laborde u. a., 2022). Als tägliches Training senkte es Stress und Angst deutlich (Goessl u. a., 2017).',
    build: m => breathTrainer('resonanz', m) },
  { id: 'achtsam', title: 'Achtsamkeit', tag: 'Atem als Anker', lens: [5, 10, 15, 20], def: 10,
    what: 'Den Atem beobachten, ohne ihn zu machen. Abschweifen bemerken und freundlich zurückkehren.',
    why: 'Die am häufigsten untersuchte Meditation. In vielen kontrollierten Studien senkte sie Angst, Stress und Grübeln in moderatem Ausmaß (Goyal u. a., 2014; Khoury u. a., 2015). Wirkt vor allem, wenn du sie über Wochen regelmäßig übst.',
    build: m => breathAnchor(m) },
  { id: 'pmr', title: 'Progressive Muskelentspannung', tag: 'nach Jacobson', lens: [10, 15, 20], def: 15,
    what: 'Muskelgruppen nacheinander kurz anspannen und dann lange loslassen. Gut, wenn du Anspannung im Körper spürst.',
    why: 'Seit Jahrzehnten erforscht und in Leitlinien empfohlen. Entspannungsverfahren wie diese verringerten Angst in einer Übersicht über 27 Studien in mittlerem Ausmaß (Manzoni u. a., 2008).',
    build: m => pmr(m) },
  { id: 'seufzer', title: 'Zyklisches Seufzen', tag: 'Doppelt einatmen, lang aus', lens: [5, 10], def: 5,
    what: 'Durch die Nase tief ein, kurz nachatmen, lang durch den Mund aus. Ein leises Pling zeigt das Nachatmen.',
    why: 'In einer Stanford-Studie besserten 5 Minuten täglich die Stimmung stärker als Achtsamkeitsmeditation und senkten die Atemfrequenz in Ruhe (Balban u. a., 2023). Sehr vielversprechend, aber bisher vor allem eine große Studie – deshalb Platz 4.',
    build: m => breathTrainer('seufzer', m) },
  { id: 'mitgefuehl', title: 'Selbstmitgefühl', tag: 'Hand aufs Herz', lens: [10, 15, 20], def: 15,
    what: 'Beruhigende Berührung, langsamer Atem und freundliche Sätze an dich selbst – statt innerer Kritik.',
    why: 'Mitgefühls-Übungen verbesserten in einer Übersicht über 21 Studien Stress, Angst und Wohlbefinden in moderatem Ausmaß (Kirby u. a., 2017). Schon eine kurze Übung senkte die Herzrate und erhöhte die HRV (Kirschner u. a., 2019).',
    build: m => COURSE[6].build(m) }
];
const TOP_WHY = [
  'Die Reihenfolge richtet sich danach, <b>wie viele und wie gute Studien</b> es gibt und <b>wie stark</b> die Übung in ihnen beruhigt hat.',
  '<b>Nicht in den Top 5:</b> der Bodyscan allein (in Studien nur mäßig wirksam, Gan u. a., 2022) sowie 4-7-8- und Box-Atmung (wenig erforscht, im direkten Vergleich schwächer als 6 Atemzüge pro Minute).',
  '<b>Am meisten wirkt die Übung, die du regelmäßig machst.</b> Die Rangliste ist eine Orientierung, kein Muss – probier alle fünf und bleib bei der, die dir guttut.'
];

/* ---------- Kurs: 8 Wochen ---------- */
// Jede Woche: eine Hauptübung (täglich), eine kurze Alltagsübung, ein Impuls.
const COURSE = [
  { w: 1, title: 'Ankommen', min: 7, mini: 'seufzer3',
    goal: 'Den Atem bemerken – ohne ihn zu verändern.',
    know: [
      'Dein Nervensystem hat zwei Hauptmodi: Der <b>Sympathikus</b> gibt Gas (Stress, Leistung, Alarm), der <b>Parasympathikus</b> bremst (Ruhe, Verdauung, Erholung). Sein wichtigster Nerv ist der <b>Vagusnerv</b>.',
      'Der Atem ist die einzige Stelle, an der du direkt in dieses System eingreifen kannst. Beim Einatmen wird das Herz kurz schneller, beim <b>Ausatmen</b> bremst der Vagus es wieder. Das kannst du nutzen.',
      'Diese Woche geht es nur ums Bemerken. Der tiefe Seufzer am Anfang ist der schnellste Weg, das Bremspedal anzutippen.'
    ],
    task: 'Morgens noch im Bett: drei Atemzüge bewusst spüren, bevor du aufs Handy schaust.',
    build: min => [...ARRIVE_SIT, ...SIGHS(3), PH('Atem bemerken'),
      S('Lass den Atem jetzt ganz natürlich fließen. Du musst nichts verändern.'),
      S('Spüre, wo du den Atem bemerkst. Vielleicht im Bauch, der sich hebt und senkt. Vielleicht an der Nase.'), F(1),
      S('Wir zählen jetzt die Ausatmungen. Bei jeder Ausatmung eine Zahl. Eins, zwei, bis zehn. Dann fängst du wieder bei eins an.'), F(1.2),
      remind(0), F(1), S('Hör jetzt auf zu zählen. Spür einfach nur den Atem, so wie er ist.'), F(1), ...CLOSE] },

  { w: 2, title: 'Die lange Ausatmung', min: 10, mini: 'sos',
    goal: 'Mit dem Atem bewusst auf die Bremse treten.',
    know: [
      'Langsames Atmen mit etwa <b>6 Atemzügen pro Minute</b> erhöht die Herzratenvariabilität (HRV) – ein Messwert dafür, wie aktiv dein Vagusnerv ist. Eine große Übersichtsarbeit mit über 200 Studien bestätigt das: während der Übung, direkt danach und nach mehreren Wochen Training (Laborde u. a., 2022).',
      'Wird die Ausatmung länger als die Einatmung, verbringt dein Herz mehr Zeit in der „Brems-Phase“.',
      'Wichtig: Nicht pressen und nicht tief „pumpen“. Sanft und leise atmen. Wird dir schwindelig, atme einfach wieder normal.'
    ],
    task: 'Bei jeder roten Ampel, Warteschlange oder Ladezeit: drei lange Ausatmungen.',
    build: min => [...ARRIVE_SIT, ...SIGHS(2), PH('Gleichmäßig atmen'),
      S('Wir finden jetzt einen ruhigen Rhythmus. Erst gleichmäßig: vier Sekunden ein, vier Sekunden aus. Folge dem Kreis oder dem Klang.'),
      BR({ phases: [['in', 4], ['out', 4]] }, { cycles: 6, cues: 2 }), PH('Lange Ausatmung'),
      S('Und jetzt verlängern wir die Ausatmung. Vier ein, sechs aus. Sanft, ohne Anstrengung.'),
      BR(PATTERNS.lang, { w: 1, cues: 3 }), PH('Nachspüren'),
      S('Lass den Atem jetzt los. Beobachte, welchen Rhythmus er von allein findet.'), F(0.4),
      S('Spüre, wie sich dein Körper jetzt anfühlt. Vielleicht wärmer, schwerer, ruhiger. Oder auch nicht. Alles ist in Ordnung.'), F(0.3), ...CLOSE] },

  { w: 3, title: 'Den Körper spüren', min: 12, mini: 'fuesse',
    goal: 'Den ersten Bodyscan kennenlernen.',
    know: [
      'Beim Bodyscan wanderst du mit der Aufmerksamkeit durch den Körper. Das trainiert die <b>Interozeption</b> – das Gespür dafür, was in dir vorgeht. Wer Anspannung früh bemerkt, kann früher gegensteuern.',
      'In einer Studie stieg während eines Bodyscans die <b>respiratorische Sinusarrhythmie</b> – ein Zeichen für Vagus-Aktivität – stärker als bei progressiver Muskelentspannung oder beim Hören eines Hörbuchs (Ditto u. a., 2006).',
      'Ehrlich gesagt: Der Bodyscan allein ist in Studien nur mäßig wirksam (Gan u. a., 2022). Deshalb kombiniert dieser Kurs ihn mit der Atmung, die gut belegt ist.'
    ],
    task: 'Einmal am Tag bei einer Routine (Duschen, Zähneputzen, Kaffee) eine Minute nur spüren.',
    build: min => [...ARRIVE_ANY, ...SIGHS(2), ...SLOW_MIN, ...scanSteps(min < 10 ? SCAN_SHORT : SCAN_MED, { remindEvery: min < 10 ? 0 : 5 }), ...CLOSE] },

  { w: 4, title: 'Atem und Körper', min: 15, mini: 'atemraum',
    goal: 'Ruhige Atmung und Körperwahrnehmung verbinden.',
    know: [
      'Jeder Mensch hat eine <b>Resonanzfrequenz</b> von meist 5 bis 7 Atemzügen pro Minute. In diesem Tempo schwingen Atem, Herzschlag und Blutdruckregulation zusammen – die HRV wird besonders groß (Lehrer & Gevirtz, 2014).',
      'Diese Woche atmest du erst im Resonanztempo und lädst den Körper dann ein, mit jeder Ausatmung loszulassen.',
      'Der <b>Atemraum</b> ist eine 3-Minuten-Übung aus dem MBCT-Programm. Ideal mitten im Alltag.'
    ],
    task: 'Zweimal am Tag den Atemraum (3 Minuten) – z. B. mittags und nach der Arbeit.',
    build: min => [...ARRIVE_ANY, ...SIGHS(2), PH('Resonanzatmung'),
      S('Wir atmen jetzt im Resonanztempo. Fünf Sekunden ein, fünf Sekunden aus. Weich und leise.'),
      BR(PATTERNS.resonanz, { w: 0.8, cues: 3 }), S('Lass den Atem wieder frei.'), P(3),
      ...scanSteps(SCAN_SHORT, { remindEvery: 0 }),
      PH('Atmen durch den ganzen Körper'), S('Stell dir jetzt vor, bei jeder Einatmung kommt Weite in den Körper. Und bei jeder Ausatmung fließt Anspannung ab, nach unten, in den Boden.'), F(1), ...CLOSE] },

  { w: 5, title: 'Tiefer Bodyscan', min: 20, mini: 'schultern',
    goal: 'Den langen, ausführlichen Bodyscan üben.',
    know: [
      'Der lange Bodyscan ist das Herzstück von MBSR, dem 8-Wochen-Programm von Jon Kabat-Zinn. Achtsamkeitsprogramme wie MBSR verbessern laut einer großen Übersichtsarbeit Angst, Depressivität und Schmerz in moderatem Ausmaß (Goyal u. a., 2014).',
      'Am besten liegend und nicht direkt nach dem Essen. Einschlafen ist erlaubt – wenn es oft passiert, übe lieber sitzend oder morgens.',
      'Es geht nicht darum, Entspannung zu „machen“. Sie entsteht, wenn du aufhörst, gegen das zu kämpfen, was da ist.'
    ],
    task: 'Einmal abends im Bett die Übung „Einschlafen“ aus dem Bereich Frei.',
    build: min => [...ARRIVE_LIE, ...SIGHS(2), ...SLOW_MIN, ...scanSteps(min < 15 ? SCAN_MED : SCAN_LONG, { remindEvery: 6 }), ...CLOSE] },

  { w: 6, title: 'Gedanken kommen und gehen', min: 15, mini: 'benennen',
    goal: 'Gedanken bemerken, ohne ihnen hinterherzulaufen.',
    know: [
      'Menschen sind fast die Hälfte der wachen Zeit mit den Gedanken woanders – und sind dabei im Schnitt weniger glücklich (Killingsworth & Gilbert, 2010).',
      'Abschweifen ist kein Fehler. Jedes Bemerken und Zurückkommen ist eine Wiederholung im Training – wie eine Bizepscurl für die Aufmerksamkeit.',
      'Ein kurzes Wort für den Gedanken („Planen“, „Sorgen“) schafft Abstand. Studien zum „Affect Labeling“ zeigen, dass Benennen die Reaktion des Angstzentrums dämpfen kann.'
    ],
    task: 'Einmal am Tag eine Sache ohne Handy und ohne Nebenbei tun – nur das.',
    build: min => [...ARRIVE_SIT, ...SIGHS(2), ...SLOW_MIN, PH('Atem als Anker'),
      S('Komm mit der Aufmerksamkeit zum Atem. Dort, wo du ihn am deutlichsten spürst.'), F(0.8),
      PH('Gedanken benennen'),
      S('Früher oder später wird ein Gedanke auftauchen. Wenn du ihn bemerkst, gib ihm ein kurzes Wort. Planen. Erinnern. Sorgen. Bewerten. Und dann kehre zum Atem zurück.'), F(1.2),
      S('Stell dir vor, du sitzt am Ufer eines Flusses. Die Gedanken sind Blätter, die vorbeitreiben. Du musst keins festhalten und keins wegschieben.'), F(1.2),
      remind(0), F(1), PH('Offenes Gewahrsein'),
      S('Lass jetzt auch den Atem als Anker los. Sei einfach offen für alles, was kommt: Geräusche, Empfindungen, Gedanken. Kommen und gehen lassen.'), F(1.3), ...CLOSE] },

  { w: 7, title: 'Freundlich mit dir', min: 15, mini: 'herz',
    goal: 'Dem eigenen Körper mit Wärme statt Druck begegnen.',
    know: [
      'Viele kennen beim Meditieren den inneren Kritiker: „Ich mache das falsch.“ Selbstkritik ist für den Körper Stress.',
      'In einem Experiment senkte eine kurze Selbstmitgefühls-Übung Herzrate und Hautleitwert und erhöhte die HRV – also mehr Ruhe-Nervensystem (Kirschner u. a., 2019).',
      'Die Hand auf der Brust ist eine einfache „beruhigende Berührung“. Sie wirkt wie eine Erinnerung an den Körper: Du bist da.'
    ],
    task: 'In einem Stressmoment: Hand auf die Brust, eine lange Ausatmung, ein freundlicher Satz an dich.',
    build: min => [...ARRIVE_ANY, ...SIGHS(2), PH('Hand aufs Herz'),
      S('Leg eine Hand auf die Brust, auf die Höhe deines Herzens. Spür die Wärme und das leichte Gewicht deiner Hand.'),
      S('Atme langsam unter dieser Hand. Vier ein, sechs aus.'), BR(PATTERNS.lang, { w: 0.6, cues: 2 }),
      PH('Freundlicher Blick'), S('Lass den Atem wieder frei. Die Hand darf liegen bleiben oder zurück sinken.'),
      S('Wandere jetzt mit freundlicher Aufmerksamkeit durch den Körper. Wo spürst du Anspannung? Vielleicht in den Schultern, im Bauch, im Kiefer.'), F(1),
      S('Atme sanft zu dieser Stelle. So, wie du eine gute Freundin oder einen guten Freund berühren würdest, der müde ist.'), F(1),
      S('Sag dir innerlich ein paar Sätze, die gut tun. Zum Beispiel: Ich darf zur Ruhe kommen. Ich darf freundlich mit mir sein. Ich tue, was ich kann.'), F(1),
      S('Nimm wahr, was diese Worte im Körper auslösen. Vielleicht Wärme, vielleicht Widerstand. Beides ist in Ordnung.'), F(1), ...CLOSE] },

  { w: 8, title: 'Deine eigene Praxis', min: 20, mini: 'atemraum',
    goal: 'Alles verbinden – und eine Routine für danach finden.',
    know: [
      'Schon <b>13 Minuten täglich</b> wirken: In einer Studie mit Meditations-Neulingen verbesserten sich nach 8 Wochen Stimmung, Angst bei Stress, Aufmerksamkeit und Gedächtnis – nach 4 Wochen noch nicht (Basso u. a., 2019). Dranbleiben zahlt sich also aus.',
      'Was du jetzt kannst: den Seufzer als Notbremse, die lange Ausatmung, Resonanzatmung, den Bodyscan, Gedanken benennen und Selbstmitgefühl.',
      'Für danach: Wähle eine feste Zeit, 10–20 Minuten, und wechsle frei zwischen den Übungen im Bereich <b>Frei</b>. Die Alltagsübungen sind deine Werkzeuge für unterwegs.'
    ],
    task: 'Schreib dir auf: Wann und wo meditiere ich ab nächster Woche? Mach daraus eine Erinnerung im Handy.',
    build: min => [...ARRIVE_SIT, ...SIGHS(3), PH('Resonanzatmung'),
      S('Wir beginnen mit dem ruhigen Atem. Fünf ein, fünf aus.'), BR(PATTERNS.resonanz, { w: 0.6, cues: 2 }),
      S('Lass den Atem los.'), P(3), ...scanSteps(SCAN_SHORT, { remindEvery: 0 }),
      PH('Stille'), S('Ruhe jetzt in offener Stille. Wenn du abschweifst, kehre zum Atem oder zum Körper zurück. Die Glocke erinnert dich.'), F(1), BELL(), F(1),
      S('Nimm dir zum Schluss eine kleine Absicht für den Tag mit. Ein Wort oder ein Satz.'), F(0.3), ...CLOSE] }
];

/* ---------- Wissen: Studienlage ---------- */
const SCIENCE = `
<h3>Was die Forschung sagt</h3>
<p><b>Langsames Atmen</b> ist der am besten belegte Weg, das Ruhe-Nervensystem (Parasympathikus, Vagusnerv) direkt zu aktivieren. Eine Meta-Analyse über 223 Studien fand höhere vagal vermittelte Herzratenvariabilität während der Übung, direkt danach und nach mehrwöchigem Training. Das wirksamste Tempo liegt bei etwa 6 Atemzügen pro Minute.</p>
<p><b>Atemübungen gegen Stress:</b> Eine Meta-Analyse randomisierter Studien fand einen kleinen bis mittleren Effekt auf erlebten Stress sowie auf Angst und Depressivität – mit dem Hinweis, dass die Studien noch klein sind.</p>
<p><b>Zyklisches Seufzen</b> (doppelt einatmen, lang aus) hob in einer Stanford-Studie mit täglich 5 Minuten über einen Monat die Stimmung stärker als Achtsamkeitsmeditation und senkte die Atemfrequenz in Ruhe.</p>
<p><b>Bodyscan:</b> Während der Übung steigt die Vagus-Aktivität (RSA) stärker als bei anderen entspannenden Tätigkeiten. Als alleinige Methode sind die Effekte auf Gesundheit in Studien aber klein. Darum verbindet Ruhepol den Bodyscan mit Atemübungen.</p>
<p><b>Achtsamkeitsprogramme</b> wie MBSR (8 Wochen) verbessern Angst, Depressivität und Schmerz moderat. Schon 13 Minuten täglich zeigten bei Neulingen nach 8 Wochen (nicht nach 4) Wirkung. Darum dauert der Kurs 8 Wochen.</p>
<h3>Atmen mit Halten (Takt-Atmung)</h3>
<p>Entscheidend ist vor allem das <b>Tempo</b>: Zwischen etwa 4,5 und 6,5 Atemzügen pro Minute wird der Vagusnerv am stärksten angesprochen. In einem direkten Vergleich (2025) steigerte Atmen mit 6 Atemzügen pro Minute die Herzratenvariabilität stärker als Box-Atmung oder 4-7-8 – die beiden waren außerdem schwerer durchzuhalten. Kurzes Halten schadet nicht, bringt aber nach heutigem Stand keinen eigenen Zusatznutzen. Eine <b>längere Ausatmung</b> wird in Studien als entspannender erlebt.</p>
<p>Darum empfiehlt Ruhepol den <b>Ruhe-Takt 4 · 2 · 6</b>: 5 Atemzüge pro Minute, eine kurze Pause und eine lange Ausatmung. Beim eigenen Takt zeigt dir die App, ob du im empfohlenen Bereich liegst. Lange Atempausen bitte nicht erzwingen – bei Panikneigung, Herz- oder Lungenerkrankungen und in der Schwangerschaft das Halten weglassen.</p>
<h3>Ist der Kurs wissenschaftlich sinnvoll?</h3>
<p>Der Kurs als Ganzes wurde nicht selbst in einer Studie getestet – er ist aus Bausteinen zusammengesetzt, die einzeln gut untersucht sind:</p>
<p><b>Aufbau wie MBSR:</b> 8 Wochen, vom Atem über den Körper zu Gedanken und Gefühlen. MBSR senkt bei gesunden Menschen Stress, Angst und Niedergeschlagenheit in moderatem Ausmaß.</p>
<p><b>Tägliches Atemtraining:</b> Regelmäßiges langsames Atmen im Resonanzbereich (wie beim HRV-Biofeedback) senkte in einer Meta-Analyse Stress und Angst deutlich. Deshalb enthält seit diesem Update jede Kurswoche täglich langsames Atmen.</p>
<p><b>Dranbleiben zählt:</b> Wer mehr zu Hause übt, profitiert mehr von Achtsamkeitsprogrammen. Kurze tägliche Einheiten (13 Minuten) wirkten bei Neulingen nach 8 Wochen. Darum: jeden Tag eine Hauptübung, 5 Tage pro Woche zum Weiterkommen.</p>
<p><b>Ehrliche Grenze:</b> Achtsamkeits-Apps wirken in Studien im Schnitt klein bis mittel. Sie ersetzen keine Therapie, sind aber ein guter, gut belegter Einstieg.</p>
<h3>So ist der Kurs aufgebaut</h3>
<p>Woche 1–2: Atem bemerken und die Ausatmung verlängern (schnellster Hebel). Woche 3–5: Körperwahrnehmung bis zum langen Bodyscan. Woche 6–7: Umgang mit Gedanken und Selbstmitgefühl. Woche 8: eigene Routine. Die nächste Woche öffnet sich nach 5 Übungstagen.</p>
<h3>Sicherheit</h3>
<p>Wird dir bei Atemübungen schwindelig oder kribbelt es stark in Händen oder Lippen, atme wieder normal. Nicht beim Autofahren üben. Bei manchen Menschen können beim Meditieren unangenehme Gefühle oder Erinnerungen hochkommen – öffne dann die Augen, spür deine Füße und brich ab, wenn nötig. Die App ersetzt keine Therapie; bei Panikattacken, Trauma oder Depression ist ärztliche oder psychotherapeutische Begleitung sinnvoll.</p>
<h3>Quellen</h3>
<ul class="refs">
<li>Laborde S. u. a. (2022). Effects of voluntary slow breathing on heart rate and heart rate variability: A systematic review and meta-analysis. <i>Neurosci Biobehav Rev</i> 138:104711.</li>
<li>Fincham G. W. u. a. (2023). Effect of breathwork on stress and mental health: A meta-analysis of randomised-controlled trials. <i>Sci Rep</i> 13:432.</li>
<li>Balban M. Y. u. a. (2023). Brief structured respiration practices enhance mood and reduce physiological arousal. <i>Cell Rep Med</i> 4:100895.</li>
<li>Marchant J. u. a. (2025). Square, 4-7-8 und 6-Atemzüge-pro-Minute im Vergleich: Wirkung auf die Herzratenvariabilität. <i>Appl Psychophysiol Biofeedback</i> 50(2):261–276.</li>
<li>Van Diest I. u. a. (2014). Inhalation/exhalation ratio modulates the effect of slow breathing on heart rate variability and relaxation. <i>Appl Psychophysiol Biofeedback</i> 39:171–180.</li>
<li>Goessl V. C., Curtiss J. E. & Hofmann S. G. (2017). The effect of heart rate variability biofeedback training on stress and anxiety: a meta-analysis. <i>Psychol Med</i> 47(15):2578–2586.</li>
<li>Khoury B. u. a. (2015). Mindfulness-based stress reduction for healthy individuals: A meta-analysis. <i>J Psychosom Res</i> 78(6):519–528.</li>
<li>Parsons C. E. u. a. (2017). Home practice in MBCT and MBSR: A systematic review and meta-analysis. <i>Behav Res Ther</i> 95:29–41.</li>
<li>Lehrer P. & Gevirtz R. (2014). Heart rate variability biofeedback: how and why does it work? <i>Front Psychol</i> 5:756.</li>
<li>Ditto B., Eclache M. & Goldman N. (2006). Short-term autonomic and cardiovascular effects of mindfulness body scan meditation. <i>Ann Behav Med</i> 32(3):227–234.</li>
<li>Gan R. u. a. (2022). The effects of body scan meditation: A systematic review and meta-analysis. <i>Appl Psychol Health Well-Being</i>.</li>
<li>Goyal M. u. a. (2014). Meditation programs for psychological stress and well-being. <i>JAMA Intern Med</i> 174(3):357–368.</li>
<li>Basso J. C. u. a. (2019). Brief, daily meditation enhances attention, memory, mood, and emotional regulation in non-experienced meditators. <i>Behav Brain Res</i> 356:208–220.</li>
<li>Killingsworth M. A. & Gilbert D. T. (2010). A wandering mind is an unhappy mind. <i>Science</i> 330:932.</li>
<li>Kirschner H. u. a. (2019). Soothing your heart and feeling connected: A new experimental paradigm to study the benefits of self-compassion. <i>Clin Psychol Sci</i> 7(3):545–565.</li>
</ul>`;
