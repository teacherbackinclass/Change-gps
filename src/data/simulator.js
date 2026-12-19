export const SCENARIOS = [
  {
    id: 'big-announcement',
    title: 'The big announcement',
    setup: {
      INDIVIDUAL: 'An all-hands email announces your team will move to a new system in six weeks. Details are thin. Colleagues are already speculating in chat.',
      PEOPLE_LEADER: 'You learn 30 minutes before an all-hands that your team moves to a new system in six weeks. Details are thin. Your team will look to you right after.',
    },
    choices: [
      { id: 'a', score: 4, targets: 'AWARENESS', pressure: false,
        label: { INDIVIDUAL: 'Write down your top questions and ask your manager for 15 minutes this week.', PEOPLE_LEADER: 'Hold a short huddle: share what you know, what you do not, and when you will know more.' },
        feedback: { INDIVIDUAL: 'Strong. You turn uncertainty into specific questions and go to the right source.', PEOPLE_LEADER: 'Strong. Honest "known/unknown/when" builds trust and cuts rumor.' } },
      { id: 'b', score: 2, targets: 'AWARENESS', pressure: false,
        label: { INDIVIDUAL: 'Wait and see what happens. Someone will explain eventually.', PEOPLE_LEADER: 'Forward the email with "more to come" and wait for HR.' },
        feedback: { INDIVIDUAL: 'Partial. Waiting is safe but leaves you with rumors in the meantime.', PEOPLE_LEADER: 'Partial. It is not wrong, but silence lets rumor fill the gap.' } },
      { id: 'c', score: 1, targets: 'DESIRE', pressure: false,
        label: { INDIVIDUAL: 'Join the chat speculation about what it really means.', PEOPLE_LEADER: 'Tell the team you think it is a bad idea but you have no choice.' },
        feedback: { INDIVIDUAL: 'Reconsider. Speculation spreads worry faster than facts.', PEOPLE_LEADER: 'Reconsider. Your frame becomes their frame. Voice concerns upward, not downward.' } },
      { id: 'd', score: 2, targets: 'KNOWLEDGE', pressure: true,
        label: { INDIVIDUAL: 'Start learning the new system on your own right away.', PEOPLE_LEADER: 'Book training for everyone immediately.' },
        feedback: { INDIVIDUAL: 'Partial. Initiative is good, but check you understand why first.', PEOPLE_LEADER: 'Partial. Training before awareness and desire often does not stick.' } },
    ],
  },
  {
    id: 'resistant-member',
    title: 'The resistant team member',
    setup: {
      INDIVIDUAL: 'A respected colleague keeps saying the new process is pointless and is still using the old one. Others are starting to follow.',
      PEOPLE_LEADER: 'A respected team member keeps saying the new process is pointless and is still using the old one. Others are starting to follow.',
    },
    choices: [
      { id: 'a', score: 4, targets: 'DESIRE', pressure: false,
        label: { INDIVIDUAL: 'Ask them privately what worries them about it, and just listen.', PEOPLE_LEADER: 'Meet one-to-one and ask: what would need to be true for this to work for you?' },
        feedback: { INDIVIDUAL: 'Strong. Curiosity often uncovers a real problem worth fixing.', PEOPLE_LEADER: 'Strong. Resistance is information. You may find a real flaw or a fixable fear.' } },
      { id: 'b', score: 1, targets: 'DESIRE', pressure: true,
        label: { INDIVIDUAL: 'Report them to your manager.', PEOPLE_LEADER: 'Call it out in the next team meeting.' },
        feedback: { INDIVIDUAL: 'Reconsider. Escalating first damages trust. Try a conversation.', PEOPLE_LEADER: 'Reconsider. Public correction hardens positions and silences others.' } },
      { id: 'c', score: 2, targets: 'REINFORCEMENT', pressure: false,
        label: { INDIVIDUAL: 'Ignore it and keep doing the new process yourself.', PEOPLE_LEADER: 'Ignore it for now. They will come round.' },
        feedback: { INDIVIDUAL: 'Partial. Modeling helps, but the concern goes unheard.', PEOPLE_LEADER: 'Partial. Sometimes true, but influence spreads while you wait.' } },
      { id: 'd', score: 2, targets: 'ABILITY', pressure: false,
        label: { INDIVIDUAL: 'Show them a quick win you got from the new way.', PEOPLE_LEADER: 'Ask them to pilot one improvement to the new process.' },
        feedback: { INDIVIDUAL: 'Partial. Proof helps, but listen first or it lands as a lecture.', PEOPLE_LEADER: 'Partial. Involvement can convert critics, but understand the concern first.' } },
    ],
  },
];

