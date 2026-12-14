import type { MissionContent } from './types';

export const robotEnergyV22: MissionContent = {
  id: 'robot-energy-v22',
  title: 'Robot Power Up',
  subtitle: 'Mission 2 — Variables and energy',
  subtitleMl: 'മിഷൻ 2 — വേരിയബിളുകളും ഊർജ്ജവും',
  narrative:
    'A friendly delivery robot needs energy to cross the factory floor. Help it check its battery, boost its power, and calculate how much energy is left.',
  challenges: [
    {
      id: 'display',
      type: 'run',
      title: 'Check the Battery',
      story: 'The robot displays its battery level on a small screen.',
      instructions: 'Run the program to see the battery report.',
      starterCode: `battery = 87
print("Battery level:", battery, "%")
print("Status: READY")`,
      expectedOutput: `Battery level: 87 %
Status: READY`,
      hints: ['Just press Run.'],
    },
    {
      id: 'boost',
      type: 'modify',
      title: 'Boost the Power',
      story: 'The robot found a power crystal but its boost code is broken.',
      instructions:
        'The variable `power` should become 100 after the boost. Fix the last line so it prints exactly: Power: 100',
      starterCode: `power = 40

# A power crystal doubles the energy... twice!
power = power * 2
power = power + 10   # hmm, this gives 90. Fix it.

print("Power:", power)`,
      expectedOutput: 'Power: 100',
      hints: [
        '40 doubled is 80. You need 100.',
        'Change the +10 line so power becomes 100.',
      ],
    },
    {
      id: 'add-energy',
      type: 'run',
      title: 'Add Energy Cells',
      story: 'Two energy cells roll in. The robot must add them to its battery.',
      instructions: 'Run the program to watch the robot collect energy.',
      starterCode: `battery = 50
cell1 = 20
cell2 = 30

battery = battery + cell1 + cell2
print("Battery now:", battery)`,
      expectedOutput: 'Battery now: 100',
      hints: ['Just press Run.'],
    },
    {
      id: 'remaining',
      type: 'create',
      title: 'Energy Remaining',
      story: 'Before the long trip, the robot must report how much energy remains after using some.',
      instructions:
        'Create variables `start` (80) and `used` (35), calculate `remaining`, and print exactly: Remaining energy: 45',
      starterCode: `# Create your variables and the calculation here.

`,
      expectedOutput: 'Remaining energy: 45',
      hints: [
        'remaining = start - used',
        'print("Remaining energy:", remaining)',
      ],
    },
    {
      id: 'door-power',
      type: 'mission',
      title: 'Open the Heavy Door',
      story: 'A heavy factory door needs exactly 100 power to open.',
      instructions:
        'Complete the mission: set `base` to 60, `bonus` to 50, compute `power = base + bonus`, and print exactly: Door power: 110 — OPEN!',
      starterCode: `# Mission: reach the door with the right power report.

base = 60
bonus = 50

# TODO: compute power and print the report
`,
      expectedOutput: 'Door power: 110 — OPEN!',
      hints: [
        'power = base + bonus',
        'print("Door power:", power, "— OPEN!")',
      ],
    },
  ],
};
