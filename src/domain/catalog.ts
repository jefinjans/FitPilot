import type { Exercise } from './model.ts';

type Details = [id: string, name: string, muscles: string, gear: string[], movement: string,
  setup: string, action: string, safety: string, level?: Exercise['level'], timed?: boolean];

function group(category: string, rows: Details[]): Exercise[] {
  return rows.map(([id, name, muscles, gear, movement, setup, action, safety, level = 'Beginner', timed]) => ({
    id, name, category, muscles, gear, movement, description: `${category} exercise targeting ${muscles.toLowerCase()}.`,
    steps: [setup, action], safety, level, timed,
  }));
}

export const catalog: Exercise[] = [
  ...group('Chest', [
    ['wall-push-up', 'Wall push-up', 'Chest, triceps', [], 'horizontal push', 'Place hands at chest height on a wall and step back.', 'Bend your elbows to approach the wall. Press away in a straight line.', 'Use a stable wall and shorten the range if needed.'],
    ['push-up', 'Push-up', 'Chest, triceps', [], 'horizontal push', 'Start in a high plank with hands under or slightly wider than shoulders.', 'Lower with control, then press back to a straight plank.', 'Keep the torso braced. Try the wall version if form slips.', 'Intermediate'],
    ['floor-press', 'Dumbbell floor press', 'Chest, triceps', ['Dumbbells'], 'horizontal push', 'Lie with knees bent, holding a dumbbell above each elbow.', 'Press upward, then lower until the upper arms gently touch the floor.', 'Set the weights down with control.'],
    ['bench-press', 'Dumbbell bench press', 'Chest, triceps', ['Dumbbells', 'Bench'], 'horizontal push', 'Lie on a stable bench with both feet supported.', 'Press the dumbbells above your chest and lower them slowly.', 'Use a load you can control from setup through the final rep.', 'Intermediate'],
    ['barbell-bench', 'Barbell bench press', 'Chest, triceps', ['Barbell', 'Bench'], 'horizontal push', 'Lie on a bench with feet planted. Set the rack and safeties.', 'Lower to the chest with control and press up.', 'Use rack safeties or a spotter and start with a manageable load.', 'Advanced'],
  ]),
  ...group('Back', [
    ['prone-w', 'Prone W raise', 'Upper back, rear shoulders', [], 'horizontal pull', 'Lie face down with elbows bent in a W shape.', 'Gently lift your hands and elbows, pause, then lower.', 'Keep your neck relaxed and use a small range.'],
    ['dumbbell-row', 'Single-arm dumbbell row', 'Lats, upper back', ['Dumbbells'], 'horizontal pull', 'Hinge with a staggered stance and support your free hand on your thigh.', 'Draw one elbow toward your hip, then lower the weight. Repeat on both sides.', 'Keep your torso steady and avoid twisting.'],
    ['band-row', 'Seated band row', 'Lats, upper back', ['Resistance band'], 'horizontal pull', 'Sit tall with the band around the soles of both feet.', 'Pull elbows back and release tension slowly.', 'Check the band for damage and make sure it cannot slip.'],
    ['cable-row', 'Seated cable row', 'Lats, upper back', ['Cable machine'], 'horizontal pull', 'Sit with feet supported and grasp the handle.', 'Pull the handle toward your lower ribs and release slowly.', 'Avoid jerking the cable or leaning far backward.'],
    ['pull-up', 'Pull-up', 'Lats, biceps', ['Pull-up bar'], 'vertical pull', 'Grip a securely installed bar just wider than your shoulders.', 'Pull your elbows down until your chin approaches the bar, then lower.', 'Avoid swinging and check the bar before loading it.', 'Advanced'],
    ['cable-pulldown', 'Cable lat pulldown', 'Lats, biceps', ['Cable machine'], 'vertical pull', 'Set the thigh pad and grasp a suitable handle overhead.', 'Pull toward the upper chest and return slowly.', 'Keep the path in front of your head.', 'Intermediate'],
  ]),
  ...group('Shoulders', [
    ['scapular-push', 'Wall scapular push-up', 'Shoulder blade stabilizers', [], 'shoulder control', 'Place both hands on the wall with elbows straight.', 'Let your shoulder blades move together slightly, then push the wall away.', 'Use a small, comfortable motion.'],
    ['overhead-press', 'Dumbbell overhead press', 'Shoulders, triceps', ['Dumbbells'], 'vertical push', 'Hold dumbbells at shoulder height with feet steady.', 'Brace and press upward, then lower under control.', 'Use a comfortable range and avoid leaning back.', 'Intermediate'],
    ['lateral-raise', 'Dumbbell lateral raise', 'Side shoulders', ['Dumbbells'], 'shoulder control', 'Stand with light weights and softly bent elbows.', 'Raise your arms out to the sides and lower slowly.', 'Stop around shoulder height or sooner if uncomfortable.'],
    ['band-pull-apart', 'Band pull-apart', 'Rear shoulders, upper back', ['Resistance band'], 'shoulder control', 'Hold a light band in front at chest height.', 'Draw hands apart while keeping ribs steady. Return slowly.', 'Inspect the band and keep it away from your face.'],
  ]),
  ...group('Arms', [
    ['dumbbell-curl', 'Dumbbell curl', 'Biceps', ['Dumbbells'], 'elbow flexion', 'Stand with dumbbells at your sides and elbows close to your ribs.', 'Curl upward, then lower without swinging.', 'Use both arms with a controlled pace.'],
    ['band-curl', 'Band curl', 'Biceps', ['Resistance band'], 'elbow flexion', 'Stand securely on the middle of a band.', 'Curl the ends toward your shoulders and lower slowly.', 'Check the band and secure it under both feet.'],
    ['close-wall-push', 'Close-grip wall push-up', 'Triceps, chest', [], 'elbow extension', 'Place hands just inside shoulder width on the wall.', 'Bend your elbows toward your ribs and press back.', 'Use a smaller lean if your wrists feel uncomfortable.'],
    ['cable-pressdown', 'Cable pressdown', 'Triceps', ['Cable machine'], 'elbow extension', 'Set the cable high and hold a short bar or rope.', 'Straighten elbows beside your ribs and return slowly.', 'Keep your shoulders relaxed and your stance steady.'],
  ]),
  ...group('Legs', [
    ['squat', 'Bodyweight squat', 'Quads, glutes', [], 'knee dominant', 'Stand with feet about shoulder width.', 'Sit down between your hips and stand again with control.', 'Use a depth you can control and keep feet grounded.'],
    ['goblet-squat', 'Goblet squat', 'Quads, glutes', ['Dumbbells'], 'knee dominant', 'Hold one dumbbell close to your chest.', 'Squat to a comfortable depth and press through the full foot.', 'Start light and keep the weight supported.'],
    ['split-squat', 'Split squat', 'Quads, glutes', [], 'knee dominant', 'Stand with one foot forward in a stable split stance.', 'Bend both knees and stand again. Repeat on the other side.', 'Use a wall for balance if needed.', 'Intermediate'],
    ['bridge', 'Glute bridge', 'Glutes, hamstrings', [], 'hip dominant', 'Lie on your back with knees bent and feet flat.', 'Raise your hips until shoulders, hips, and knees line up. Lower slowly.', 'Avoid arching the lower back at the top.'],
    ['dumbbell-rdl', 'Dumbbell Romanian deadlift', 'Hamstrings, glutes', ['Dumbbells'], 'hip dominant', 'Stand with weights in front and a slight bend in your knees.', 'Send hips back as the weights track close to your legs, then stand.', 'Use a comfortable hinge and start light.', 'Intermediate'],
    ['barbell-deadlift', 'Barbell deadlift', 'Glutes, hamstrings, back', ['Barbell'], 'hip dominant', 'Set the bar over midfoot, hinge and grasp it with a braced torso.', 'Stand while keeping the bar close. Return it to the floor with control.', 'Use a load you can control and learn the movement with appropriate coaching.', 'Advanced'],
    ['calf-raise', 'Standing calf raise', 'Calves', [], 'ankle extension', 'Stand tall with a wall nearby for balance.', 'Rise onto the balls of your feet and lower slowly.', 'Keep both ankles tracking steadily.'],
  ]),
  ...group('Core', [
    ['dead-bug', 'Dead bug', 'Abdominals', [], 'core stability', 'Lie on your back with hands up and knees above hips.', 'Extend opposite limbs slowly, return, and switch sides.', 'Shorten the reach if your lower back arches.'],
    ['plank', 'Forearm plank', 'Abdominals, shoulders', [], 'core stability', 'Place forearms under shoulders and extend your legs.', 'Hold a comfortable straight line while breathing steadily.', 'Use knees for support when needed.', 'Beginner', true],
    ['bird-dog', 'Bird dog', 'Abdominals, glutes, back', [], 'core stability', 'Start on hands and knees with a steady torso.', 'Reach opposite limbs, pause gently, then switch sides.', 'Keep your hips facing the floor.'],
  ]),
  ...group('Full body', [
    ['bear-crawl', 'Bear crawl', 'Core, shoulders, legs', [], 'full body', 'From hands and knees, lift knees slightly.', 'Move opposite hand and foot with small controlled steps.', 'Keep your wrists comfortable and use short intervals.', 'Intermediate', true],
    ['squat-reach', 'Squat to overhead reach', 'Quads, glutes, shoulders', [], 'full body', 'Stand with feet a comfortable width apart.', 'Squat gently, stand, and reach overhead within a comfortable range.', 'Keep the reach easy and move at a controlled pace.'],
    ['farmer-march', 'Dumbbell farmer march', 'Grip, core, legs', ['Dumbbells'], 'full body', 'Hold a light dumbbell at each side and stand tall.', 'March in place with short, steady steps.', 'Use a clear space and lower the weights with control.', 'Beginner', true],
  ]),
  ...group('Cardio', [
    ['march', 'March in place', 'Legs, cardiovascular endurance', [], 'cardio', 'Stand in a clear space with room to swing your arms.', 'Alternate lifting your knees at a steady pace.', 'Use a pace that allows you to speak comfortably.', 'Beginner', true],
    ['brisk-walk', 'Brisk walk', 'Legs, cardiovascular endurance', [], 'cardio', 'Choose a level route and start at an easy pace.', 'Build to a purposeful walking pace and finish with a slower walk.', 'Use a clear route and a comfortable pace.', 'Beginner', true],
    ['treadmill-walk', 'Treadmill walk', 'Legs, cardiovascular endurance', ['Treadmill'], 'cardio', 'Attach the safety clip and start at a low speed.', 'Walk at a steady pace while facing forward.', 'Learn the controls and stop the belt before stepping off.', 'Beginner', true],
  ]),
  ...group('Mobility', [
    ['cat-cow', 'Cat–cow', 'Spine, trunk', [], 'spine mobility', 'Start on hands and knees.', 'Slowly alternate a gentle round and arch, staying in a comfortable range.', 'Keep the motion smooth and avoid forcing range.', 'Beginner', true],
    ['thoracic-rotation', 'Open-book rotation', 'Upper back, chest', [], 'spine mobility', 'Lie on one side with bent knees stacked and arms forward.', 'Rotate the top arm open, return slowly, and switch sides.', 'Stop the reach before discomfort.', 'Beginner', true],
    ['hip-switch', 'Seated hip switch', 'Hips, glutes', [], 'hip mobility', 'Sit with knees bent and feet apart, hands behind you if needed.', 'Let both knees rotate toward one side, then switch slowly.', 'Use support and keep the range comfortable.', 'Beginner', true],
    ['ankle-rock', 'Standing ankle rock', 'Calves, ankles', [], 'ankle mobility', 'Face a wall with one foot slightly forward.', 'Guide the front knee toward the wall while keeping the heel down. Switch sides.', 'Use a pain-free range and support as needed.', 'Beginner', true],
  ]),
];

export const categories = [...new Set(catalog.map((exercise) => exercise.category))];

export function exerciseById(id: string) {
  return catalog.find((exercise) => exercise.id === id);
}
