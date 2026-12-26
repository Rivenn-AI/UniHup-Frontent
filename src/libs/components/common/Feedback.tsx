'use client';

import { useEffect, useRef } from 'react';
import { useFeedback } from '@/libs/feedback';

export function Feedback() {
	const { toasts, question } = useFeedback();
	const dialog = useRef<HTMLDialogElement>(null);

	useEffect(() => {
		if (question) dialog.current?.showModal();
		else dialog.current?.close();
	}, [question]);

	return (
		<>
			<div className="toasts" role="status">
				{toasts.map((item) => (
					<p key={item.id} className={`toast toast--${item.tone}`}>
						{item.text}
					</p>
				))}
			</div>
			<dialog
				ref={dialog}
				className="dialog"
				aria-labelledby="dialog-title"
				onCancel={(event) => {
					event.preventDefault();
					question?.answer(false);
				}}
			>
				{question && (
					<>
						<h2 id="dialog-title">{question.title}</h2>
						<p>{question.body}</p>
						<div className="row row--end">
							<button className="btn" onClick={() => question.answer(false)}>
								Cancel
							</button>
							<button
								className={`btn ${question.danger ? 'btn--danger' : 'btn--primary'}`}
								onClick={() => question.answer(true)}
							>
								{question.action}
							</button>
						</div>
					</>
				)}
			</dialog>
		</>
	);
}
