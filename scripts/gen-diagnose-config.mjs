import { writeFileSync } from 'node:fs';
const L = (id, text, reverse = false) => ({ id, type: 'LIKERT_0_4', text, ...(reverse ? { reverse_scored: true } : {}) });
const personaOpts = [
  { value: 1, label: 'Jump in and start trying it' },
  { value: 2, label: 'Wait to see proof it works' },
  { value: 3, label: 'Look for risks and what could go wrong' },
  { value: 4, label: 'Pull back and keep my head down' },
];
const P = (id, text) => ({ id, type: 'FORCED_CHOICE_1_4', text, options: personaOpts });
const cfg = {
  version: '1.0',
  scale: { LIKERT_0_4: { min: 0, max: 4, anchors: { 0: 'Strongly disagree', 4: 'Strongly agree' } } },
  completion_threshold: 0.7,
  modules: [
    { id: 'ADKAR_BARRIER', title: 'Where the change is stuck', required: true, estimated_minutes: 2,
      intro: 'Rate how true each statement is for you right now.',
      items: [
        L('ADKAR_A1', 'I understand why this change is happening.'),
        L('ADKAR_A2', 'I can explain the business reason for the change to someone else.'),
        L('ADKAR_D1', 'I personally want this change to succeed.'),
        L('ADKAR_D2', 'I can see what is in it for me or my team.'),
        L('ADKAR_K1', 'I know what I need to do differently.'),
        L('ADKAR_K2', 'I know where to find help or training.'),
        L('ADKAR_AB1', 'I can actually do the new way of working day to day.'),
        L('ADKAR_AB2', 'I have the time, tools and access to perform the new way.'),
        L('ADKAR_R1', 'The new way is being recognized or rewarded.'),
        L('ADKAR_R2', 'There is something that stops us slipping back to the old way.'),
      ] },
    { id: 'CHANGE_LOAD', title: 'Change load', required: true, estimated_minutes: 1,
      intro: 'How much change are you carrying?',
      items: [
        L('L1', 'I am dealing with several changes at once.'),
        L('L2', 'My workload has increased because of this change.'),
        L('L3', 'I have enough energy for the week ahead.', true),
        L('L4', 'I feel stretched thin.'),
        L('L5', 'I have time to think, not just react.', true),
        L('L6', 'I can switch off from work when I need to.', true),
      ] },
    { id: 'GOVERNANCE_CLARITY', title: 'Clarity of direction', required: true, estimated_minutes: 1,
      intro: 'How clear is the direction from where you sit?',
      items: [
        L('G1', 'I know who is making the decisions about this change.'),
        L('G2', 'I know what has been decided and what is still open.'),
        L('G3', 'I know the timeline and key dates.'),
        L('G4', 'I know who to ask when I have a question.'),
        L('G5', 'Messages about the change are consistent.'),
        L('G6', 'I understand how success will be measured.'),
      ] },
    { id: 'ZONES_OF_CHANGE', title: 'Zone of change', required: true, estimated_minutes: 1,
      intro: 'Which of these best describes the past two weeks?',
      items: [
        L('Z1', 'Things mostly feel the same as before.'),
        L('Z2', 'Things feel disrupted, uncertain or chaotic.'),
        L('Z3', 'We are working through the new way, figuring it out as we go.'),
        L('Z4', 'We are improving on the new way and finding new possibilities.'),
      ] },
    { id: 'BRIDGES_PHASE', title: 'Transition phase', required: true, estimated_minutes: 1,
      intro: 'How are you experiencing the transition?',
      items: [
        L('E1', 'I am still letting go of how things used to be.'),
        L('E2', 'I miss parts of the old way.'),
        L('NZ1', 'It feels like we are between the old and the new.'),
        L('NZ2', 'Things feel unsettled and in flux.'),
        L('NB1', 'I am starting to feel at home in the new way.'),
        L('NB2', 'I have energy for what comes next.'),
      ] },
    { id: 'PERSONA_CLASSIFIER', title: 'How you tend to respond', required: false, estimated_minutes: 2,
      intro: 'Pick the response closest to your first instinct.',
      items: [
        P('P1', 'When a new process is announced, I usually...'),
        P('P2', 'When leaders ask for feedback on a change, I usually...'),
        P('P3', 'When a pilot starts in another team, I usually...'),
        P('P4', 'When the timeline slips, I usually...'),
        P('P5', 'When a new tool arrives, I usually...'),
        P('P6', 'When my role is affected, I usually...'),
        P('P7', 'When colleagues complain about the change, I usually...'),
        P('P8', 'When the change is declared "done", I usually...'),
      ] },
    { id: 'POINT_OF_DECISION', title: 'Point of decision', required: false, estimated_minutes: 1,
      intro: 'How ready are you to act today?',
      items: [
        L('P1', 'I feel ready to take one concrete step this week.'),
        L('P2', 'I believe my effort will make a difference.'),
        L('P3', 'I have support if the step does not go well.'),
      ] },
  ],
  quick_check: {
    items: [
      { id: 'QC_VALENCE', text: 'Right now, this change feels mostly...', options: [
        { value: 'POSITIVE', label: 'Exciting or promising' },
        { value: 'NEUTRAL', label: 'Fine, nothing strong' },
        { value: 'NEGATIVE', label: 'Worrying or frustrating' },
        { value: 'OVERWHELMED', label: 'Too much to handle' } ] },
      { id: 'QC_BARRIER', text: 'What is getting in the way most?', options: [
        { value: 'AWARENESS', label: 'I am not sure why it is happening' },
        { value: 'DESIRE', label: 'I do not see the point for me' },
        { value: 'KNOWLEDGE', label: 'I do not know what to do differently' },
        { value: 'ABILITY', label: 'I know what to do but can not do it yet' },
        { value: 'REINFORCEMENT', label: 'We keep slipping back to the old way' } ] },
      { id: 'QC_BRIDGE', text: 'Which sounds most like you?', options: [
        { value: 'ENDINGS', label: 'Still letting go of the old way' },
        { value: 'NEUTRAL_ZONE', label: 'Stuck in between, things feel unsettled' },
        { value: 'NEW_BEGINNING', label: 'Settling into the new way' } ] },
    ],
  },
};
writeFileSync(process.argv[2], JSON.stringify(cfg, null, 2));
