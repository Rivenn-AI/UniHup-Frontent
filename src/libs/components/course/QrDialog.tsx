'use client';

import { useApolloClient } from '@apollo/client/react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useRef, useState } from 'react';
import { GET_ATTENDANCE_QR } from '@/apollo/queries';
import { placeName } from '@/libs/config';
import { errorMessage } from '@/libs/errors';
import type { Lesson } from '@/libs/types';

/** The code lives 30 seconds on the server, so a new one is taken before the old one ends. */
const RENEW_BEFORE_MS = 7_000;
/** Limits for a phone with a wrong clock: it must not flood the server or show an old code. */
const MIN_WAIT_MS = 5_000;
const MAX_WAIT_MS = 23_000;

export function QrDialog({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
	const client = useApolloClient();
	const dialog = useRef<HTMLDialogElement>(null);
	const [state, setState] = useState<{ token?: string; error?: string }>({});
	const [attempt, setAttempt] = useState(0);

	useEffect(() => dialog.current?.showModal(), []);

	useEffect(() => {
		let timer: ReturnType<typeof setTimeout>;
		let isActive = true;
		const load = async () => {
			try {
				const { data } = await client.query({
					query: GET_ATTENDANCE_QR,
					variables: { lessonId: lesson._id },
					fetchPolicy: 'no-cache',
				});
				if (!isActive || !data) return;
				const { qrToken, expiresAt } = data.getAttendanceQr;
				setState({ token: qrToken });
				const wait = new Date(expiresAt).getTime() - Date.now() - RENEW_BEFORE_MS;
				timer = setTimeout(load, Math.min(MAX_WAIT_MS, Math.max(MIN_WAIT_MS, wait)));
			} catch (error) {
				if (isActive) setState({ error: errorMessage(error) });
			}
		};
		void load();
		return () => {
			isActive = false;
			clearTimeout(timer);
		};
	}, [client, lesson._id, attempt]);

	return (
		<dialog ref={dialog} className="dialog qr" aria-labelledby="qr-title" onClose={onClose}>
			<h2 id="qr-title">{lesson.courseData?.courseTitle}</h2>
			{lesson.classroomData && <p>{placeName(lesson.classroomData)}</p>}
			<div className="qr__code">
				{state.token && <QRCodeSVG value={state.token} size={320} level="M" title="Attendance code" />}
				{state.error && (
					<div role="alert">
						<p className="error">{state.error}</p>
						<button
							className="btn"
							onClick={() => {
								setState({});
								setAttempt(attempt + 1);
							}}
						>
							Try again
						</button>
					</div>
				)}
				{!state.token && !state.error && <p role="status">Getting your code</p>}
			</div>
			<p className="muted">Hold it up to the reader in the classroom. The code is yours only and keeps changing.</p>
			<button className="btn btn--wide" onClick={() => dialog.current?.close()}>
				Close
			</button>
		</dialog>
	);
}
