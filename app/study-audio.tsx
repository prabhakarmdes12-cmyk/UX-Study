'use client';

import {useEffect, useRef, useState} from 'react';

const recaps: Record<string, [string, string]> = {
  'Frame the decision': ['Separate the feature request from the job and outcome. A dashboard request might really mean that staff need to spot overdue cases sooner. Once you know that, compare a dashboard, a targeted alert, or a change to the process causing delays.', 'A team asks for a dashboard. What would you ask to uncover the real problem, and what evidence would change your framing?'],
  'Choose evidence for a reason': ['Choose evidence that resolves the uncertainty behind a decision. Analytics can locate a drop-off. Observing someone use the form can help explain the behaviour. Be clear about what each method can establish.', 'Users abandon a form at step three. What would you investigate first, and why would that method help?'],
  'Conventional, reframed, radical': ['Generate three options before committing. Improve the current workflow, rethink how people approach it, or remove the need for the work. Compare the options on value, risk, and feasibility.', 'How would you improve, reframe, and remove the work of reconciling records by hand?'],
  'Craft beyond usability': ['Judge craft across the whole task. Clear hierarchy gets a user to the right control. Good feedback tells them what happened. Recovery helps when the action fails.', 'A form saves successfully but users keep clicking Save. What would you redesign, and what failure state would you include?'],
  'Design systems are shared decisions': ['A design system captures decisions teams can reuse. That includes component behaviour, accessibility, content rules, and ownership. Extend an existing pattern when the underlying job and semantics still fit.', 'Two teams need slightly different confirmation dialogs. How would you decide whether to extend the shared component?'],
  'A metric improved. Did the product?': ['Tie the metric to user value and pair it with a guardrail. A faster ticket closure time can hide more reopened cases. Examine the time window and who was affected before attributing a change to design.', 'Ticket closure gets faster but more tickets reopen. What would you measure before calling the redesign a success?'],
  'Understand the system underneath': ['The client presents the experience. The server can coordinate data and enforce rules. Think through what happens when the network is slow, a response gets lost, or the data on screen is stale.', 'A payment request times out. What should the interface show before letting the customer retry?'],
  'AI proposes; authority is designed': ['Give the model a useful job and plan for incorrect outputs. A support copilot can propose a resolution with sources. The agent can review it, and the product can independently enforce permissions and transaction rules.', 'An AI assistant recommends closing a ticket. What can it suggest, what should the agent approve, and what must the system verify?'],
  'Seniority through decisions': ['Make your contribution visible through a consequential decision. Explain the competing priorities, the options, who decided, and what happened. Give collaborators a fair account of their reasoning.', 'Describe a disagreement where another person had a legitimate concern. How did you help the team make a decision?'],
  'Defend the portfolio honestly': ['Separate what you observed, what you assumed, what you tested, and what shipped. Explain your own decisions and describe the limits of the evidence for the outcome.', 'How would you explain the outcome of a usability-tested prototype that never shipped?'],
  'Speak in layers': ['Lead with the answer and one example. A longer response can add context, alternative options, and the trade-off. If an interviewer interrupts, answer their question and then decide whether the original thread still matters.', 'Can you explain a recent design decision and its trade-off in thirty seconds?'],
  'Use company lenses carefully': ['Start with the job description and recruiter guidance. Practise different lenses such as platform craft, scale, and enterprise permissions. Select examples because they are relevant to the actual role.', 'How would you tell the same approval-flow story for a platform craft role and an enterprise workflow role?'],
};

type Lesson = {title: string; body: string; example: string; weak: string; say: string; task: string};
type Mode = 'lesson' | 'recap';
type Status = 'idle' | 'playing' | 'paused' | 'finished' | 'error';

export default function StudyAudio({lesson, onRecall, beforePlay}: {
  lesson: Lesson;
  onRecall: (prompt: string) => void;
  beforePlay: () => void;
}) {
  const [mode, setMode] = useState<Mode>('lesson');
  const [status, setStatus] = useState<Status>('idle');
  const [rate, setRate] = useState(1);
  const active = useRef<SpeechSynthesisUtterance | null>(null);
  const [summary, question] = recaps[lesson.title] ?? [
    lesson.body,
    `How would you apply the ideas from ${lesson.title} to a project, and what trade-off would you explain?`,
  ];

  function stop() {
    if (!active.current) return;
    active.current = null;
    window.speechSynthesis.cancel();
  }

  useEffect(() => stop, []);

  function play(nextMode: Mode, speed = rate) {
    setMode(nextMode);
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setStatus('error');
      return;
    }
    stop();
    beforePlay();
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();
    const script = nextMode === 'recap'
      ? [lesson.title, summary, `Recall question. ${question}`]
      : [lesson.title, lesson.body, `Example. ${lesson.example}`, `Common weak answer. ${lesson.weak}`,
        `Say it aloud. ${lesson.say}`, `Try it. ${lesson.task}`];
    const utterance = new SpeechSynthesisUtterance(script.join(' '));
    utterance.lang = 'en';
    utterance.rate = speed;
    function finish(next: Status) {
      if (active.current !== utterance) return;
      active.current = null;
      setStatus(next);
    }
    utterance.onend = () => finish('finished');
    utterance.onerror = (event) => finish(
      event.error === 'canceled' || event.error === 'interrupted' ? 'idle' : 'error',
    );
    active.current = utterance;
    setStatus('playing');
    window.speechSynthesis.speak(utterance);
  }

  function togglePlayback() {
    if (status === 'playing' && active.current) {
      window.speechSynthesis.pause();
      setStatus('paused');
    } else if (status === 'paused' && active.current) {
      window.speechSynthesis.resume();
      setStatus('playing');
    } else {
      play(mode);
    }
  }

  return (
    <section className="inset" aria-label="Lesson audio">
      <div className="actions">
        <button type="button" className={mode === 'lesson' ? 'small' : 'secondary small'}
          aria-pressed={mode === 'lesson'} onClick={() => play('lesson')}>Listen</button>
        <button type="button" className={mode === 'recap' ? 'small' : 'secondary small'}
          aria-pressed={mode === 'recap'} onClick={() => play('recap')}>Quick recap</button>
      </div>
      <div className="actions">
        <button type="button" className="secondary small" onClick={togglePlayback}>
          {status === 'playing' ? 'Pause' : status === 'paused' ? 'Resume' : 'Play'}
        </button>
        <button type="button" className="secondary small" onClick={() => play(mode)}>Restart</button>
        <label>Speed <select value={rate} onChange={(event) => {
          const speed = Number(event.target.value);
          setRate(speed);
          if (active.current) play(mode, speed);
        }}>
          {[0.75, 1, 1.25, 1.5].map((speed) => <option key={speed} value={speed}>{speed}×</option>)}
        </select></label>
        <span className="muted smalltext">Changing speed during playback restarts the audio.</span>
      </div>
      <p role="status" className="muted smalltext">
        {status === 'playing' && 'Playing'}
        {status === 'paused' && 'Paused'}
        {status === 'finished' && 'Playback complete'}
        {status === 'error' && 'Audio playback is unavailable in this browser. You can read the lesson or recap below.'}
      </p>
      {mode === 'recap' && <div>
        {status === 'error' && <p>{summary}</p>}
        <p><strong>Recall question</strong><br />{question}</p>
        <button type="button" className="secondary small" onClick={() => {
          stop();
          onRecall(question);
        }}>Answer in Speaking Studio</button>
      </div>}
    </section>
  );
}
