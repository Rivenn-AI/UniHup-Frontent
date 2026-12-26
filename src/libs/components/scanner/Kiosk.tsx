'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { attendanceNames, formatTime } from '@/libs/config';
import { errorMessage } from '@/libs/errors';
import { confirmAction } from '@/libs/feedback';
import { useNow } from '@/libs/hooks/useNow';
import { checkIn, correctTime, forgetIdentity, heartbeat, type Identity, ScannerError } from '@/libs/scanner';
import type { CheckInResult, DeviceState } from '@/libs/types';
import { Avatar } from '../common/Avatar';
import { useCamera } from './useCamera';
import { useCardReader } from './useCardReader';

const HEARTBEAT_MS = 60_000;
const SHOW_OK_MS = 3_000;
const SHOW_ERROR_MS = 4_000;
/** The same code stays in front of the camera for a moment after it was read. */
const SAME_CODE_MS = 8_000;

const advice: Record<string, string> = {
	'QR code is wrong or expired!': 'Open the code again on your phone and hold it up.',
	'This lesson is not held in this classroom now!': 'Check the room and the time in your timetable.',
	'Unknown card!': 'Use the code on your phone and tell the office about the card.',
	'Attendance is not open for this lesson!': 'It opens 10 minutes before the lesson.',
	'The attendance of this lesson is already finalized!': 'Speak to your teacher.',
};

type Screen =
	| { kind: 'ready' }
	| { kind: 'checking' }
	| { kind: 'done'; result: CheckInResult }
	| { kind: 'failed'; message: string };

export function Kiosk({ identity, onForget }: { identity: Identity; onForget: () => void }) {
	const now = useNow(1_000);
	const [device, setDevice] = useState<DeviceState | null>(null);
	const [problem, setProblem] = useState('');
	const [screen, setScreen] = useState<Screen>({ kind: 'ready' });
	const isBusy = useRef(false);
	const last = useRef({ code: '', at: 0 });

	const report = useCallback(async () => {
		try {
			setDevice(await heartbeat(identity));
			setProblem('');
		} catch (error) {
			setProblem(errorMessage(error));
		}
	}, [identity]);

	useEffect(() => {
		// The first signal goes out at once, the next ones every minute.
		// eslint-disable-next-line react-hooks/set-state-in-effect
		void report();
		const timer = setInterval(() => void report(), HEARTBEAT_MS);
		return () => clearInterval(timer);
	}, [report]);

	useEffect(() => {
		if (screen.kind !== 'done' && screen.kind !== 'failed') return;
		const timer = setTimeout(
			() => {
				isBusy.current = false;
				setScreen({ kind: 'ready' });
			},
			screen.kind === 'done' ? SHOW_OK_MS : SHOW_ERROR_MS,
		);
		return () => clearTimeout(timer);
	}, [screen]);

	const accept = useCallback(
		async (input: { qrToken: string } | { cardNo: string }) => {
			const code = 'qrToken' in input ? input.qrToken : input.cardNo;
			const isSame = last.current.code === code && Date.now() - last.current.at < SAME_CODE_MS;
			if (isBusy.current || isSame) return;
			isBusy.current = true;
			setScreen({ kind: 'checking' });
			try {
				setScreen({ kind: 'done', result: await checkIn(identity, input) });
			} catch (error) {
				const isAnswer = error instanceof ScannerError;
				setScreen({
					kind: 'failed',
					message: isAnswer ? error.message : 'No connection. Try again in a moment.',
				});
			}
			last.current = { code, at: Date.now() };
		},
		[identity],
	);

	const onCode = useCallback((qrToken: string) => void accept({ qrToken }), [accept]);
	const onCard = useCallback((cardNo: string) => void accept({ cardNo }), [accept]);
	const { video, error: cameraError, retry } = useCamera(onCode);
	useCardReader(onCard);

	const forget = async () => {
		const sure = await confirmAction({
			title: 'Reset this scanner?',
			body: 'It stops working until an administrator gives a new activation code.',
			action: 'Reset scanner',
			danger: true,
		});
		if (!sure) return;
		await forgetIdentity();
		onForget();
	};

	const lesson = device?.lessons[0];
	return (
		<main className={`scanner scanner--${screenTone(screen)}`}>
			<header className="scanner__top">
				<h1>{device?.classroomName ?? 'Connecting'}</h1>
				<time>{formatTime(new Date(correctTime(now)))}</time>
			</header>
			<div className="scanner__camera">
				<video ref={video} muted playsInline aria-label="Camera" />
				{cameraError && (
					<div className="scanner__notice" role="alert">
						<p>{cameraError}</p>
						<button className="btn" onClick={retry}>
							Turn the camera on
						</button>
					</div>
				)}
			</div>
			<div className="scanner__panel" role="status" aria-live="assertive">
				{screen.kind === 'ready' && (
					<>
						<h2>Hold up your code</h2>
						<p>
							In Nexora on your phone, open today&apos;s lesson and choose Show attendance code. A student card works
							too.
						</p>
						<p className="scanner__lesson">
							{lesson
								? `Check-in is open for the lesson at ${formatTime(lesson.lessonStartAt)}.`
								: device && 'No lesson in this room right now.'}
						</p>
					</>
				)}
				{screen.kind === 'checking' && <h2>Checking</h2>}
				{screen.kind === 'done' && <Done result={screen.result} />}
				{screen.kind === 'failed' && (
					<>
						<Sign isOk={false} />
						<h2>{screen.message.replace(/!$/, '')}</h2>
						<p>{advice[screen.message]}</p>
					</>
				)}
			</div>
			<footer className="scanner__foot">
				<p className={problem ? 'error' : undefined}>
					{problem ? `Not connected: ${problem}` : device ? `${device.deviceName}, connected` : 'Connecting'}
				</p>
				<button className="link" onClick={() => void forget()}>
					Reset scanner
				</button>
			</footer>
		</main>
	);
}

const screenTone = (screen: Screen) => {
	if (screen.kind !== 'done') return screen.kind;
	const { attendanceStatus } = screen.result;
	if (attendanceStatus === 'ABSENT') return 'failed';
	return attendanceStatus === 'PRESENT' ? 'done' : 'late';
};

function Done({ result }: { result: CheckInResult }) {
	// A teacher can mark a student before the scan, and the scan does not change that mark.
	const isHere = result.attendanceStatus === 'PRESENT' || result.attendanceStatus === 'LATE';
	return (
		<>
			<Avatar name={result.memberFullName} src={result.memberImage || undefined} size={160} />
			<h2>{result.memberFullName}</h2>
			<p>{result.courseTitle}</p>
			<p className="scanner__status">
				<Sign isOk={result.attendanceStatus !== 'ABSENT'} />
				{attendanceNames[result.attendanceStatus]}
			</p>
			{isHere ? (
				<p>
					{result.isRepeated ? 'Already checked in at' : 'Checked in at'} {formatTime(result.checkedInAt)}
				</p>
			) : (
				<p>Your teacher set this. Speak to them if it is wrong.</p>
			)}
		</>
	);
}

function Sign({ isOk }: { isOk: boolean }) {
	return (
		<svg className="scanner__sign" viewBox="0 0 48 48" aria-hidden="true">
			<path d={isOk ? 'M10 25l10 10 18-22' : 'M13 13l22 22M35 13L13 35'} />
		</svg>
	);
}
