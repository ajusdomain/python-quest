import type { MissionContent } from './types';

export const robotFactoryV22: MissionContent = {
  id: 'robot-factory-v22',
  title: 'The Robot Factory',
  subtitle: 'Mission 3 — Loops and repetition',
  subtitleMl: 'മിഷൻ 3 — ലൂപ്പുകളും ആവർത്തനവും',
  narrative:
    'Inside the robot factory, assembly lines never stop. Teach Python to repeat work for you using loops — the robot way!',
  challenges: [
    {
      id: 'repeat',
      type: 'run',
      title: 'Assembly Line Start',
      story: 'The assembly line prints its startup banner.',
      instructions: 'Run the program to start the line.',
      starterCode: `print("FACTORY ONLINE")
print("Assembly line ready.")`,
      expectedOutput: `FACTORY ONLINE
Assembly line ready.`,
      hints: ['Just press Run.'],
    },
    {
      id: 'five-robots',
      type: 'modify',
      title: 'Build Five Robots',
      story: 'The factory must print one line per robot built.',
      instructions:
        'The loop below should print "Robot 1 built" through "Robot 5 built". Fix the range so it builds exactly 5 robots.',
      starterCode: `# The factory foreman forgot the right number.
for i in range(3):
    print("Robot", i + 1, "built")`,
      expectedOutput: `Robot 1 built
Robot 2 built
Robot 3 built
Robot 4 built
Robot 5 built`,
      hints: [
        'range(3) only makes 3 robots.',
        'Change it to range(5).',
      ],
    },
    {
      id: 'complete-loop',
      type: 'complete',
      title: 'Complete the Loop',
      story: 'A conveyor belt moves 4 boxes. The loop body is missing!',
      instructions:
        'Complete the for loop so it prints "Box 1 moving" through "Box 4 moving". Fill in the blank lines.',
      starterCode: `# The conveyor belt needs its loop finished.
for i in range(1, 5):
    # TODO: print the box number moving`,
      expectedOutput: `Box 1 moving
Box 2 moving
Box 3 moving
Box 4 moving`,
      hints: [
        'Inside the loop, write: print("Box", i, "moving")',
        'Indent the print line so it sits inside the for loop.',
      ],
    },
    {
      id: 'write-loop',
      type: 'create',
      title: 'Write Your Own Loop',
      story: 'Quality control checks 6 widgets.',
      instructions:
        'Write a for loop that prints "Widget 1 checked" through "Widget 6 checked" (one per line).',
      starterCode: `# Write a for loop here.

`,
      expectedOutput: `Widget 1 checked
Widget 2 checked
Widget 3 checked
Widget 4 checked
Widget 5 checked
Widget 6 checked`,
      hints: [
        'for i in range(1, 7):',
        'Then print("Widget", i, "checked") inside the loop.',
      ],
    },
    {
      id: 'factory-mission',
      type: 'mission',
      title: 'Factory Shift Report',
      story: 'End of shift: report how many robots were built.',
      instructions:
        'Build the full report: a for loop over range(4) that prints "Robot X built", then print exactly: Shift complete: 4 robots',
      starterCode: `# Mission: full factory report.

# 1. Loop to build 4 robots (Robot 1..4 built)
# 2. Print the shift summary line
`,
      expectedOutput: `Robot 1 built
Robot 2 built
Robot 3 built
Robot 4 built
Shift complete: 4 robots`,
      hints: [
        'for i in range(1, 5): print("Robot", i, "built")',
        'Then print("Shift complete: 4 robots")',
      ],
    },
  ],
};
