import type { MissionContent } from './types';

export const securityDoorV22: MissionContent = {
  id: 'security-door-v22',
  title: 'The Security Door',
  subtitle: 'Mission 5 — Conditions and decisions',
  subtitleMl: 'മിഷൻ 5 — if/else lines and decisions',
  narrative:
    'The lab exit is guarded by a security door that only opens for the right conditions. Learn if statements — Python\'s way of making decisions!',
  challenges: [
    {
      id: 'ready',
      type: 'run',
      title: 'Door Status Check',
      story: 'The door reports its current status.',
      instructions: 'Run the program to check the door.',
      starterCode: `door_open = False
print("Door open?", door_open)
print("Status: LOCKED")`,
      expectedOutput: `Door open? False
Status: LOCKED`,
      hints: ['Just press Run.'],
    },
    {
      id: 'low-battery',
      type: 'modify',
      title: 'Low Battery Warning',
      story: 'The door warns when battery drops below 20%.',
      instructions:
        'Fix the comparison so the warning prints exactly: WARNING: Low battery!',
      starterCode: `battery = 15

if battery > 20:
    print("Battery OK")
else:
    print("All good")   # <- wrong message`,
      expectedOutput: 'WARNING: Low battery!',
      hints: [
        'The else branch runs when battery is NOT above 20 — that is our case.',
        'Change the else message to "WARNING: Low battery!"',
      ],
    },
    {
      id: 'complete-condition',
      type: 'complete',
      title: 'Complete the Condition',
      story: 'The door opens only when `key == "gold"`.',
      instructions:
        'Complete the if statement so it prints "Door unlocked!" when key is "gold". The key variable is already set.',
      starterCode: `key = "gold"

# TODO: write the if statement
# It should print "Door unlocked!"`,
      expectedOutput: 'Door unlocked!',
      hints: [
        'if key == "gold":',
        'Indent print("Door unlocked!") under the if.',
      ],
    },
    {
      id: 'write-condition',
      type: 'create',
      title: 'Write the Condition',
      story: 'A second door needs a passcode check: passcode must equal 1234.',
      instructions:
        'Write an if statement: when `passcode == 1234` print "Access granted!" otherwise print "Access denied!". Test with passcode = 1234.',
      starterCode: `passcode = 1234

# TODO: write the if / else here
`,
      expectedOutput: 'Access granted!',
      hints: [
        'if passcode == 1234:',
        'else: for the denied case — but only "Access granted!" is checked.',
      ],
    },
    {
      id: 'security-mission',
      type: 'mission',
      title: 'Escape the Lab',
      story: 'THE FINAL MISSION: combine everything — a variable, a condition, and the escape message.',
      instructions:
        'Set `has_key = True`. Write an if statement: if has_key is True, print "You escaped the Python lab!" — that is your victory message!',
      starterCode: `# FINAL MISSION: escape the lab!
has_key = True

# TODO: if has_key is True, print the victory message
`,
      expectedOutput: 'You escaped the Python lab!',
      hints: [
        'if has_key == True:',
        'print("You escaped the Python lab!")',
      ],
    },
  ],
};
