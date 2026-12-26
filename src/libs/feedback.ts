import { useSyncExternalStore } from 'react';

interface Toast {
	id: number;
	text: string;
	tone: 'ok' | 'error';
}
interface Question {
	title: string;
	body: string;
	action: string;
	danger?: boolean;
	answer: (yes: boolean) => void;
}
interface State {
	toasts: Toast[];
	question: Question | null;
}

let state: State = { toasts: [], question: null };
const empty = state;
const listeners = new Set<() => void>();
let nextId = 1;

const update = (patch: Partial<State>) => {
	state = { ...state, ...patch };
	listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};

export const toast = (text: string, tone: Toast['tone'] = 'ok') => {
	const id = nextId++;
	update({ toasts: [...state.toasts, { id, text, tone }] });
	setTimeout(() => update({ toasts: state.toasts.filter((item) => item.id !== id) }), 5000);
};

/** Asks before a step that matters. Resolves to true only on the action button. */
export const confirmAction = (question: Omit<Question, 'answer'>) =>
	new Promise<boolean>((resolve) => {
		const answer = (yes: boolean) => {
			update({ question: null });
			resolve(yes);
		};
		update({ question: { ...question, answer } });
	});

export const useFeedback = () =>
	useSyncExternalStore(
		subscribe,
		() => state,
		() => empty,
	);
