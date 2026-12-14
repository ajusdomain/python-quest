import type { MissionContent } from './types';

export const robotMemoryV22: MissionContent = {
  id: 'robot-memory-v22',
  title: 'Robot Memory',
  subtitle: 'Mission 4 — Variables that remember',
  subtitleMl: 'മിഷൻ 4 — ഓർമ്മിക്കുന്ന വേരിയബിളുകൾ',
  narrative:
    'This robot has a memory core. Learn how variables store values, change them, and work together — like a real memory!',
  challenges: [
    {
      id: 'meet-variable',
      type: 'run',
      title: 'Meet the Variable',
      story: 'The robot stores its name in a variable called `name`.',
      instructions: 'Run the program to see the robot introduce itself.',
      starterCode: `name = "Bolt"
print("I am", name)
print("Nice to meet you!")`,
      expectedOutput: `I am Bolt
Nice to meet you!`,
      hints: ['Just press Run.'],
    },
    {
      id: 'change-name',
      type: 'modify',
      title: 'Change the Name',
      story: 'The robot wants a cooler name: "Sparks".',
      instructions:
        'Change the value of `name` so the program prints exactly: I am Sparks',
      starterCode: `name = "Bolt"
print("I am", name)   # should say Sparks`,
      expectedOutput: 'I am Sparks',
      hints: [
        'Change the text inside the quotes on the name = line.',
        'name = "Sparks"',
      ],
    },
    {
      id: 'two-variables',
      type: 'run',
      title: 'Two Variables',
      story: 'The robot tracks both its name and its age.',
      instructions: 'Run the program to see both variables in action.',
      starterCode: `name = "Gear"
age = 3
print(name, "is", age, "years old")`,
      expectedOutput: 'Gear is 3 years old',
      hints: ['Just press Run.'],
    },
    {
      id: 'power-boost',
      type: 'modify',
      title: 'Power Boost Memory',
      story: 'The robot remembers its power level and must increase it by 25.',
      instructions:
        'Fix the code so `power` increases by 25 (from 50 to 75) and prints exactly: Power is now: 75',
      starterCode: `power = 50

# Boost power by 25... but something is wrong.
power = power - 25
print("Power is now:", power)`,
      expectedOutput: 'Power is now: 75',
      hints: [
        'It should ADD 25, not subtract.',
        'power = power + 25',
      ],
    },
    {
      id: 'memory-mission',
      type: 'mission',
      title: 'Memory Core Test',
      story: 'Final test: store a word and a number, then report both.',
      instructions:
        'Create `word = "Python"` and `number = 42`, then print exactly two lines: Word: Python  and  Number: 42',
      starterCode: `# Mission: prove your memory works.

# TODO: create the variables and print both lines
`,
      expectedOutput: `Word: Python
Number: 42`,
      hints: [
        'word = "Python" and number = 42',
        'print("Word:", word) then print("Number:", number)',
      ],
    },
  ],
};
