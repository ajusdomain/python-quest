import type { MissionContent } from './types';

export const escapeV21: MissionContent = {
  id: 'escape-v21',
  title: 'Escape the Lab!',
  subtitle: 'Mission 1 — Your first Python program',
  subtitleMl: 'മിഷൻ 1 — നിങ്ങളുടെ ആദ്യ Python പ്രോഗ്രാം',
  narrative:
    'You are locked inside a secret Python laboratory. Three systems stand between you and the exit door. Wake the robot, make it speak, then introduce yourself to the main computer!',
  challenges: [
    {
      id: 'wake',
      type: 'run',
      title: 'Wake the Robot',
      story: 'The robot has been asleep for years. Its power core is offline.',
      instructions:
        'Run the program. The robot should wake up and print a greeting. Press Run — no typing needed yet!',
      starterCode: `# The robot's wake-up sequence is already written.
# Your job is simple: press Run and watch it work!

print("System online.")
print("Good morning, Python explorer!")
print("WAKE UP, robot!")`,
      expectedOutput: `System online.
Good morning, Python explorer!
WAKE UP, robot!`,
      hints: ['Just press the Run button.'],
    },
    {
      id: 'speak',
      type: 'modify',
      title: 'Make the Robot Speak',
      story: 'The robot can only say "...". Its speech chip needs your help.',
      instructions:
        'The code below almost works, but the robot says the wrong thing. Change the text inside the quotes so it prints exactly: Hello, I am Python!',
      starterCode: `# The speech chip is installed but configured wrong.
# Fix the message so the robot introduces itself.

print("Hello, world!")   # <- this is not what we want`,
      expectedOutput: 'Hello, I am Python!',
      hints: [
        'Only change the words inside the quotation marks.',
        'Keep the print( ) and the quotes exactly as they are.',
      ],
    },
    {
      id: 'introduce',
      type: 'create',
      title: 'Introduce Yourself',
      story: 'The main computer demands to know who is escaping.',
      instructions:
        'Write your own print() command that outputs exactly: My name is Akhiljith and I am escaping!',
      starterCode: `# Write your first Python command below.
# Use print() with text inside quotes.

`,
      expectedOutput: 'My name is Akhiljith and I am escaping!',
      hints: [
        'The pattern is: print("your message here")',
        'Copy the exact sentence, including the exclamation mark.',
      ],
    },
  ],
};