export const ROLEPLAY_PATTERNS = [
  { re: /frustrat|angry|annoyed|mad/i, reply: 'That frustration makes sense. What part of this is hitting hardest right now?' },
  { re: /unclear|confus|don'?t understand|not sure what/i, reply: 'Let us get specific. What is the one thing that, if it were clear, would help most?' },
  { re: /worr|anxious|scared|nervous|afraid/i, reply: 'It is normal to feel uneasy. What is the worst case you are picturing, and how likely is it really?' },
  { re: /overwhelm|too much|swamped|drowning/i, reply: 'That sounds like a lot. What could we pause or drop so this gets room?' },
  { re: /\bfine\b|\bok(ay)?\b|no problem/i, reply: 'Glad to hear it. Is there anything small that would make it even smoother?' },
  { re: /resist|won'?t|refuse|not doing/i, reply: 'I hear a strong no. Help me understand what is behind it. What would need to change for you?' },
  { re: /\bwhy\b|reason|point of/i, reply: 'Fair question. Here is the reason as I understand it. What part does not add up for you?' },
  { re: /help|support|stuck/i, reply: 'Thanks for saying so. What kind of help would make the biggest difference this week?' },
];
export const ROLEPLAY_DEFAULT = 'Tell me more about that. What would make this change work better for you?';

export const CURVE_DECISIONS = [
  {
    prompt: 'Week 1: The change is announced. What do you do first?',
    options: [
      { label: 'Explain the why and what is not changing', targets: 'AWARENESS', pressure: false, effect: { clarity: 20, adoption: 5, morale: 10 } },
      { label: 'Jump straight into training', targets: 'KNOWLEDGE', pressure: true, effect: { clarity: 5, adoption: 10, morale: -5 } },
      { label: 'Wait for questions to come in', targets: 'AWARENESS', pressure: false, effect: { clarity: -10, adoption: 0, morale: -5 } },
    ],
  },
  {
    prompt: 'Week 3: People are struggling with the new way. What now?',
    options: [
      { label: 'Run short hands-on practice sessions', targets: 'ABILITY', pressure: false, effect: { clarity: 5, adoption: 20, morale: 5 } },
      { label: 'Push harder on deadlines', targets: 'ABILITY', pressure: true, effect: { clarity: 0, adoption: 10, morale: -20 } },
      { label: 'Let people use the old way when stuck', targets: 'REINFORCEMENT', pressure: false, effect: { clarity: -5, adoption: -15, morale: 10 } },
    ],
  },
  {
    prompt: 'Week 8: Most people are using the new way. How do you lock it in?',
    options: [
      { label: 'Recognize wins and track usage weekly', targets: 'REINFORCEMENT', pressure: false, effect: { clarity: 5, adoption: 20, morale: 15 } },
      { label: 'Declare victory and move on', targets: 'REINFORCEMENT', pressure: false, effect: { clarity: 0, adoption: -10, morale: 0 } },
      { label: 'Add three more changes while momentum is high', targets: 'REINFORCEMENT', pressure: true, effect: { clarity: -15, adoption: -5, morale: -15 } },
    ],
  },
];
